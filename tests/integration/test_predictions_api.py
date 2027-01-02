"""Integration & tenant-isolation tests for Enterprise Prediction Intelligence routes."""
from __future__ import annotations

from pathlib import Path
import sys
from unittest.mock import MagicMock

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
def pred_app(tmp_path: Path):
    cfg = EnterpriseSettings(
        repo_root=ROOT,
        db_path=tmp_path / "pred_ent.sqlite3",
        migrations_path=ROOT / "database/migrations/001_initial.sql",
        mail_outbox_dir=tmp_path / "outbox",
        v4_reports_root=tmp_path,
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
        local_dev_mailbox=False,
        v4_base_url="",
        v4_timeout_sec=3.0,
        totp_encryption_key_file=tmp_path / ".totp.key",
    )
    app = create_enterprise_app(cfg)
    now = utc_now_iso()
    with app.state.db.connect() as conn:
        conn.execute("INSERT INTO organizations (org_id, slug, name, description, mfa_required, created_at_utc) VALUES ('org_1', 'o1', 'Org 1', '', 1, ?)", (now,))
        conn.execute("INSERT INTO organizations (org_id, slug, name, description, mfa_required, created_at_utc) VALUES ('org_2', 'o2', 'Org 2', '', 1, ?)", (now,))
        for uid, email, role, org in [
            ("u_q1", "q1@flowos.local", "quant_researcher", "org_1"),
            ("u_q2", "q2@flowos.local", "quant_researcher", "org_2"),
            ("u_vw", "vw@flowos.local", "enterprise_viewer", "org_1"),
        ]:
            conn.execute(
                "INSERT INTO users (user_id, email, full_name, job_title, password_hash, email_verified, mfa_enrolled, is_platform_admin, account_status, created_at_utc, updated_at_utc) VALUES (?, ?, ?, '', ?, 1, 0, 0, 'mfa_required', ?, ?)",
                (uid, email, uid, hash_password("StrongPass!2026"), now, now),
            )
            conn.execute(
                "INSERT INTO memberships (membership_id, org_id, user_id, role, status, approved_by, created_at_utc, updated_at_utc) VALUES (?, ?, ?, ?, 'active', 'seed', ?, ?)",
                (f"m_{uid}", org, uid, role, now, now),
            )
    mock_v4 = MagicMock()
    mock_v4.forward.return_value = {
        "request_id": "req_1",
        "mode": "HISTORICAL_RESEARCH_REPLAY",
        "model_id": "flowos_v4/russell/xgboost_price",
        "model_version": "phase9-frozen-2023",
        "model_family": "xgboost_price",
        "artifact_sha256": "6bf933481910528bb5f7e7855af1e9a29fe1b0f67ae81fe7df79d56490de9495",
        "benchmark_etf": "XLRE",
        "target_definition": "CLOSE_TO_CLOSE_EX_DIVIDEND_PROXY",
        "horizon_sessions": 20,
        "research_probability": 0.5412,
        "raw_score": 0.1651,
        "provenance": {"dataset_id": "ds_phase8_book_research_panel"},
        "price_history": {"available": True, "series": []},
        "governance": {"policy": "SHADOW_ONLY", "production_eligible": False, "live_weight": 0.0, "pit_certified": False},
    }
    app.state.v4_client = mock_v4
    return app


def _login_mfa(app, email: str) -> tuple[TestClient, str]:
    c = TestClient(app)
    r = c.post("/api/enterprise/auth/login", json={"email": email, "password": "StrongPass!2026"})
    csrf = r.json()["csrf_token"]
    sec = c.post("/api/enterprise/auth/mfa/totp/enroll", headers={"X-FlowOS-CSRF": csrf}).json()["manual_key"]
    cf = c.post("/api/enterprise/auth/mfa/totp/confirm", json={"code": pyotp.TOTP(sec).now()}, headers={"X-FlowOS-CSRF": csrf})
    return c, cf.json()["csrf_token"]


def test_predictions_rbac_csrf_and_cross_org_history_isolation(pred_app):
    anon = TestClient(pred_app)
    assert anon.get("/api/enterprise/predictions/models").status_code == 401
    assert anon.post("/api/enterprise/predictions/analyze", json={}).status_code == 401

    viewer, v_csrf = _login_mfa(pred_app, "vw@flowos.local")
    assert viewer.post(
        "/api/enterprise/predictions/analyze",
        headers={"X-FlowOS-CSRF": v_csrf},
        json={"book": "russell", "ticker": "CDP", "session_date": "2023-12-29", "model_id": "flowos_v4/russell/xgboost_price", "version": "phase9-frozen-2023"},
    ).status_code == 403

    q1, csrf1 = _login_mfa(pred_app, "q1@flowos.local")
    # Missing CSRF blocked
    assert q1.post(
        "/api/enterprise/predictions/analyze",
        json={"book": "russell", "ticker": "CDP", "session_date": "2023-12-29", "model_id": "flowos_v4/russell/xgboost_price", "version": "phase9-frozen-2023"},
    ).status_code == 403

    # Bad ticker rejected
    assert q1.post(
        "/api/enterprise/predictions/analyze",
        headers={"X-FlowOS-CSRF": csrf1},
        json={"book": "russell", "ticker": "../DROP", "session_date": "2023-12-29", "model_id": "flowos_v4/russell/xgboost_price", "version": "phase9-frozen-2023"},
    ).status_code == 422

    # Authorized replay saves org_1 history
    ok = q1.post(
        "/api/enterprise/predictions/analyze",
        headers={"X-FlowOS-CSRF": csrf1},
        json={"book": "russell", "ticker": "CDP", "session_date": "2023-12-29", "model_id": "flowos_v4/russell/xgboost_price", "version": "phase9-frozen-2023"},
    )
    assert ok.status_code == 200, ok.text
    hid = ok.json()["history_id"]
    assert hid and len(q1.get("/api/enterprise/predictions/history").json()["items"]) == 1

    # Org 2 cannot see or delete Org 1 history
    q2, csrf2 = _login_mfa(pred_app, "q2@flowos.local")
    assert q2.get("/api/enterprise/predictions/history").json()["items"] == []
    assert q2.delete(f"/api/enterprise/predictions/history/{hid}", headers={"X-FlowOS-CSRF": csrf2}).status_code == 404

    # Org 1 can delete its own history
    assert q1.delete(f"/api/enterprise/predictions/history/{hid}", headers={"X-FlowOS-CSRF": csrf1}).status_code == 200
