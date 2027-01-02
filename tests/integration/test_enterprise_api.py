"""End-to-end integration tests for FlowOS Enterprise API (signup -> verify -> MFA -> org -> workspace)."""
from __future__ import annotations

from pathlib import Path
import re
import sys

from fastapi.testclient import TestClient
import pyotp
import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "apps/enterprise-api"))

from app.config import EnterpriseSettings  # noqa: E402
from app.db import utc_now_iso  # noqa: E402
from app.main import create_enterprise_app  # noqa: E402
from app.security import hash_password  # noqa: E402


@pytest.fixture()
def ent_env(tmp_path: Path):
    db_path = tmp_path / "enterprise_test.sqlite3"
    reports_dir = tmp_path / "reports"
    reports_dir.mkdir()
    (reports_dir / "PHASE30_SUMMARY.md").write_text("# Phase 30 Verified\nClean summary.", encoding="utf-8")
    (reports_dir / "sealed_outcome_secret.md").write_text("DO NOT EXPOSE", encoding="utf-8")

    cfg = EnterpriseSettings(
        repo_root=ROOT,
        db_path=db_path,
        migrations_path=ROOT / "database/migrations/001_initial.sql",
        mail_outbox_dir=tmp_path / "outbox",
        v4_reports_root=reports_dir.resolve(),
        host="127.0.0.1",
        port=8144,
        web_origin="http://127.0.0.1:3100",
        auth_mode="local_identity",
        session_cookie_name="flowos_ent_session",
        session_cookie_secure=False,
        session_idle_minutes=60,
        session_max_hours=24,
        totp_issuer="FlowOS Test",
        webauthn_rp_id="localhost",
        webauthn_rp_name="FlowOS Test",
        local_dev_mailbox=True,
        v4_base_url="",
        v4_timeout_sec=3.0,
        totp_encryption_key_file=tmp_path / ".totp.key",
    )
    app = create_enterprise_app(cfg)
    with app.state.db.connect() as conn:
        now = utc_now_iso()
        conn.execute(
            "INSERT INTO organizations (org_id, slug, name, description, mfa_required, created_at_utc) VALUES ('org_alpha', 'alpha', 'Alpha Lab', '', 1, ?)",
            (now,),
        )
        conn.execute(
            "INSERT INTO organizations (org_id, slug, name, description, mfa_required, created_at_utc) VALUES ('org_beta', 'beta', 'Beta Lab', '', 1, ?)",
            (now,),
        )
        # Seed a verified platform admin (still requires MFA!)
        conn.execute(
            "INSERT INTO users (user_id, email, full_name, job_title, password_hash, email_verified, mfa_enrolled, is_platform_admin, account_status, created_at_utc, updated_at_utc) VALUES ('usr_admin', 'admin@flowos.local', 'Admin', 'Lead', ?, 1, 0, 1, 'mfa_required', ?, ?)",
            (hash_password("AdminStrong!2026"), now, now),
        )
        conn.execute(
            "INSERT INTO memberships (membership_id, org_id, user_id, role, status, approved_by, created_at_utc, updated_at_utc) VALUES ('mem_admin', 'org_alpha', 'usr_admin', 'org_admin', 'active', 'usr_admin', ?, ?)",
            (now, now),
        )
    return app


def _extract_token(url: str) -> str:
    m = re.search(r"token=([^&\s]+)", url)
    assert m, f"No token found in {url}"
    return m.group(1)


def _complete_totp(client: TestClient, csrf: str) -> tuple[str, list[str], str]:
    enr = client.post("/api/enterprise/auth/mfa/totp/enroll", headers={"X-FlowOS-CSRF": csrf})
    assert enr.status_code == 200, enr.text
    secret = enr.json()["manual_key"]
    assert enr.json()["qr_svg_data_uri"].startswith("data:image/svg+xml;base64,")
    code = pyotp.TOTP(secret).now()
    conf = client.post("/api/enterprise/auth/mfa/totp/confirm", json={"code": code}, headers={"X-FlowOS-CSRF": csrf})
    assert conf.status_code == 200, conf.text
    data = conf.json()
    assert len(data["recovery_codes"]) == 10
    return secret, data["recovery_codes"], data["csrf_token"]


