"""Seed an optional local demo administrator account with mandatory MFA enrollment state.
Does NOT hardcode secrets; reads FLOWOS_DEMO_ADMIN_EMAIL & FLOWOS_DEMO_ADMIN_PASSWORD from env.
"""
from __future__ import annotations

import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "apps/enterprise-api"))

from app.config import EnterpriseSettings  # noqa: E402
from app.db import EnterpriseDB, utc_now_iso  # noqa: E402
from app.security import hash_password, validate_password_policy  # noqa: E402


def main() -> None:
    email = os.environ.get("FLOWOS_DEMO_ADMIN_EMAIL", "").strip().lower()
    password = os.environ.get("FLOWOS_DEMO_ADMIN_PASSWORD", "")
    if not email or not password:
        raise SystemExit("Set FLOWOS_DEMO_ADMIN_EMAIL and FLOWOS_DEMO_ADMIN_PASSWORD before running seed_demo.py.")
    validate_password_policy(password)
    cfg = EnterpriseSettings.from_env(ROOT)
    db = EnterpriseDB(cfg.db_path, cfg.migrations_path)
    now = utc_now_iso()
    with db.connect() as conn:
        if not conn.execute("SELECT 1 FROM organizations WHERE org_id = 'org_flowos_core'").fetchone():
            conn.execute(
                "INSERT INTO organizations (org_id, slug, name, description, mfa_required, created_at_utc) VALUES ('org_flowos_core', 'flowos-research', 'FlowOS Research Lab', 'Default isolated SHADOW_ONLY research workspace.', 1, ?)",
                (now,),
            )
        row = conn.execute("SELECT user_id FROM users WHERE email = ?", (email,)).fetchone()
        uid = row["user_id"] if row else "usr_local_demo_admin"
        if not row:
            conn.execute(
                "INSERT INTO users (user_id, email, full_name, job_title, password_hash, email_verified, mfa_enrolled, is_platform_admin, account_status, created_at_utc, updated_at_utc) VALUES (?, ?, 'Local Platform Admin', 'Principal Architect', ?, 1, 0, 1, 'mfa_required', ?, ?)",
                (uid, email, hash_password(password), now, now),
            )
        conn.execute(
            "INSERT INTO memberships (membership_id, org_id, user_id, role, status, approved_by, created_at_utc, updated_at_utc) VALUES ('mem_demo_admin', 'org_flowos_core', ?, 'org_admin', 'active', ?, ?, ?) ON CONFLICT(org_id, user_id) DO NOTHING",
            (uid, uid, now, now),
        )
    print(f"OK demo admin seeded ({email}) — MFA enrollment remains mandatory on first sign-in.")


if __name__ == "__main__":
    main()
