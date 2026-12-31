"""Local membership inquiries: tenant-scoped, audited, no charges or entitlements."""
from __future__ import annotations

import json
import sqlite3
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict

from .db import utc_now_iso
from .deps import SessionContext, require_authorized_workspace, require_csrf

Plan = Literal["professional", "enterprise", "custom"]
Cycle = Literal["monthly", "annual"]


class InquiryBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    plan: Plan
    cycle: Cycle


class ResolveBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal["reviewed", "declined", "withdrawn"]


def _organization(conn: sqlite3.Connection, ctx: SessionContext) -> str:
    oid = ctx.active_org_id
    if not oid or not conn.execute("SELECT 1 FROM organizations WHERE org_id=?", (oid,)).fetchone():
        raise HTTPException(403, "Active organization required.")
    if not ctx.is_platform_admin:
        member = conn.execute(
            "SELECT role FROM memberships WHERE org_id=? AND user_id=? AND status='active'",
            (oid, ctx.user_id),
        ).fetchone()
        if not member or member["role"] != "org_admin":
            raise HTTPException(403, "Organization management permission required.")
    if "org:manage" not in ctx.permissions and not ctx.is_platform_admin:
        raise HTTPException(403, "Organization management permission required.")
    return oid


def _audit(conn: sqlite3.Connection, request: Request, ctx: SessionContext, oid: str, inquiry_id: str, status: str) -> None:
    # Commit state and audit together. Never include credentials, free-form data or payment fields.
    conn.execute(
        """INSERT INTO audit_events(event_id,org_id,actor_user_id,actor_email,action,resource,outcome,ip_address,
                  request_id,details_json,created_at_utc) VALUES(?,?,?,?,?,?,?,?,?,?,?)""",
        ("evt_" + uuid.uuid4().hex[:16], oid, ctx.user_id, ctx.email, "membership:" + status,
         "inquiry:" + inquiry_id, "success", (request.client.host if request.client else "")[:64],
         getattr(request.state, "request_id", "")[:64], json.dumps({"status": status}), utc_now_iso()),
    )


def build_membership_router() -> APIRouter:
    router = APIRouter(prefix="/api/enterprise/membership", tags=["Membership inquiries"])

    @router.get("/catalog")
    def catalog():
        return {"plans": ["free", "professional", "enterprise", "custom"], "cycles": ["monthly", "annual"],
                "billing_enabled": False, "commercial_entitlements_enabled": False}

    @router.get("/requests")
    def requests(request: Request, ctx: SessionContext = Depends(require_authorized_workspace)):
        with request.app.state.db.connect() as conn:
            oid = _organization(conn, ctx)
            rows = conn.execute(
                """SELECT inquiry_id, plan, cycle, status, created_at_utc, updated_at_utc
                   FROM membership_inquiries WHERE org_id=? ORDER BY created_at_utc DESC LIMIT 100""",
                (oid,),
            ).fetchall()
        return {"items": [dict(r) for r in rows], "billing_enabled": False,
                "commercial_entitlements_enabled": False, "can_review": ctx.is_platform_admin}

    @router.post("/requests", status_code=201)
    def submit(body: InquiryBody, request: Request, ctx: SessionContext = Depends(require_authorized_workspace)):
        require_csrf(request, ctx)
        inquiry_id = "inq_" + uuid.uuid4().hex[:16]
        now = utc_now_iso()
        with request.app.state.db.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            oid = _organization(conn, ctx)
            if conn.execute("SELECT 1 FROM membership_inquiries WHERE org_id=? AND status='submitted'", (oid,)).fetchone():
                raise HTTPException(409, "An open inquiry already exists for this organization.")
            conn.execute(
                """INSERT INTO membership_inquiries(inquiry_id,org_id,requested_by,plan,cycle,status,
                   created_at_utc,updated_at_utc) VALUES(?,?,?,?,?,'submitted',?,?)""",
                (inquiry_id, oid, ctx.user_id, body.plan, body.cycle, now, now),
            )
            _audit(conn, request, ctx, oid, inquiry_id, "submitted")
        return {"inquiry_id": inquiry_id, "status": "submitted", "billing_enabled": False}

    @router.patch("/requests/{inquiry_id}")
    def resolve(inquiry_id: str, body: ResolveBody, request: Request,
                ctx: SessionContext = Depends(require_authorized_workspace)):
        require_csrf(request, ctx)
        if body.status != "withdrawn" and not ctx.is_platform_admin:
            raise HTTPException(403, "Platform administrator review required.")
        with request.app.state.db.connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            oid = _organization(conn, ctx)
            row = conn.execute(
                "SELECT status FROM membership_inquiries WHERE inquiry_id=? AND org_id=?", (inquiry_id, oid)
            ).fetchone()
            if not row:
                raise HTTPException(404, "Inquiry not found.")
            if row["status"] != "submitted":
                raise HTTPException(409, "Only submitted inquiries can transition.")
            conn.execute(
                """UPDATE membership_inquiries SET status=?, updated_at_utc=?, resolved_by=?
                   WHERE inquiry_id=? AND org_id=? AND status='submitted'""",
                (body.status, utc_now_iso(), ctx.user_id, inquiry_id, oid),
            )
            _audit(conn, request, ctx, oid, inquiry_id, body.status)
        return {"inquiry_id": inquiry_id, "status": body.status, "billing_enabled": False}

    return router
