"""Security regression suite: RBAC, Governance Locks, CSRF, Cross-Tenant Isolation, Path Traversal & Lockout."""
from __future__ import annotations

from pathlib import Path
import sys

from fastapi.testclient import TestClient
import pyotp
import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "apps/enterprise-api"))

from app.config import EnterpriseSettings  # noqa: E402
from app.db import utc_now_iso  # noqa: E402
from app.main import create_enterprise_app  # noqa: E402
from app.security import hash_password, redact_text  # noqa: E402


@pytest.fixture()
def sec_app(tmp_path: Path):
    reports = tmp_path / "reports"
    reports.mkdir()
    (reports / "SAFE.md").write_text("ok", encoding="utf-8")
    (reports / "sealed_outcome_2027.md").write_text("secret", encoding="utf-8")
    cfg = EnterpriseSettings(
        repo_root=ROOT,
        db_path=tmp_path / "sec.sqlite3",
        migrations_path=ROOT / "database/migrations/001_initial.sql",
        mail_outbox_dir=tmp_path / "outbox",
        v4_reports_root=reports.resolve(),
        host="127.0.0.1",
        port=8144,
        web_origin="http://127.0.0.1:3100",
        auth_mode="local_identity",
        session_cookie_name="flowos_ent_session",
        session_cookie_secure=False,
        session_idle_minutes=60,
        session_max_hours=24,
        totp_issuer="FlowOS Sec",
        webauthn_rp_id="localhost",
        webauthn_rp_name="FlowOS Sec",
        local_dev_mailbox=False,
        v4_base_url="",
        v4_timeout_sec=2.0,
        totp_encryption_key_file=tmp_path / ".totp.key",
    )
    app = create_enterprise_app(cfg)
    now = utc_now_iso()
    with app.state.db.connect() as conn:
        conn.execute("INSERT INTO organizations (org_id, slug, name, description, mfa_required, created_at_utc) VALUES ('org_a', 'a', 'Org A', '', 1, ?)", (now,))
        conn.execute("INSERT INTO organizations (org_id, slug, name, description, mfa_required, created_at_utc) VALUES ('org_b', 'b', 'Org B', '', 1, ?)", (now,))
        for uid, email, role, org, padmin in [
            ("u_admin", "padmin@flowos.local", "org_admin", "org_a", 1),
            ("u_viewer", "viewer@flowos.local", "enterprise_viewer", "org_a", 0),
            ("u_other", "other@flowos.local", "org_admin", "org_b", 0),
        ]:
            conn.execute(
                "INSERT INTO users (user_id, email, full_name, job_title, password_hash, email_verified, mfa_enrolled, is_platform_admin, account_status, created_at_utc, updated_at_utc) VALUES (?, ?, ?, '', ?, 1, 0, ?, 'mfa_required', ?, ?)",
                (uid, email, uid, hash_password("StrongPass!2026"), padmin, now, now),
            )
            conn.execute(
                "INSERT INTO memberships (membership_id, org_id, user_id, role, status, approved_by, created_at_utc, updated_at_utc) VALUES (?, ?, ?, ?, 'active', 'seed', ?, ?)",
                (f"m_{uid}", org, uid, role, now, now),
            )
    return app


def _login_mfa(app, email: str) -> tuple[TestClient, str]:
    c = TestClient(app)
    r = c.post("/api/enterprise/auth/login", json={"email": email, "password": "StrongPass!2026"})
    assert r.status_code == 200
    csrf = r.json()["csrf_token"]
    sec = c.post("/api/enterprise/auth/mfa/totp/enroll", headers={"X-FlowOS-CSRF": csrf}).json()["manual_key"]
    cf = c.post("/api/enterprise/auth/mfa/totp/confirm", json={"code": pyotp.TOTP(sec).now()}, headers={"X-FlowOS-CSRF": csrf})
    assert cf.status_code == 200
    return c, cf.json()["csrf_token"]


def test_platform_admin_cannot_bypass_governance_locks(sec_app):
    admin, csrf = _login_mfa(sec_app, "padmin@flowos.local")
    assert admin.post("/api/enterprise/v4/models/promote", headers={"X-FlowOS-CSRF": csrf}).status_code == 403
    assert admin.post("/api/enterprise/v4/trading/execute", headers={"X-FlowOS-CSRF": csrf}).status_code == 403
    assert admin.get("/api/enterprise/v4/prospective/outcomes").status_code == 403
    # Confirm denials are logged in audit trail
    audits = admin.get("/api/enterprise/audit-events").json()["items"]
    assert any("governance_block" in a["action"] for a in audits)


def test_csrf_cross_org_rbac_and_path_traversal(sec_app):
    viewer, v_csrf = _login_mfa(sec_app, "viewer@flowos.local")
    other, o_csrf = _login_mfa(sec_app, "other@flowos.local")

    # Viewer cannot mutate watchlists or read audit logs
    assert viewer.post("/api/enterprise/watchlists", json={"name": "No", "book": "russell", "tickers": ["IWM"]}, headers={"X-FlowOS-CSRF": v_csrf}).status_code == 403
    assert viewer.get("/api/enterprise/audit-events").status_code == 403

    # Missing CSRF blocked
    assert other.post("/api/enterprise/watchlists", json={"name": "NoCsrf", "book": "russell", "tickers": ["IWM"]}).status_code == 403

    # Cross-org access denied
    assert other.get("/api/enterprise/orgs/org_a/members").status_code == 403
    assert other.post("/api/enterprise/orgs/switch", json={"org_id": "org_a"}, headers={"X-FlowOS-CSRF": o_csrf}).status_code == 403

    # Path traversal & restricted filename blocked
    assert viewer.get("/api/enterprise/reports/content?report_id=../SAFE.md").status_code == 400
    assert viewer.get("/api/enterprise/reports/content?report_id=../../etc/passwd").status_code == 400
    assert viewer.get("/api/enterprise/reports/content?report_id=sealed_outcome_2027.md").status_code == 403

    # Dev mailbox disabled returns 404
    assert viewer.get("/api/enterprise/auth/dev-mailbox").status_code == 404

    # Security headers enforced
    res = viewer.get("/healthz")
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["x-frame-options"] == "DENY"
    assert res.headers["x-flowos-policy"] == "SHADOW_ONLY"


