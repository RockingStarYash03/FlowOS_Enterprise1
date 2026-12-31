"""Initialize isolated FlowOS Enterprise SQLite database & default research organization."""
from __future__ import annotations

from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "apps/enterprise-api"))

from app.config import EnterpriseSettings  # noqa: E402
from app.db import EnterpriseDB, utc_now_iso  # noqa: E402


def main() -> None:
    cfg = EnterpriseSettings.from_env(ROOT)
    db = EnterpriseDB(cfg.db_path, cfg.migrations_path)
    with db.connect() as conn:
        exists = conn.execute("SELECT 1 FROM organizations WHERE slug = 'flowos-research'").fetchone()
        if not exists:
            conn.execute(
                "INSERT INTO organizations (org_id, slug, name, description, mfa_required, created_at_utc) VALUES (?, ?, ?, ?, 1, ?)",
                (
                    "org_flowos_core",
                    "flowos-research",
                    "FlowOS Research Lab",
                    "Default isolated SHADOW_ONLY quantitative research workspace.",
                    utc_now_iso(),
                ),
            )
    print(f"OK database initialized at {cfg.db_path}")


if __name__ == "__main__":
    main()
