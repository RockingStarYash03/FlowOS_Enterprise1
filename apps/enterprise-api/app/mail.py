"""Clearly labeled LOCAL_TESTING_MAIL_SINK (never claims external email delivery)."""
from __future__ import annotations

import json
from pathlib import Path
import uuid

from .db import EnterpriseDB, utc_now_iso


class LocalMailSink:
    """Persists verification/reset/invitation emails locally for transparent dev/demo testing."""

    def __init__(self, db: EnterpriseDB, outbox_dir: Path) -> None:
        self.db = db
        self.outbox_dir = Path(outbox_dir)
        self.outbox_dir.mkdir(parents=True, exist_ok=True)

    def send(
        self,
        *,
        recipient: str,
        subject: str,
        purpose: str,
        body_text: str,
        action_url: str | None = None,
    ) -> dict[str, str]:
        mail_id = f"mail_{uuid.uuid4().hex[:14]}"
        ts = utc_now_iso()
        with self.db.connect() as conn:
            conn.execute(
                """
                INSERT INTO email_outbox (mail_id, recipient, subject, purpose, body_text, action_url, created_at_utc)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (mail_id, recipient.lower(), subject, purpose, body_text, action_url, ts),
            )
        eml_fp = self.outbox_dir / f"{mail_id}.json"
        eml_fp.write_text(
            json.dumps(
                {
                    "delivery_mode": "LOCAL_TESTING_MAIL_SINK",
                    "mail_id": mail_id,
                    "recipient": recipient.lower(),
                    "subject": subject,
                    "purpose": purpose,
                    "body_text": body_text,
                    "action_url": action_url,
                    "created_at_utc": ts,
                },
                indent=2,
            ),
            encoding="utf-8",
        )
        return {"mail_id": mail_id, "delivery_mode": "LOCAL_TESTING_MAIL_SINK"}

    def list_recent(self, *, recipient: str | None = None, limit: int = 30) -> list[dict[str, object]]:
        with self.db.connect() as conn:
            if recipient:
                rows = conn.execute(
                    "SELECT mail_id, recipient, subject, purpose, body_text, action_url, created_at_utc "
                    "FROM email_outbox WHERE recipient = ? ORDER BY created_at_utc DESC LIMIT ?",
                    (recipient.lower(), limit),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT mail_id, recipient, subject, purpose, body_text, action_url, created_at_utc "
                    "FROM email_outbox ORDER BY created_at_utc DESC LIMIT ?",
                    (limit,),
                ).fetchall()
        return [{**dict(r), "delivery_mode": "LOCAL_TESTING_MAIL_SINK"} for r in rows]
