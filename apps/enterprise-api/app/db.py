"""Isolated SQLite WAL application database with versioned migrations & parameterized queries."""
from __future__ import annotations

from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
import sqlite3
import threading
from typing import Iterator


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class EnterpriseDB:
    def __init__(self, db_path: Path, migration_sql_path: Path) -> None:
        self.db_path = Path(db_path).resolve()
        self.migration_sql_path = Path(migration_sql_path).resolve()
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.RLock()
        self.migrate()

    @contextmanager
    def connect(self) -> Iterator[sqlite3.Connection]:
        with self._lock:
            conn = sqlite3.connect(str(self.db_path), timeout=30.0, isolation_level="DEFERRED")
            conn.row_factory = sqlite3.Row
            try:
                conn.execute("PRAGMA foreign_keys = ON;")
                conn.execute("PRAGMA busy_timeout = 10000;")
                conn.execute("PRAGMA journal_mode = WAL;")
                conn.execute("PRAGMA synchronous = NORMAL;")
                yield conn
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                conn.close()

    def migrate(self) -> None:
        sql = self.migration_sql_path.read_text(encoding="utf-8")
        with self.connect() as conn:
            conn.executescript(sql)
            existing = conn.execute("SELECT version FROM schema_migrations WHERE version = 1").fetchone()
            if not existing:
                conn.execute(
                    "INSERT INTO schema_migrations (version, applied_at_utc, description) VALUES (1, ?, ?)",
                    (utc_now_iso(), "Initial FlowOS Enterprise schema (identity, MFA, WebAuthn, orgs, RBAC, audit)"),
                )
        # Additive, idempotent migration. Record the version only after all DDL succeeds.
        second = self.migration_sql_path.with_name("002_membership_inquiries.sql")
        with self.connect() as conn:
            conn.executescript(second.read_text(encoding="utf-8"))
            conn.execute(
                "INSERT OR IGNORE INTO schema_migrations (version, applied_at_utc, description) VALUES (2, ?, ?)",
                (utc_now_iso(), "Organization membership inquiry lifecycle (no billing or entitlement activation)"),
            )
        third = self.migration_sql_path.with_name("003_prediction_history.sql")
        if third.is_file():
            with self.connect() as conn:
                conn.executescript(third.read_text(encoding="utf-8"))
                conn.execute(
                    "INSERT OR IGNORE INTO schema_migrations (version, applied_at_utc, description) VALUES (3, ?, ?)",
                    (utc_now_iso(), "Org-scoped historical research replay history (separate from prospective ledger)"),
                )

    def health_check(self) -> dict[str, object]:
        with self.connect() as conn:
            chk = str(conn.execute("PRAGMA integrity_check").fetchone()[0])
            users = int(conn.execute("SELECT COUNT(*) FROM users").fetchone()[0])
            orgs = int(conn.execute("SELECT COUNT(*) FROM organizations").fetchone()[0])
            return {"ok": chk == "ok", "integrity": chk, "users": users, "organizations": orgs}
