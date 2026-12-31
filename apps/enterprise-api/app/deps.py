"""Authoritative Server-Side Session, CSRF, Mandatory MFA, Tenant & RBAC Dependencies."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any, Callable

from fastapi import Depends, HTTPException, Request

from .config import EnterpriseSettings, immutable_governance
from .db import EnterpriseDB, utc_now_iso
from .rbac import is_governance_forbidden, permissions_for_role
from .security import constant_time_equal, record_audit_event, sha256_text


def _parse_iso(val: str | None) -> datetime | None:
    if not val:
        return None
    try:
        dt = datetime.fromisoformat(val)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return None


@dataclass
class SessionContext:
    session_id: str
    user_id: str
    email: str
    full_name: str
    job_title: str
    email_verified: bool
    mfa_enrolled: bool
    mfa_verified: bool
    mfa_method: str | None
    is_platform_admin: bool
    theme_preference: str
    account_status: str
    created_at_utc: str
    csrf_token: str
    active_org_id: str | None
    active_membership: dict[str, Any] | None
    memberships: list[dict[str, Any]]
    permissions: list[str]
    required_step: str

    def to_public_dict(self, *, auth_mode: str) -> dict[str, Any]:
        return {
            "authenticated": True,
            "user": {
                "user_id": self.user_id,
                "email": self.email,
                "full_name": self.full_name,
                "job_title": self.job_title,
                "email_verified": self.email_verified,
                "mfa_enrolled": self.mfa_enrolled,
                "is_platform_admin": self.is_platform_admin,
                "theme_preference": self.theme_preference,
                "account_status": self.account_status,
                "created_at_utc": self.created_at_utc,
            },
            "mfa_verified": self.mfa_verified,
            "mfa_method": self.mfa_method,
            "csrf_token": self.csrf_token,
            "active_org_id": self.active_org_id,
            "active_membership": self.active_membership,
            "memberships": self.memberships,
            "permissions": self.permissions,
            "required_step": self.required_step,
            "auth_mode": auth_mode,
            "governance": immutable_governance(),
        }


def load_session_optional(request: Request) -> SessionContext | None:
    settings: EnterpriseSettings = request.app.state.settings
    db: EnterpriseDB = request.app.state.db
    raw = request.cookies.get(settings.session_cookie_name)
    if not raw:
        return None
    token_hash = sha256_text(raw)
    now = datetime.now(timezone.utc)
    with db.connect() as conn:
        row = conn.execute(
            """
            SELECT s.*, u.email, u.full_name, u.job_title, u.email_verified, u.mfa_enrolled,
                   u.is_platform_admin, u.theme_preference, u.account_status, u.created_at_utc AS user_created_at
            FROM sessions s
            JOIN users u ON u.user_id = s.user_id
            WHERE s.session_token_sha256 = ? AND s.revoked_at_utc IS NULL
            """,
            (token_hash,),
        ).fetchone()
        if not row:
            return None
        exp = _parse_iso(row["expires_at_utc"])
        last = _parse_iso(row["last_seen_at_utc"])
        if exp is None or now >= exp:
            return None
        if last is not None and (now - last) > timedelta(minutes=settings.session_idle_minutes):
            conn.execute("UPDATE sessions SET revoked_at_utc = ? WHERE session_id = ?", (utc_now_iso(), row["session_id"]))
            return None
        conn.execute("UPDATE sessions SET last_seen_at_utc = ? WHERE session_id = ?", (utc_now_iso(), row["session_id"]))
        mems = [
            dict(m)
            for m in conn.execute(
                """
                SELECT m.membership_id, m.org_id, o.slug AS org_slug, o.name AS org_name, m.role, m.status
                FROM memberships m
                JOIN organizations o ON o.org_id = m.org_id
                WHERE m.user_id = ?
                ORDER BY o.name ASC
                """,
                (row["user_id"],),
            ).fetchall()
        ]

        selected_org_exists = bool(row["active_org_id"] and conn.execute(
            "SELECT 1 FROM organizations WHERE org_id=?", (row["active_org_id"],)
        ).fetchone())

    active_org_id = row["active_org_id"] if selected_org_exists else None
    active_mem = next((m for m in mems if m["org_id"] == active_org_id), None)
    # A platform administrator may inspect an explicitly selected existing tenant
    # without holding a tenant membership. Do not silently switch to another org.
    selected_admin_org = bool(row["is_platform_admin"]) and selected_org_exists
    if active_mem is None and mems and not selected_admin_org:
        active_mem = next((m for m in mems if m["status"] == "active"), mems[0])
        active_org_id = active_mem["org_id"]

    email_ok = bool(row["email_verified"])
    mfa_enrolled = bool(row["mfa_enrolled"])
    mfa_verified = bool(row["mfa_verified"])
    is_admin = bool(row["is_platform_admin"])

    if not email_ok:
        req_step = "verify_email"
    elif not mfa_enrolled:
        req_step = "enroll_mfa"
    elif not mfa_verified:
        req_step = "verify_mfa"
    elif active_mem is None:
        req_step = "access_pending" if not is_admin else "ready"
    elif active_mem["status"] == "pending_approval":
        req_step = "access_pending" if not is_admin else "ready"
    elif active_mem["status"] in ("suspended", "revoked"):
        req_step = "access_denied" if not is_admin else "ready"
    else:
        req_step = "ready"

    perms: list[str] = []
    if req_step == "ready":
        role = active_mem["role"] if (active_mem and active_mem["status"] == "active") else None
        perms = permissions_for_role(role, is_platform_admin=is_admin)

    return SessionContext(
        session_id=row["session_id"],
        user_id=row["user_id"],
        email=row["email"],
        full_name=row["full_name"],
        job_title=row["job_title"],
        email_verified=email_ok,
        mfa_enrolled=mfa_enrolled,
        mfa_verified=mfa_verified,
        mfa_method=row["mfa_method"],
        is_platform_admin=is_admin,
        theme_preference=row["theme_preference"],
        account_status=row["account_status"],
        created_at_utc=row["user_created_at"],
        csrf_token=row["csrf_token"],
        active_org_id=active_org_id,
        active_membership=active_mem,
        memberships=mems,
        permissions=perms,
        required_step=req_step,
    )


def require_session(request: Request) -> SessionContext:
    ctx = load_session_optional(request)
    if ctx is None:
        raise HTTPException(status_code=401, detail="Authentication required.")
    return ctx


def require_csrf(request: Request, ctx: SessionContext = Depends(require_session)) -> SessionContext:
    if request.method.upper() in ("POST", "PUT", "PATCH", "DELETE"):
        header_tok = request.headers.get("X-FlowOS-CSRF", "").strip()
        if not header_tok or not constant_time_equal(header_tok, ctx.csrf_token):
            raise HTTPException(status_code=403, detail="Invalid or missing CSRF token.")
    return ctx


def require_authorized_workspace(request: Request, ctx: SessionContext = Depends(require_session)) -> SessionContext:
    if not ctx.email_verified:
        raise HTTPException(status_code=403, detail="EMAIL_VERIFICATION_REQUIRED")
    if not ctx.mfa_enrolled:
        raise HTTPException(status_code=403, detail="MFA_ENROLLMENT_REQUIRED")
    if not ctx.mfa_verified:
        raise HTTPException(status_code=403, detail="MFA_VERIFICATION_REQUIRED")
    if ctx.required_step == "access_pending":
        raise HTTPException(status_code=403, detail="ORGANIZATION_ACCESS_PENDING_APPROVAL")
    if ctx.required_step != "ready":
        raise HTTPException(status_code=403, detail="ORGANIZATION_ACCESS_DENIED")
    return ctx


def require_permission(perm: str) -> Callable[..., SessionContext]:
    def _dep(request: Request, ctx: SessionContext = Depends(require_authorized_workspace)) -> SessionContext:
        db: EnterpriseDB = request.app.state.db
        if is_governance_forbidden(perm):
            record_audit_event(
                db,
                action=f"governance_block:{perm}",
                resource=request.url.path,
                outcome="deny",
                actor_user_id=ctx.user_id,
                actor_email=ctx.email,
                org_id=ctx.active_org_id,
                ip_address=request.client.host if request.client else "",
                request_id=getattr(request.state, "request_id", ""),
            )
            raise HTTPException(status_code=403, detail=f"GOVERNANCE_LOCKED: {perm} is permanently prohibited.")
        if perm not in ctx.permissions:
            record_audit_event(
                db,
                action=f"rbac_deny:{perm}",
                resource=request.url.path,
                outcome="deny",
                actor_user_id=ctx.user_id,
                actor_email=ctx.email,
                org_id=ctx.active_org_id,
                ip_address=request.client.host if request.client else "",
                request_id=getattr(request.state, "request_id", ""),
            )
            raise HTTPException(status_code=403, detail=f"Missing required permission: {perm}")
        return ctx

    return _dep