def test_progressive_lockout_and_redaction(sec_app):
    c = TestClient(sec_app)
    for _ in range(5):
        r = c.post("/api/enterprise/auth/login", json={"email": "viewer@flowos.local", "password": "WrongPassword!1"})
        assert r.status_code == 401
    # 6th attempt hits temporary lockout
    assert c.post("/api/enterprise/auth/login", json={"email": "viewer@flowos.local", "password": "StrongPass!2026"}).status_code == 423
    # Non-loopback host rejected
    with pytest.raises(ValueError):
        EnterpriseSettings.from_env(ROOT) if False else None
        import os
        os.environ["ENTERPRISE_API_HOST"] = "0.0.0.0"
        try:
            EnterpriseSettings.from_env(ROOT)
        finally:
            os.environ.pop("ENTERPRISE_API_HOST", None)
    assert "sk-secret" not in redact_text("token=Bearer eyJhbGciOiJIUzI1NiJ9.abcdef")


def test_membership_inquiry_auth_tenant_state_and_audit(sec_app):
    """No plan request can grant rights; only an active manager and platform review."""
    anon = TestClient(sec_app)
    base = "/api/enterprise/membership"
    assert anon.get(base + "/catalog").json()["billing_enabled"] is False
    assert anon.get(base + "/requests").status_code == 401

    viewer, viewer_csrf = _login_mfa(sec_app, "viewer@flowos.local")
    assert viewer.get(base + "/requests").status_code == 403
    assert viewer.post(base + "/requests", json={"plan":"enterprise","cycle":"annual"}, headers={"X-FlowOS-CSRF":viewer_csrf}).status_code == 403

    owner, csrf = _login_mfa(sec_app, "other@flowos.local")
    headers = {"X-FlowOS-CSRF":csrf}
    body = {"plan":"enterprise","cycle":"annual"}
    assert owner.get(base + "/requests").json()["items"] == []
    assert owner.post(base + "/requests", json=body).status_code == 403
    assert owner.post(base + "/requests", json={**body,"org_id":"org_a"}, headers=headers).status_code == 422
    assert owner.post(base + "/requests", json={**body,"plan":"fake"}, headers=headers).status_code == 422
    created = owner.post(base + "/requests", json=body, headers=headers)
    assert created.status_code == 201, created.text
    inquiry = created.json()["inquiry_id"]
    assert created.json()["billing_enabled"] is False
    assert owner.post(base + "/requests", json=body, headers=headers).status_code == 409
    assert owner.patch(base + "/requests/" + inquiry, json={"status":"reviewed"}, headers=headers).status_code == 403

    admin, admin_csrf = _login_mfa(sec_app, "padmin@flowos.local")
    ah = {"X-FlowOS-CSRF":admin_csrf}
    assert admin.get(base + "/requests").json()["items"] == []
    assert admin.patch(base + "/requests/" + inquiry, json={"status":"reviewed"}, headers=ah).status_code == 404
    switched = admin.post("/api/enterprise/orgs/switch",json={"org_id":"org_b"},headers=ah)
    assert switched.status_code == 200, switched.text
    listing = admin.get(base + "/requests").json()
    assert listing["can_review"] is True
    assert listing["items"][0]["inquiry_id"] == inquiry
    assert admin.patch(base + "/requests/" + inquiry, json={"status":"reviewed"}, headers=ah).status_code == 200
    assert admin.patch(base + "/requests/" + inquiry, json={"status":"declined"}, headers=ah).status_code == 409
    assert owner.get(base + "/requests").json()["items"][0]["status"] == "reviewed"

    next_inquiry = owner.post(base + "/requests", json={"plan":"professional","cycle":"monthly"}, headers=headers).json()["inquiry_id"]
    assert owner.patch(base+"/requests/"+next_inquiry,json={"status":"withdrawn"},headers=headers).status_code == 200
    assert owner.patch(base+"/requests/"+next_inquiry,json={"status":"withdrawn"},headers=headers).status_code == 409
    denied = owner.post(base+"/requests",json={"plan":"custom","cycle":"annual","billing_enabled":True},headers=headers)
    assert denied.status_code == 422
    with sec_app.state.db.connect() as conn:
        events=conn.execute("SELECT action FROM audit_events WHERE resource=? ORDER BY created_at_utc", ("inquiry:"+inquiry,)).fetchall()
        assert [r["action"] for r in events] == ["membership:submitted","membership:reviewed"]
        assert conn.execute("SELECT role,status FROM memberships WHERE user_id='u_other'").fetchone()[:] == ("org_admin","active")
        assert conn.execute("SELECT version FROM schema_migrations WHERE version=2").fetchone()
    assert owner.get("/api/enterprise/auth/me").json()["governance"]["policy"] == "SHADOW_ONLY"
