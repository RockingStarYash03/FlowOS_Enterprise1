"""Configuration & Immutable Governance Locks for FlowOS Enterprise API."""
from __future__ import annotations

from dataclasses import dataclass
import ipaddress
import os
from pathlib import Path
from typing import Any

ENTERPRISE_API_VERSION = "1.0.0-enterprise-local"
V4_RELEASE_TARGET = "4.0.0-rc.2-research"


def immutable_governance() -> dict[str, Any]:
    """Non-overridable research-only governance locks present on every enterprise response."""
    return {
        "policy": "SHADOW_ONLY",
        "production_eligible": False,
        "selected_production_model": None,
        "live_weight": 0.0,
        "auto_promote": False,
        "auto_retrain_enabled": False,
        "pit_certified": False,
        "public_deployment_allowed": False,
        "trading_execution_enabled": False,
        "outcomes_exposed": False,
        "backfill_prohibited": True,
    }


def is_loopback_host(host: str) -> bool:
    h = host.strip().lower()
    if h == "localhost":
        return True
    try:
        return ipaddress.ip_address(h).is_loopback
    except ValueError:
        return False


def is_loopback_url(url: str) -> bool:
    from urllib.parse import urlparse

    u = urlparse(url)
    if u.scheme not in ("http", "https"):
        return False
    if u.username or u.password:
        return False
    return is_loopback_host(u.hostname or "")


@dataclass(frozen=True)
class EnterpriseSettings:
    repo_root: Path
    db_path: Path
    migrations_path: Path
    mail_outbox_dir: Path
    v4_reports_root: Path
    host: str
    port: int
    web_origin: str
    auth_mode: str
    session_cookie_name: str
    session_cookie_secure: bool
    session_idle_minutes: int
    session_max_hours: int
    totp_issuer: str
    webauthn_rp_id: str
    webauthn_rp_name: str
    local_dev_mailbox: bool
    v4_base_url: str
    v4_timeout_sec: float
    totp_encryption_key_file: Path
    keycloak_issuer_url: str | None = None
    keycloak_client_id: str | None = None

    @classmethod
    def from_env(cls, repo_root: Path | None = None) -> "EnterpriseSettings":
        root = (repo_root or Path(__file__).resolve().parents[3]).resolve()
        host = os.environ.get("ENTERPRISE_API_HOST", "127.0.0.1").strip()
        if not is_loopback_host(host) and os.environ.get("FLOWOS_ENTERPRISE_CONTAINER_BRIDGE") != "1":
            raise ValueError(f"Enterprise API must bind to loopback host, got {host!r}")
        v4_url = os.environ.get("FLOWOS_V4_URL", "http://127.0.0.1:8044").strip().rstrip("/")
        if v4_url and not is_loopback_url(v4_url):
            raise ValueError("FLOWOS_V4_URL must point to a loopback origin in local enterprise mode")
        data_dir = root / "data"
        db_raw = os.environ.get("ENTERPRISE_DB_PATH", "").strip()
        db_path = Path(db_raw).resolve() if db_raw else (data_dir / "enterprise.sqlite3")
        ml_reports_default = root.parent / "Company_Project_V2/flowos_v4/docs/flowos_v4"
        return cls(
            repo_root=root,
            db_path=db_path,
            migrations_path=root / "database/migrations/001_initial.sql",
            mail_outbox_dir=Path(os.environ.get("EMAIL_OUTBOX_DIR", str(data_dir / "mail_outbox"))).resolve(),
            v4_reports_root=ml_reports_default.resolve(),
            host=host,
            port=int(os.environ.get("ENTERPRISE_API_PORT", "8144")),
            web_origin=os.environ.get("ENTERPRISE_WEB_URL", "http://127.0.0.1:3100").strip().rstrip("/"),
            auth_mode=os.environ.get("AUTH_MODE", "local_identity").strip(),
            session_cookie_name="flowos_ent_session",
            session_cookie_secure=os.environ.get("SESSION_COOKIE_SECURE", "false").lower() == "true",
            session_idle_minutes=max(5, int(os.environ.get("SESSION_IDLE_MINUTES", "60"))),
            session_max_hours=max(1, int(os.environ.get("SESSION_MAX_HOURS", "24"))),
            totp_issuer=os.environ.get("TOTP_ISSUER", "FlowOS Enterprise"),
            webauthn_rp_id=os.environ.get("WEBAUTHN_RP_ID", "localhost"),
            webauthn_rp_name=os.environ.get("WEBAUTHN_RP_NAME", "FlowOS Enterprise"),
            local_dev_mailbox=os.environ.get("LOCAL_DEV_MAILBOX", "true").lower() == "true",
            v4_base_url=v4_url,
            v4_timeout_sec=max(1.0, float(os.environ.get("FLOWOS_V4_TIMEOUT_SECONDS", "15"))),
            totp_encryption_key_file=db_path.parent / ".totp_fernet.key",
            keycloak_issuer_url=os.environ.get("KEYCLOAK_ISSUER_URL") or None,
            keycloak_client_id=os.environ.get("KEYCLOAK_CLIENT_ID") or None,
        )
