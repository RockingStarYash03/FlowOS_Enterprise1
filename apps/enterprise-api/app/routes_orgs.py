"""Organizations, RBAC Membership Management, Invitations, Audit Log, Watchlists, Saved Views & Demo Requests."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import json
import re
from typing import Any
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field

from .config import EnterpriseSettings
from .db import EnterpriseDB, utc_now_iso
from .deps import SessionContext, require_authorized_workspace, require_csrf, require_permission
from .mail import LocalMailSink
from .rbac import ASSIGNABLE_ORG_ROLES
from .security import SlidingRateLimiter, generate_token, notify_user, record_audit_event, sha256_text


class CreateOrgBody(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: str = Field(default="", max_length=400)


class SwitchOrgBody(BaseModel):
    org_id: str = Field(..., min_length=3, max_length=80)


class InviteBody(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)
    role: str = Field(...)


class UpdateMemberBody(BaseModel):
    role: str | None = None
    status: str | None = Field(default=None, pattern="^(pending_approval|active|suspended|revoked)$")


class WatchlistBody(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    book: str = Field(..., pattern="^(growth|value|russell)$")
    tickers: list[str] = Field(..., min_length=1, max_length=50)


class SavedViewBody(BaseModel):
    workspace: str = Field(..., min_length=2, max_length=60)
    name: str = Field(..., min_length=2, max_length=80)
    filters: dict[str, Any] = Field(default_factory=dict)


class DemoRequestBody(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    work_email: str = Field(..., min_length=5, max_length=254)
    organization: str = Field(..., min_length=2, max_length=120)
    role_title: str = Field(default="", max_length=100)
    message: str = Field(default="", max_length=1500)


class AcceptInviteBody(BaseModel):
    token: str = Field(..., min_length=12, max_length=200)


def _slugify(name: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return (s[:40] or "org") + "-" + uuid.uuid4().hex[:6]


def build_orgs_router() -> APIRouter:
    router = APIRouter(prefix="/api/enterprise", tags=["Organizations & RBAC"])

    @router.post("/public/demo-request")
    def submit_demo_request(body: DemoRequestBody, request: Request) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        rl: SlidingRateLimiter = request.app.state.rate_limiter
        ip = request.client.host if request.client else "unknown"
        rl.check(f"demo:{ip}", limit=10, window_sec=300)
        rid = f"demo_{uuid.uuid4().hex[:14]}"
        with db.connect() as conn:
            conn.execute(
                "INSERT INTO demo_requests (request_id, full_name, work_email, organization, role_title, message, created_at_utc) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (rid, body.full_name.strip(), body.work_email.strip().lower(), body.organization.strip(), body.role_title.strip(), body.message.strip(), utc_now_iso()),
            )
        record_audit_event(db, action="public:demo_request", resource=f"demo:{rid}", outcome="success", actor_email=body.work_email.strip().lower(), ip_address=ip)
        return {"status": "RECEIVED_LOCALLY", "request_id": rid, "note": "Stored locally in the research demo database; no external email was sent."}

    @router.get("/orgs")
    def list_orgs(request: Request, ctx: SessionContext = Depends(require_authorized_workspace)) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            if ctx.is_platform_admin:
                rows = conn.execute("SELECT * FROM organizations ORDER BY created_at_utc ASC").fetchall()
            else:
                rows = conn.execute(
                    "SELECT o.* FROM organizations o JOIN memberships m ON m.org_id = o.org_id WHERE m.user_id = ? AND m.status = 'active' ORDER BY o.name ASC",
                    (ctx.user_id,),
                ).fetchall()
        return {"items": [dict(r) for r in rows], "active_org_id": ctx.active_org_id}

    @router.post("/orgs")
    def create_org(body: CreateOrgBody, request: Request, ctx: SessionContext = Depends(require_permission("platform:admin"))) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        if ctx.session_id:
            require_csrf(request, ctx)
        oid = f"org_{uuid.uuid4().hex[:12]}"
        slug = _slugify(body.name)
        now = utc_now_iso()
        with db.connect() as conn:
            conn.execute(
                "INSERT INTO organizations (org_id, slug, name, description, mfa_required, created_at_utc) VALUES (?, ?, ?, ?, 1, ?)",
                (oid, slug, body.name.strip(), body.description.strip(), now),
            )
            conn.execute(
                "INSERT INTO memberships (membership_id, org_id, user_id, role, status, approved_by, created_at_utc, updated_at_utc) VALUES (?, ?, ?, 'org_admin', 'active', ?, ?, ?)",
                (f"mem_{uuid.uuid4().hex[:14]}", oid, ctx.user_id, ctx.user_id, now, now),
            )
        record_audit_event(db, action="org:created", resource=f"org:{oid}", outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email, org_id=oid)
        return {"org_id": oid, "slug": slug, "name": body.name.strip()}

    @router.post("/orgs/switch")
    def switch_org(body: SwitchOrgBody, request: Request, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        denied = False
        with db.connect() as conn:
            exists = bool(conn.execute("SELECT 1 FROM organizations WHERE org_id=?", (body.org_id,)).fetchone())
            ok = exists and (ctx.is_platform_admin or bool(
                conn.execute("SELECT 1 FROM memberships WHERE org_id = ? AND user_id = ? AND status = 'active'", (body.org_id, ctx.user_id)).fetchone()
            ))
            if not ok:
                denied = True
            else:
                conn.execute("UPDATE sessions SET active_org_id = ? WHERE session_id = ?", (body.org_id, ctx.session_id))
        if denied:
            record_audit_event(db, action="org:switch_denied", resource=f"org:{body.org_id}", outcome="deny", actor_user_id=ctx.user_id, actor_email=ctx.email)
            raise HTTPException(status_code=403, detail="Cross-organization access denied.")
        return {"status": "SWITCHED", "active_org_id": body.org_id}

    @router.get("/orgs/{org_id}/members")
    def list_members(org_id: str, request: Request, ctx: SessionContext = Depends(require_permission("org:read"))) -> dict[str, Any]:
        if not ctx.is_platform_admin and ctx.active_org_id != org_id:
            raise HTTPException(status_code=403, detail="Cross-organization access denied.")
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            rows = conn.execute(
                """
                SELECT m.membership_id, m.org_id, m.user_id, m.role, m.status, m.approved_by, m.updated_at_utc,
                       u.email, u.full_name, u.job_title, u.email_verified, u.mfa_enrolled
                FROM memberships m JOIN users u ON u.user_id = m.user_id
                WHERE m.org_id = ? ORDER BY m.created_at_utc DESC
                """,
                (org_id,),
            ).fetchall()
        return {"items": [dict(r) for r in rows]}

    @router.patch("/orgs/{org_id}/members/{membership_id}")
    def update_member(org_id: str, membership_id: str, body: UpdateMemberBody, request: Request, ctx: SessionContext = Depends(require_permission("org:members:manage"))) -> dict[str, Any]:
        require_csrf(request, ctx)
        if not ctx.is_platform_admin and ctx.active_org_id != org_id:
            raise HTTPException(status_code=403, detail="Cross-organization access denied.")
        if body.role is not None and body.role not in ASSIGNABLE_ORG_ROLES:
            raise HTTPException(status_code=422, detail="Role cannot be assigned via organization management.")
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            mem = conn.execute("SELECT * FROM memberships WHERE membership_id = ? AND org_id = ?", (membership_id, org_id)).fetchone()
            if not mem:
                raise HTTPException(status_code=404, detail="Membership not found.")
            new_role = body.role or mem["role"]
            new_status = body.status or mem["status"]
            conn.execute(
                "UPDATE memberships SET role = ?, status = ?, approved_by = ?, updated_at_utc = ? WHERE membership_id = ? AND org_id = ?",
                (new_role, new_status, ctx.user_id, utc_now_iso(), membership_id, org_id),
            )
        notify_user(db, user_id=mem["user_id"], title="Organization access updated", body=f"Your role is now {new_role} ({new_status}).", severity="security", org_id=org_id)
        record_audit_event(db, action="org:member_updated", resource=f"membership:{membership_id}", outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email, org_id=org_id, details={"role": new_role, "status": new_status})
        return {"status": "UPDATED", "role": new_role, "membership_status": new_status}

    @router.post("/orgs/{org_id}/invitations")
    def create_invitation(org_id: str, body: InviteBody, request: Request, ctx: SessionContext = Depends(require_permission("org:invite"))) -> dict[str, Any]:
        require_csrf(request, ctx)
        if not ctx.is_platform_admin and ctx.active_org_id != org_id:
            raise HTTPException(status_code=403, detail="Cross-organization access denied.")
        if body.role not in ASSIGNABLE_ORG_ROLES:
            raise HTTPException(status_code=422, detail="Invalid organization role.")
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        mail: LocalMailSink = request.app.state.mail
        raw = generate_token(32)
        iid = f"inv_{uuid.uuid4().hex[:14]}"
        exp = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
        with db.connect() as conn:
            org = conn.execute("SELECT name FROM organizations WHERE org_id = ?", (org_id,)).fetchone()
            if not org:
                raise HTTPException(status_code=404, detail="Organization not found.")
            conn.execute(
                "INSERT INTO invitations (invite_id, org_id, email, role, token_sha256, invited_by, status, expires_at_utc, created_at_utc) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)",
                (iid, org_id, body.email.strip().lower(), body.role, sha256_text(raw), ctx.user_id, exp, utc_now_iso()),
            )
        url = f"{settings.web_origin}/auth/invitation?token={raw}"
        mail.send(recipient=body.email.strip().lower(), subject=f"Invitation to {org['name']} on FlowOS Enterprise", purpose="invitation", body_text=f"You were invited with role '{body.role}'. Accept link: {url}", action_url=url)
        record_audit_event(db, action="org:invitation_created", resource=f"invite:{iid}", outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email, org_id=org_id, details={"role": body.role})
        return {"invite_id": iid, "status": "INVITED", "delivery_mode": "LOCAL_TESTING_MAIL_SINK"}

    @router.get("/orgs/{org_id}/invitations")
    def list_invitations(org_id: str, request: Request, ctx: SessionContext = Depends(require_permission("org:invite"))) -> dict[str, Any]:
        if not ctx.is_platform_admin and ctx.active_org_id != org_id:
            raise HTTPException(status_code=403, detail="Cross-organization access denied.")
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            rows = conn.execute("SELECT invite_id, org_id, email, role, invited_by, status, expires_at_utc, created_at_utc FROM invitations WHERE org_id = ? ORDER BY created_at_utc DESC", (org_id,)).fetchall()
        return {"items": [dict(r) for r in rows]}

    @router.post("/invitations/accept")
    def accept_invitation(body: AcceptInviteBody, request: Request, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        if not ctx.email_verified or not ctx.mfa_verified:
            raise HTTPException(status_code=403, detail="Complete email verification and MFA before accepting an invitation.")
        db: EnterpriseDB = request.app.state.db
        th = sha256_text(body.token.strip())
        now = utc_now_iso()
        with db.connect() as conn:
            inv = conn.execute("SELECT * FROM invitations WHERE token_sha256 = ? AND status = 'pending'", (th,)).fetchone()
            if not inv:
                raise HTTPException(status_code=400, detail="Invalid or expired invitation.")
            if inv["email"].lower() != ctx.email.lower():
                raise HTTPException(status_code=403, detail="Invitation email does not match your signed-in account.")
            conn.execute("UPDATE invitations SET status = 'accepted' WHERE invite_id = ?", (inv["invite_id"],))
            conn.execute(
                """
                INSERT INTO memberships (membership_id, org_id, user_id, role, status, approved_by, created_at_utc, updated_at_utc)
                VALUES (?, ?, ?, ?, 'active', ?, ?, ?)
                ON CONFLICT(org_id, user_id) DO UPDATE SET role=excluded.role, status='active', approved_by=excluded.approved_by, updated_at_utc=excluded.updated_at_utc
                """,
                (f"mem_{uuid.uuid4().hex[:14]}", inv["org_id"], ctx.user_id, inv["role"], inv["invited_by"], now, now),
            )
            conn.execute("UPDATE sessions SET active_org_id = ? WHERE session_id = ?", (inv["org_id"], ctx.session_id))
        record_audit_event(db, action="org:invitation_accepted", resource=f"invite:{inv['invite_id']}", outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email, org_id=inv["org_id"])
        return {"status": "INVITATION_ACCEPTED", "org_id": inv["org_id"], "role": inv["role"]}

    @router.get("/audit-events")
    def list_audit_events(
        request: Request,
        limit: int = Query(default=60, ge=1, le=200),
        ctx: SessionContext = Depends(require_permission("audit:read")),
    ) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            if ctx.is_platform_admin:
                rows = conn.execute("SELECT * FROM audit_events ORDER BY created_at_utc DESC LIMIT ?", (limit,)).fetchall()
            else:
                rows = conn.execute("SELECT * FROM audit_events WHERE org_id = ? ORDER BY created_at_utc DESC LIMIT ?", (ctx.active_org_id, limit)).fetchall()
        items = []
        for r in rows:
            d = dict(r)
            d["details"] = json.loads(d.pop("details_json", "{}"))
            items.append(d)
        return {"items": items}

    @router.get("/notifications")
    def list_notifications(request: Request, ctx: SessionContext = Depends(require_authorized_workspace)) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            rows = conn.execute("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at_utc DESC LIMIT 40", (ctx.user_id,)).fetchall()
        return {"items": [dict(r) for r in rows]}

    @router.post("/notifications/{notification_id}/read")
    def mark_notification_read(notification_id: str, request: Request, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            conn.execute("UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND user_id = ?", (notification_id, ctx.user_id))
        return {"status": "OK"}

    @router.get("/watchlists")
    def list_watchlists(request: Request, ctx: SessionContext = Depends(require_permission("workspace:read"))) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            rows = conn.execute("SELECT * FROM watchlists WHERE org_id = ? AND user_id = ? ORDER BY updated_at_utc DESC", (ctx.active_org_id, ctx.user_id)).fetchall()
        return {"items": [{**dict(r), "tickers": json.loads(r["tickers_json"])} for r in rows]}

    @router.post("/watchlists")
    def create_watchlist(body: WatchlistBody, request: Request, ctx: SessionContext = Depends(require_permission("watchlists:write"))) -> dict[str, Any]:
        require_csrf(request, ctx)
        clean_tickers = sorted({t.strip().upper() for t in body.tickers if re.fullmatch(r"[A-Z0-9.\-]{1,10}", t.strip().upper())})
        if not clean_tickers:
            raise HTTPException(status_code=422, detail="Provide at least one valid ticker symbol.")
        db: EnterpriseDB = request.app.state.db
        wid = f"wl_{uuid.uuid4().hex[:14]}"
        now = utc_now_iso()
        with db.connect() as conn:
            conn.execute(
                "INSERT INTO watchlists (watchlist_id, org_id, user_id, name, book, tickers_json, created_at_utc, updated_at_utc) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (wid, ctx.active_org_id, ctx.user_id, body.name.strip(), body.book, json.dumps(clean_tickers), now, now),
            )
        return {"watchlist_id": wid, "name": body.name.strip(), "book": body.book, "tickers": clean_tickers}

    @router.delete("/watchlists/{watchlist_id}")
    def delete_watchlist(watchlist_id: str, request: Request, ctx: SessionContext = Depends(require_permission("watchlists:write"))) -> dict[str, Any]:
        require_csrf(request, ctx)
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            cur = conn.execute("DELETE FROM watchlists WHERE watchlist_id = ? AND org_id = ? AND user_id = ?", (watchlist_id, ctx.active_org_id, ctx.user_id))
            if cur.rowcount == 0:
                raise HTTPException(status_code=404, detail="Watchlist not found.")
        return {"status": "DELETED"}

    @router.get("/saved-views")
    def list_saved_views(request: Request, ctx: SessionContext = Depends(require_permission("workspace:read"))) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            rows = conn.execute("SELECT * FROM saved_views WHERE org_id = ? AND user_id = ? ORDER BY created_at_utc DESC", (ctx.active_org_id, ctx.user_id)).fetchall()
        return {"items": [{**dict(r), "filters": json.loads(r["filters_json"])} for r in rows]}

    @router.post("/saved-views")
    def create_saved_view(body: SavedViewBody, request: Request, ctx: SessionContext = Depends(require_permission("views:write"))) -> dict[str, Any]:
        require_csrf(request, ctx)
        db: EnterpriseDB = request.app.state.db
        vid = f"sv_{uuid.uuid4().hex[:14]}"
        with db.connect() as conn:
            conn.execute(
                "INSERT INTO saved_views (view_id, org_id, user_id, workspace, name, filters_json, created_at_utc) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (vid, ctx.active_org_id, ctx.user_id, body.workspace.strip(), body.name.strip(), json.dumps(body.filters), utc_now_iso()),
            )
        return {"view_id": vid, "workspace": body.workspace.strip(), "name": body.name.strip()}

    return router