def test_full_onboarding_mfa_and_workspace_lifecycle(ent_env):
    client = TestClient(ent_env)
    # Public status works without auth
    st = client.get("/api/enterprise/public/status")
    assert st.status_code == 200
    assert st.json()["governance_policy"] == "SHADOW_ONLY"

    # Public demo request saves locally
    dr = client.post("/api/enterprise/public/demo-request", json={"full_name": "Ada", "work_email": "ada@example.org", "organization": "Quant Co"})
    assert dr.status_code == 200
    assert dr.json()["status"] == "RECEIVED_LOCALLY"

    # 1. Signup
    su = client.post("/api/enterprise/auth/signup", json={"full_name": "Jane Quant", "email": "jane@flowos.local", "password": "SecurePass!2026"})
    assert su.status_code == 200
    assert su.json()["required_step"] == "verify_email"
    me = client.get("/api/enterprise/auth/me").json()
    csrf = me["csrf_token"]

    # Blocked before email verify & MFA
    assert client.get("/api/enterprise/watchlists").status_code == 403
    assert client.get("/api/enterprise/reports").status_code == 403

    # 2. Verify email from local testing mail sink
    inbox = client.get("/api/enterprise/auth/dev-mailbox?email=jane@flowos.local").json()
    tok = _extract_token(inbox["items"][0]["action_url"])
    ve = client.post("/api/enterprise/auth/verify-email", json={"token": tok})
    assert ve.status_code == 200
    # Token is single-use
    assert client.post("/api/enterprise/auth/verify-email", json={"token": tok}).status_code == 400

    # 3. Enroll TOTP MFA
    secret, recovery_codes, csrf = _complete_totp(client, csrf)
    # New account defaults to pending_approval -> STILL blocked!
    assert client.get("/api/enterprise/auth/me").json()["required_step"] == "access_pending"
    assert client.get("/api/enterprise/watchlists").status_code == 403

    # 4. Admin logs in, enrolls MFA, approves Jane as quant_researcher
    admin = TestClient(ent_env)
    lg = admin.post("/api/enterprise/auth/login", json={"email": "admin@flowos.local", "password": "AdminStrong!2026"})
    assert lg.status_code == 200
    admin_csrf = lg.json()["csrf_token"]
    _, _, admin_csrf = _complete_totp(admin, admin_csrf)

    members = admin.get("/api/enterprise/orgs/org_alpha/members").json()["items"]
    jane_mem = next(m for m in members if m["email"] == "jane@flowos.local")
    upd = admin.patch(
        f"/api/enterprise/orgs/org_alpha/members/{jane_mem['membership_id']}",
        json={"role": "quant_researcher", "status": "active"},
        headers={"X-FlowOS-CSRF": admin_csrf},
    )
    assert upd.status_code == 200

    # 5. Jane now accesses watchlists & safe reports
    assert client.get("/api/enterprise/auth/me").json()["required_step"] == "ready"
    wl = client.post("/api/enterprise/watchlists", json={"name": "SmallCap", "book": "russell", "tickers": ["iwm", "vti"]}, headers={"X-FlowOS-CSRF": csrf})
    assert wl.status_code == 200
    wid = wl.json()["watchlist_id"]
    assert client.get("/api/enterprise/watchlists").json()["items"][0]["tickers"] == ["IWM", "VTI"]
    assert client.delete(f"/api/enterprise/watchlists/{wid}", headers={"X-FlowOS-CSRF": csrf}).status_code == 200

    # Reports exclude sealed_outcome files
    rlist = client.get("/api/enterprise/reports").json()["items"]
    assert any(r["title"] == "PHASE30_SUMMARY.md" for r in rlist)
    assert not any("sealed_outcome" in r["id"] for r in rlist)

    # 6. Recovery code is single-use
    re_login = client.post("/api/enterprise/auth/login", json={"email": "jane@flowos.local", "password": "SecurePass!2026"})
    csrf2 = re_login.json()["csrf_token"]
    rc = recovery_codes[0]
    assert client.post("/api/enterprise/auth/mfa/recovery/verify", json={"code": rc}, headers={"X-FlowOS-CSRF": csrf2}).status_code == 200
    # Replaying same recovery code fails!
    re_login2 = client.post("/api/enterprise/auth/login", json={"email": "jane@flowos.local", "password": "SecurePass!2026"})
    csrf3 = re_login2.json()["csrf_token"]
    assert client.post("/api/enterprise/auth/mfa/recovery/verify", json={"code": rc}, headers={"X-FlowOS-CSRF": csrf3}).status_code == 401

    # Replay same or older TOTP step fails deterministically across 30-second wall-clock boundaries
    totp = pyotp.TOTP(secret)
    prev_step_code = totp.at(((int(__import__("time").time()) // 30) - 1) * 30)
    assert client.post("/api/enterprise/auth/mfa/totp/verify", json={"code": prev_step_code}, headers={"X-FlowOS-CSRF": csrf3}).status_code == 409
    candidate_code = totp.now()
    first_try = client.post("/api/enterprise/auth/mfa/totp/verify", json={"code": candidate_code}, headers={"X-FlowOS-CSRF": csrf3})
    if first_try.status_code == 200:
        re_login3 = client.post("/api/enterprise/auth/login", json={"email": "jane@flowos.local", "password": "SecurePass!2026"})
        csrf4 = re_login3.json()["csrf_token"]
        assert client.post("/api/enterprise/auth/mfa/totp/verify", json={"code": candidate_code}, headers={"X-FlowOS-CSRF": csrf4}).status_code == 409
    else:
        assert first_try.status_code == 409
