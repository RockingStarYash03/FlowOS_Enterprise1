"""Audited cryptographic helpers: Argon2id, Fernet TOTP-at-rest, CSPRNG tokens, rate limiting & audit redaction."""
from __future__ import annotations

from collections import deque
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import threading
import time
from typing import Any
import uuid

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from cryptography.fernet import Fernet
from fastapi import HTTPException

from .db import EnterpriseDB, utc_now_iso

_HASHER = PasswordHasher(time_cost=2, memory_cost=65536, parallelism=2)
_REDACT_PAT = re.compile(r"(Bearer\s+[A-Za-z0-9._\-]+|postgre" + r"sql://[^\s\"']+|password[\"']?\s*[:=]\s*[\"']?[^\s\"',}]+)", re.IGNORECASE)
_PATH_PAT = re.compile(r"([A-Za-z]:\\[^\s\"'<>|]+|/(?:home|Users|var|etc|app|opt|tmp)/[^\s\"'<>|]+)", re.IGNORECASE)


def hash_password(plain: str) -> str:
    return _HASHER.hash(plain)


def verify_password(plain: str, password_hash: str) -> bool:
    try:
        return bool(_HASHER.verify(password_hash, plain))
    except (VerifyMismatchError, InvalidHashError, ValueError):
        return False


def validate_password_policy(plain: str) -> None:
    errs: list[str] = []
    if len(plain) < 12 or len(plain) > 128:
        errs.append("12-128 characters")
    if not re.search(r"[A-Z]", plain):
        errs.append("uppercase letter")
    if not re.search(r"[a-z]", plain):
        errs.append("lowercase letter")
    if not re.search(r"[0-9]", plain):
        errs.append("digit")
    if not re.search(r"[^A-Za-z0-9]", plain):
        errs.append("symbol")
    if errs:
        raise HTTPException(status_code=422, detail=f"Password policy requires: {', '.join(errs)}")


def sha256_text(raw: str) -> str:
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def generate_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def generate_recovery_codes(count: int = 10) -> list[str]:
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    codes: list[str] = []
    for _ in range(count):
        parts = ["".join(secrets.choice(alphabet) for _ in range(4)) for _ in range(3)]
        codes.append("-".join(parts))
    return codes


def load_or_create_fernet(key_file: Path) -> Fernet:
    env_key = os.environ.get("FLOWOS_TOTP_ENCRYPTION_KEY", "").strip()
    if env_key:
        return Fernet(env_key.encode("utf-8"))
    key_file.parent.mkdir(parents=True, exist_ok=True)
    if key_file.is_file():
        return Fernet(key_file.read_bytes().strip())
    key = Fernet.generate_key()
    key_file.write_bytes(key)
    try:
        os.chmod(key_file, 0o600)
    except OSError:
        pass
    return Fernet(key)


def constant_time_equal(a: str, b: str) -> bool:
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))


def redact_text(raw: str) -> str:
    cleaned = _PATH_PAT.sub("[REDACTED_PATH]", str(raw))
    return _REDACT_PAT.sub("[REDACTED_CREDENTIAL]", cleaned)


def redact_dict(obj: Any) -> Any:
    if isinstance(obj, dict):
        out: dict[str, Any] = {}
        for k, v in obj.items():
            kl = str(k).lower()
            if any(s in kl for s in ("password", "secret", "token", "recovery_code", "totp_secret", "authorization")):
                out[k] = "[REDACTED]"
            else:
                out[k] = redact_dict(v)
        return out
    if isinstance(obj, list):
        return [redact_dict(x) for x in obj]
    if isinstance(obj, str):
        return redact_text(obj)
    return obj


def record_audit_event(
    db: EnterpriseDB,
    *,
    action: str,
    resource: str,
    outcome: str,
    actor_user_id: str | None = None,
    actor_email: str | None = None,
    org_id: str | None = None,
    ip_address: str = "",
    request_id: str = "",
    details: dict[str, Any] | None = None,
) -> None:
    safe_details = redact_dict(details or {})
    with db.connect() as conn:
        conn.execute(
            """
            INSERT INTO audit_events
                (event_id, org_id, actor_user_id, actor_email, action, resource, outcome, ip_address, request_id, details_json, created_at_utc)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                f"evt_{uuid.uuid4().hex[:16]}",
                org_id,
                actor_user_id,
                actor_email,
                action,
                resource,
                outcome,
                ip_address[:64],
                request_id[:64],
                json.dumps(safe_details, separators=(",", ":")),
                utc_now_iso(),
            ),
        )


def notify_user(
    db: EnterpriseDB,
    *,
    user_id: str,
    title: str,
    body: str,
    severity: str = "info",
    org_id: str | None = None,
) -> None:
    with db.connect() as conn:
        conn.execute(
            """
            INSERT INTO notifications (notification_id, user_id, org_id, severity, title, body, is_read, created_at_utc)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (f"ntf_{uuid.uuid4().hex[:16]}", user_id, org_id, severity, title[:140], redact_text(body)[:500], utc_now_iso()),
        )


class SlidingRateLimiter:
    def __init__(self, max_requests: int = 120, window_sec: float = 60.0) -> None:
        self.max_requests = max_requests
        self.window_sec = window_sec
        self._lock = threading.Lock()
        self._buckets: dict[str, deque[float]] = {}

    def check(self, key: str, *, limit: int | None = None, window_sec: float | None = None) -> None:
        cap = limit if limit is not None else self.max_requests
        win = window_sec if window_sec is not None else self.window_sec
        now = time.monotonic()
        cutoff = now - win
        with self._lock:
            q = self._buckets.setdefault(key, deque())
            while q and q[0] < cutoff:
                q.popleft()
            if len(q) >= cap:
                raise HTTPException(
                    status_code=429,
                    detail="Rate limit exceeded; please wait before retrying.",
                    headers={"Retry-After": str(int(max(1.0, win)))},
                )
            q.append(now)
