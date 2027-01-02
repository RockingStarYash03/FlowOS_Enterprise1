"""Enterprise Authentication, Email Verification, Mandatory TOTP MFA, Recovery Codes, WebAuthn & Sessions."""
from __future__ import annotations

import base64
from datetime import datetime, timedelta, timezone
import hmac
import io
import json
from typing import Any
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field
import pyotp
import qrcode
import qrcode.image.svg
from webauthn import (
    generate_authentication_options,
    generate_registration_options,
    options_to_json,
    verify_authentication_response,
    verify_registration_response,
)
from webauthn.helpers.structs import PublicKeyCredentialDescriptor, UserVerificationRequirement

from .config import EnterpriseSettings, immutable_governance
from .db import EnterpriseDB, utc_now_iso
from .deps import SessionContext, load_session_optional, require_csrf, require_session
from .mail import LocalMailSink
from .security import (
    SlidingRateLimiter,
    generate_recovery_codes,
    generate_token,
    hash_password,
    load_or_create_fernet,
    notify_user,
    record_audit_event,
    sha256_text,
    validate_password_policy,
    verify_password,
)


class SignupBody(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=254)
    job_title: str = Field(default="", max_length=100)
    password: str = Field(..., min_length=1, max_length=128)
    organization_name: str = Field(default="", max_length=120)


class LoginBody(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)


class TokenBody(BaseModel):
    token: str = Field(..., min_length=12, max_length=200)


class ForgotBody(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)


class ResetBody(BaseModel):
    token: str = Field(..., min_length=12, max_length=200)
    new_password: str = Field(..., min_length=1, max_length=128)


class CodeBody(BaseModel):
    code: str = Field(..., min_length=6, max_length=32)


class PreferencesBody(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    job_title: str | None = Field(default=None, max_length=100)
    theme_preference: str | None = Field(default=None, pattern="^(light|dark)$")


class WebAuthnVerifyBody(BaseModel):
    credential: dict[str, Any]
    label: str = Field(default="Passkey", max_length=60)


def _iso_after(**kwargs: int) -> str:
    return (datetime.now(timezone.utc) + timedelta(**kwargs)).isoformat()


def _parse_dt(val: str | None) -> datetime | None:
    if not val:
        return None
    dt = datetime.fromisoformat(val)
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _set_session_cookie(response: Response, settings: EnterpriseSettings, raw_token: str) -> None:
    response.set_cookie(
        key=settings.session_cookie_name,
        value=raw_token,
        httponly=True,
        samesite="lax",
        secure=settings.session_cookie_secure,
        path="/",
        max_age=settings.session_max_hours * 3600,
    )


def _create_session(
    db: EnterpriseDB,
    settings: EnterpriseSettings,
    *,
    user_id: str,
    active_org_id: str | None,
    ip: str,
    ua: str,
    mfa_verified: bool = False,
    mfa_method: str | None = None,
) -> tuple[str, str, str]:
    sid = f"ses_{uuid.uuid4().hex[:16]}"
    raw_tok = generate_token(32)
    csrf = generate_token(24)
    now = utc_now_iso()
    exp = _iso_after(hours=settings.session_max_hours)
    with db.connect() as conn:
        conn.execute(
            """
            INSERT INTO sessions (
                session_id, session_token_sha256, csrf_token, user_id, active_org_id,
                mfa_verified, mfa_method, mfa_verified_at_utc, ip_address, user_agent,
                created_at_utc, last_seen_at_utc, expires_at_utc
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                sid, sha256_text(raw_tok), csrf, user_id, active_org_id,
                1 if mfa_verified else 0, mfa_method, now if mfa_verified else None,
                ip[:64], ua[:200], now, now, exp,
            ),
        )
    return sid, raw_tok, csrf


def _qr_svg_data_uri(uri: str) -> str:
    img = qrcode.make(uri, image_factory=qrcode.image.svg.SvgImage)
    buf = io.BytesIO()
    img.save(buf)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/svg+xml;base64,{b64}"


def _match_totp_step(totp: pyotp.TOTP, code: str, *, valid_window: int = 1) -> int | None:
    cur = int(datetime.now(timezone.utc).timestamp()) // 30
    candidates = [cur]
    for offset in range(1, valid_window + 1):
        candidates.extend((cur - offset, cur + offset))
    for s in candidates:
        if hmac.compare_digest(totp.at(s * 30), code):
            return s
    return None


def build_auth_router() -> APIRouter:
    router = APIRouter(prefix="/api/enterprise/auth", tags=["Identity & MFA"])

    @router.get("/me")
    def get_me(request: Request) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        ctx = load_session_optional(request)
        if ctx is None:
            return {
                "authenticated": False,
                "user": None,
                "mfa_verified": False,
                "mfa_method": None,
                "csrf_token": None,
                "active_org_id": None,
                "active_membership": None,
                "memberships": [],
                "permissions": [],
                "required_step": "sign_in",
                "auth_mode": settings.auth_mode,
                "governance": immutable_governance(),
            }
        return ctx.to_public_dict(auth_mode=settings.auth_mode)

    @router.post("/signup")
    def signup(body: SignupBody, request: Request, response: Response) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        mail: LocalMailSink = request.app.state.mail
        rl: SlidingRateLimiter = request.app.state.rate_limiter
        ip = request.client.host if request.client else "unknown"
        rl.check(f"signup:{ip}", limit=15, window_sec=300)

        email = body.email.strip().lower()
        if "@" not in email or "." not in email.split("@")[-1]:
            raise HTTPException(status_code=422, detail="Enter a valid email address.")
        validate_password_policy(body.password)

        uid = f"usr_{uuid.uuid4().hex[:14]}"
        pw_hash = hash_password(body.password)
        verify_raw = generate_token(32)
        now = utc_now_iso()

        with db.connect() as conn:
            exists = conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone()
            if exists:
                raise HTTPException(status_code=409, detail="An account with this email already exists.")
            conn.execute(
                """
                INSERT INTO users (user_id, email, full_name, job_title, password_hash, email_verified, account_status, created_at_utc, updated_at_utc)
                VALUES (?, ?, ?, ?, ?, 0, 'pending_verification', ?, ?)
                """,
                (uid, email, body.full_name.strip(), body.job_title.strip(), pw_hash, now, now),
            )
            conn.execute(
                """
                INSERT INTO email_tokens (token_id, user_id, purpose, token_sha256, expires_at_utc, created_at_utc)
                VALUES (?, ?, 'email_verify', ?, ?, ?)
                """,
                (f"tok_{uuid.uuid4().hex[:14]}", uid, sha256_text(verify_raw), _iso_after(hours=24), now),
            )
            # Attach pending membership to default FlowOS research org if present (NEVER auto-active!)
            org_id = None
            default_org = conn.execute("SELECT org_id FROM organizations ORDER BY created_at_utc ASC LIMIT 1").fetchone()
            if default_org:
                org_id = default_org["org_id"]
                conn.execute(
                    """
                    INSERT INTO memberships (membership_id, org_id, user_id, role, status, created_at_utc, updated_at_utc)
                    VALUES (?, ?, ?, 'enterprise_viewer', 'pending_approval', ?, ?)
                    """,
                    (f"mem_{uuid.uuid4().hex[:14]}", org_id, uid, now, now),
                )

        verify_url = f"{settings.web_origin}/auth/verify-email?token={verify_raw}"
        mail.send(
            recipient=email,
            subject="Verify your FlowOS Enterprise email",
            purpose="email_verify",
            body_text=f"Welcome to FlowOS Enterprise. Confirm your email using this single-use link (valid 24h): {verify_url}",
            action_url=verify_url,
        )
        notify_user(db, user_id=uid, title="Account created — verification required", body="Verify your email and enroll MFA before requesting workspace approval.", severity="info", org_id=org_id)
        record_audit_event(db, action="auth:signup", resource=f"user:{uid}", outcome="success", actor_user_id=uid, actor_email=email, org_id=org_id, ip_address=ip)

        _, raw_tok, _ = _create_session(db, settings, user_id=uid, active_org_id=org_id, ip=ip, ua=request.headers.get("user-agent", ""), mfa_verified=False)
        _set_session_cookie(response, settings, raw_tok)
        return {
            "status": "ACCOUNT_CREATED_VERIFICATION_REQUIRED",
            "delivery_mode": "LOCAL_TESTING_MAIL_SINK",
            "required_step": "verify_email",
            "governance": immutable_governance(),
        }

    @router.post("/verify-email")
    def verify_email(body: TokenBody, request: Request) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        th = sha256_text(body.token.strip())
        now = datetime.now(timezone.utc)
        with db.connect() as conn:
            row = conn.execute(
                "SELECT * FROM email_tokens WHERE token_sha256 = ? AND purpose = 'email_verify' AND consumed_at_utc IS NULL",
                (th,),
            ).fetchone()
            if not row:
                raise HTTPException(status_code=400, detail="Invalid or already used verification token.")
            exp = _parse_dt(row["expires_at_utc"])
            if exp is None or now >= exp:
                raise HTTPException(status_code=400, detail="Verification link has expired.")
            conn.execute("UPDATE email_tokens SET consumed_at_utc = ? WHERE token_id = ?", (utc_now_iso(), row["token_id"]))
            conn.execute("UPDATE users SET email_verified = 1, account_status = 'mfa_required', updated_at_utc = ? WHERE user_id = ?", (utc_now_iso(), row["user_id"]))
            user_email = str(conn.execute("SELECT email FROM users WHERE user_id = ?", (row["user_id"],)).fetchone()["email"])
        notify_user(db, user_id=row["user_id"], title="Email verified", body="Please enroll an authenticator app (TOTP) or passkey to protect your account.", severity="security")
        record_audit_event(db, action="auth:email_verified", resource=f"user:{row['user_id']}", outcome="success", actor_user_id=row["user_id"], actor_email=user_email)
        return {"status": "EMAIL_VERIFIED", "required_step": "enroll_mfa"}

    @router.post("/login")
    def login(body: LoginBody, request: Request, response: Response) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        rl: SlidingRateLimiter = request.app.state.rate_limiter
        ip = request.client.host if request.client else "unknown"
        email = body.email.strip().lower()
        rl.check(f"login:{ip}", limit=25, window_sec=60)
        rl.check(f"login_acct:{email}", limit=12, window_sec=60)

        audit_payload: dict[str, Any] | None = None
        err_status: int | None = None
        err_detail = ""
        with db.connect() as conn:
            u = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
            if not u:
                audit_payload = {"action": "auth:login", "resource": "session", "outcome": "failure", "actor_email": email, "ip_address": ip, "details": {"reason": "unknown_user"}}
                err_status, err_detail = 401, "Invalid email or password."
            else:
                locked = _parse_dt(u["locked_until_utc"])
                if locked and datetime.now(timezone.utc) < locked:
                    err_status, err_detail = 423, "Account temporarily locked due to repeated failed attempts."
                elif not verify_password(body.password, u["password_hash"]):
                    attempts = int(u["failed_login_attempts"]) + 1
                    lock_until = None
                    if attempts >= 5:
                        mins = min(60, 2 ** (attempts - 4))
                        lock_until = _iso_after(minutes=mins)
                    conn.execute("UPDATE users SET failed_login_attempts = ?, locked_until_utc = ?, updated_at_utc = ? WHERE user_id = ?", (attempts, lock_until, utc_now_iso(), u["user_id"]))
                    audit_payload = {"action": "auth:login", "resource": f"user:{u['user_id']}", "outcome": "failure", "actor_user_id": u["user_id"], "actor_email": email, "ip_address": ip, "details": {"attempts": attempts, "locked": bool(lock_until)}}
                    err_status, err_detail = 401, "Invalid email or password."
                else:
                    conn.execute("UPDATE users SET failed_login_attempts = 0, locked_until_utc = NULL, updated_at_utc = ? WHERE user_id = ?", (utc_now_iso(), u["user_id"]))
                    mem = conn.execute("SELECT org_id FROM memberships WHERE user_id = ? AND status = 'active' ORDER BY created_at_utc ASC LIMIT 1", (u["user_id"],)).fetchone()
                    default_org = mem["org_id"] if mem else None
                    if default_org is None:
                        m_any = conn.execute("SELECT org_id FROM memberships WHERE user_id = ? ORDER BY created_at_utc ASC LIMIT 1", (u["user_id"],)).fetchone()
                        default_org = m_any["org_id"] if m_any else None
        if audit_payload:
            record_audit_event(db, **audit_payload)
        if err_status:
            raise HTTPException(status_code=err_status, detail=err_detail)

        _, raw_tok, csrf = _create_session(
            db, settings, user_id=u["user_id"], active_org_id=default_org,
            ip=ip, ua=request.headers.get("user-agent", ""), mfa_verified=False,
        )
        _set_session_cookie(response, settings, raw_tok)
        req_step = "verify_email" if not u["email_verified"] else ("enroll_mfa" if not u["mfa_enrolled"] else "verify_mfa")
        record_audit_event(db, action="auth:login_password_ok", resource=f"user:{u['user_id']}", outcome="success", actor_user_id=u["user_id"], actor_email=email, org_id=default_org, ip_address=ip)
        return {"status": "PASSWORD_ACCEPTED", "required_step": req_step, "csrf_token": csrf, "governance": immutable_governance()}

    @router.post("/logout")
    def logout(request: Request, response: Response) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        ctx = load_session_optional(request)
        if ctx:
            with db.connect() as conn:
                conn.execute("UPDATE sessions SET revoked_at_utc = ? WHERE session_id = ?", (utc_now_iso(), ctx.session_id))
            record_audit_event(db, action="auth:logout", resource=f"session:{ctx.session_id}", outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email, org_id=ctx.active_org_id)
        response.delete_cookie(settings.session_cookie_name, path="/")
        return {"status": "SIGNED_OUT"}

    @router.post("/forgot-password")
    def forgot_password(body: ForgotBody, request: Request) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        mail: LocalMailSink = request.app.state.mail
        rl: SlidingRateLimiter = request.app.state.rate_limiter
        ip = request.client.host if request.client else "unknown"
        rl.check(f"forgot:{ip}", limit=10, window_sec=300)
        email = body.email.strip().lower()
        with db.connect() as conn:
            u = conn.execute("SELECT user_id FROM users WHERE email = ?", (email,)).fetchone()
            if u:
                raw = generate_token(32)
                conn.execute(
                    "INSERT INTO email_tokens (token_id, user_id, purpose, token_sha256, expires_at_utc, created_at_utc) VALUES (?, ?, 'password_reset', ?, ?, ?)",
                    (f"tok_{uuid.uuid4().hex[:14]}", u["user_id"], sha256_text(raw), _iso_after(hours=1), utc_now_iso()),
                )
                url = f"{settings.web_origin}/auth/reset-password?token={raw}"
                mail.send(recipient=email, subject="Reset your FlowOS Enterprise password", purpose="password_reset", body_text=f"Use this single-use reset link (valid 1h): {url}", action_url=url)
                record_audit_event(db, action="auth:password_reset_requested", resource=f"user:{u['user_id']}", outcome="success", actor_user_id=u["user_id"], actor_email=email, ip_address=ip)
        return {"status": "IF_ACCOUNT_EXISTS_LINK_SENT", "delivery_mode": "LOCAL_TESTING_MAIL_SINK"}

    @router.post("/reset-password")
    def reset_password(body: ResetBody, request: Request) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        validate_password_policy(body.new_password)
        th = sha256_text(body.token.strip())
        with db.connect() as conn:
            row = conn.execute("SELECT * FROM email_tokens WHERE token_sha256 = ? AND purpose = 'password_reset' AND consumed_at_utc IS NULL", (th,)).fetchone()
            if not row:
                raise HTTPException(status_code=400, detail="Invalid or already used reset token.")
            exp = _parse_dt(row["expires_at_utc"])
            if exp is None or datetime.now(timezone.utc) >= exp:
                raise HTTPException(status_code=400, detail="Password reset link has expired.")
            conn.execute("UPDATE email_tokens SET consumed_at_utc = ? WHERE token_id = ?", (utc_now_iso(), row["token_id"]))
            conn.execute("UPDATE users SET password_hash = ?, failed_login_attempts = 0, locked_until_utc = NULL, updated_at_utc = ? WHERE user_id = ?", (hash_password(body.new_password), utc_now_iso(), row["user_id"]))
            # Revoke all existing sessions on password reset
            conn.execute("UPDATE sessions SET revoked_at_utc = ? WHERE user_id = ? AND revoked_at_utc IS NULL", (utc_now_iso(), row["user_id"]))
        notify_user(db, user_id=row["user_id"], title="Password changed", body="All previous sessions were revoked for security.", severity="security")
        record_audit_event(db, action="auth:password_reset_completed", resource=f"user:{row['user_id']}", outcome="success", actor_user_id=row["user_id"])
        return {"status": "PASSWORD_RESET_OK"}

    @router.post("/mfa/totp/enroll")
    def totp_enroll(request: Request, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        fernet = load_or_create_fernet(settings.totp_encryption_key_file)
        if not ctx.email_verified:
            raise HTTPException(status_code=403, detail="Verify your email before enrolling MFA.")
        if ctx.mfa_enrolled and not ctx.mfa_verified:
            raise HTTPException(status_code=403, detail="Re-verify existing MFA before replacing authenticator.")
        secret = pyotp.random_base32()
        enc = fernet.encrypt(secret.encode("utf-8")).decode("ascii")
        with db.connect() as conn:
            conn.execute("UPDATE users SET totp_secret_encrypted = ?, updated_at_utc = ? WHERE user_id = ?", (enc, utc_now_iso(), ctx.user_id))
        uri = pyotp.TOTP(secret).provisioning_uri(name=ctx.email, issuer_name=settings.totp_issuer)
        return {"otpauth_uri": uri, "qr_svg_data_uri": _qr_svg_data_uri(uri), "manual_key": secret, "issuer": settings.totp_issuer}

    @router.post("/mfa/totp/confirm")
    def totp_confirm(body: CodeBody, request: Request, response: Response, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        fernet = load_or_create_fernet(settings.totp_encryption_key_file)
        with db.connect() as conn:
            u = conn.execute("SELECT totp_secret_encrypted FROM users WHERE user_id = ?", (ctx.user_id,)).fetchone()
            if not u or not u["totp_secret_encrypted"]:
                raise HTTPException(status_code=400, detail="Start MFA enrollment first.")
            secret = fernet.decrypt(u["totp_secret_encrypted"].encode("ascii")).decode("utf-8")
            totp = pyotp.TOTP(secret)
            code = body.code.strip()
            step = _match_totp_step(totp, code, valid_window=1)
            if step is None:
                raise HTTPException(status_code=400, detail="Invalid 6-digit authenticator code.")
            now = utc_now_iso()
            conn.execute("UPDATE users SET mfa_enrolled = 1, totp_last_step = ?, account_status = 'active', updated_at_utc = ? WHERE user_id = ?", (step, now, ctx.user_id))
            conn.execute("DELETE FROM recovery_codes WHERE user_id = ?", (ctx.user_id,))
            codes = generate_recovery_codes(10)
            for c in codes:
                conn.execute("INSERT INTO recovery_codes (code_id, user_id, code_hash, created_at_utc) VALUES (?, ?, ?, ?)", (f"rc_{uuid.uuid4().hex[:14]}", ctx.user_id, hash_password(c), now))
            # Rotate session token on MFA privilege elevation
            conn.execute("UPDATE sessions SET revoked_at_utc = ? WHERE session_id = ?", (now, ctx.session_id))
        _, raw_tok, csrf = _create_session(db, settings, user_id=ctx.user_id, active_org_id=ctx.active_org_id, ip=request.client.host if request.client else "", ua=request.headers.get("user-agent", ""), mfa_verified=True, mfa_method="totp")
        _set_session_cookie(response, settings, raw_tok)
        notify_user(db, user_id=ctx.user_id, title="MFA enabled", body="Authenticator app MFA is active. Save your 10 single-use recovery codes securely.", severity="security", org_id=ctx.active_org_id)
        record_audit_event(db, action="mfa:totp_enrolled", resource=f"user:{ctx.user_id}", outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email, org_id=ctx.active_org_id)
        return {"status": "MFA_ENROLLED", "recovery_codes": codes, "csrf_token": csrf, "warning": "Store these recovery codes securely now; they will not be shown again."}

    @router.post("/mfa/totp/verify")
    def totp_verify(body: CodeBody, request: Request, response: Response, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        rl: SlidingRateLimiter = request.app.state.rate_limiter
        rl.check(f"mfa:{ctx.user_id}", limit=10, window_sec=60)
        fernet = load_or_create_fernet(settings.totp_encryption_key_file)
        mfa_fail = False
        with db.connect() as conn:
            u = conn.execute("SELECT totp_secret_encrypted, totp_last_step, failed_mfa_attempts, locked_until_utc FROM users WHERE user_id = ?", (ctx.user_id,)).fetchone()
            if not u or not u["totp_secret_encrypted"]:
                raise HTTPException(status_code=400, detail="TOTP MFA is not enrolled.")
            locked = _parse_dt(u["locked_until_utc"])
            if locked and datetime.now(timezone.utc) < locked:
                raise HTTPException(status_code=423, detail="Account locked after repeated MFA failures.")
            secret = fernet.decrypt(u["totp_secret_encrypted"].encode("ascii")).decode("utf-8")
            totp = pyotp.TOTP(secret)
            code = body.code.strip()
            step = _match_totp_step(totp, code, valid_window=1)
            if step is None:
                attempts = int(u["failed_mfa_attempts"]) + 1
                lock_until = _iso_after(minutes=min(60, 2 ** (attempts - 4))) if attempts >= 5 else None
                conn.execute("UPDATE users SET failed_mfa_attempts = ?, locked_until_utc = ? WHERE user_id = ?", (attempts, lock_until, ctx.user_id))
                mfa_fail = True
            else:
                if u["totp_last_step"] is not None and int(u["totp_last_step"]) >= step:
                    raise HTTPException(status_code=409, detail="This TOTP code was already used; wait for the next 30-second code.")
                now = utc_now_iso()
                conn.execute("UPDATE users SET totp_last_step = ?, failed_mfa_attempts = 0, locked_until_utc = NULL WHERE user_id = ?", (step, ctx.user_id))
                conn.execute("UPDATE sessions SET revoked_at_utc = ? WHERE session_id = ?", (now, ctx.session_id))
        if mfa_fail:
            record_audit_event(db, action="mfa:totp_verify", resource=f"user:{ctx.user_id}", outcome="failure", actor_user_id=ctx.user_id, actor_email=ctx.email, org_id=ctx.active_org_id)
            raise HTTPException(status_code=401, detail="Invalid authenticator code.")
        _, raw_tok, csrf = _create_session(db, settings, user_id=ctx.user_id, active_org_id=ctx.active_org_id, ip=request.client.host if request.client else "", ua=request.headers.get("user-agent", ""), mfa_verified=True, mfa_method="totp")
        _set_session_cookie(response, settings, raw_tok)
        record_audit_event(db, action="mfa:totp_verified", resource=f"user:{ctx.user_id}", outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email, org_id=ctx.active_org_id)
        return {"status": "MFA_VERIFIED", "csrf_token": csrf}

    @router.post("/mfa/recovery/verify")
    def recovery_verify(body: CodeBody, request: Request, response: Response, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        rl: SlidingRateLimiter = request.app.state.rate_limiter
        rl.check(f"mfa_rc:{ctx.user_id}", limit=6, window_sec=300)
        candidate = body.code.strip().upper()
        matched_id = None
        with db.connect() as conn:
            rows = conn.execute("SELECT code_id, code_hash FROM recovery_codes WHERE user_id = ? AND used_at_utc IS NULL", (ctx.user_id,)).fetchall()
            for r in rows:
                if verify_password(candidate, r["code_hash"]):
                    matched_id = r["code_id"]
                    break
            if not matched_id:
                pass
            else:
                now = utc_now_iso()
                conn.execute("UPDATE recovery_codes SET used_at_utc = ? WHERE code_id = ?", (now, matched_id))
                conn.execute("UPDATE sessions SET revoked_at_utc = ? WHERE session_id = ?", (now, ctx.session_id))
        if not matched_id:
            record_audit_event(db, action="mfa:recovery_verify", resource=f"user:{ctx.user_id}", outcome="failure", actor_user_id=ctx.user_id, actor_email=ctx.email)
            raise HTTPException(status_code=401, detail="Invalid or already consumed recovery code.")
        _, raw_tok, csrf = _create_session(db, settings, user_id=ctx.user_id, active_org_id=ctx.active_org_id, ip=request.client.host if request.client else "", ua=request.headers.get("user-agent", ""), mfa_verified=True, mfa_method="recovery_code")
        _set_session_cookie(response, settings, raw_tok)
        notify_user(db, user_id=ctx.user_id, title="Recovery code used", body="A single-use MFA recovery code was consumed to sign in.", severity="security")
        record_audit_event(db, action="mfa:recovery_verified", resource=f"user:{ctx.user_id}", outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email)
        return {"status": "MFA_VERIFIED_RECOVERY", "csrf_token": csrf}

    @router.post("/mfa/recovery/regenerate")
    def recovery_regen(request: Request, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        if not ctx.mfa_verified:
            raise HTTPException(status_code=403, detail="Complete MFA verification before regenerating recovery codes.")
        db: EnterpriseDB = request.app.state.db
        codes = generate_recovery_codes(10)
        now = utc_now_iso()
        with db.connect() as conn:
            conn.execute("DELETE FROM recovery_codes WHERE user_id = ?", (ctx.user_id,))
            for c in codes:
                conn.execute("INSERT INTO recovery_codes (code_id, user_id, code_hash, created_at_utc) VALUES (?, ?, ?, ?)", (f"rc_{uuid.uuid4().hex[:14]}", ctx.user_id, hash_password(c), now))
        record_audit_event(db, action="mfa:recovery_regenerated", resource=f"user:{ctx.user_id}", outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email)
        return {"recovery_codes": codes}

    @router.post("/webauthn/register/options")
    def webauthn_reg_options(request: Request, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        if not ctx.mfa_verified:
            raise HTTPException(status_code=403, detail="Verify primary MFA before registering a passkey.")
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        opts = generate_registration_options(
            rp_id=settings.webauthn_rp_id,
            rp_name=settings.webauthn_rp_name,
            user_id=ctx.user_id.encode("utf-8"),
            user_name=ctx.email,
            user_display_name=ctx.full_name,
        )
        ch_b64 = base64.urlsafe_b64encode(opts.challenge).decode("ascii").rstrip("=")
        with db.connect() as conn:
            conn.execute(
                "INSERT INTO webauthn_challenges (challenge_id, user_id, purpose, challenge_b64, expires_at_utc, created_at_utc) VALUES (?, ?, 'register', ?, ?, ?)",
                (f"wac_{uuid.uuid4().hex[:14]}", ctx.user_id, ch_b64, _iso_after(minutes=5), utc_now_iso()),
            )
        return json.loads(options_to_json(opts))

    @router.post("/webauthn/register/verify")
    def webauthn_reg_verify(body: WebAuthnVerifyBody, request: Request, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            ch = conn.execute("SELECT * FROM webauthn_challenges WHERE user_id = ? AND purpose = 'register' AND consumed_at_utc IS NULL ORDER BY created_at_utc DESC LIMIT 1", (ctx.user_id,)).fetchone()
            if not ch:
                raise HTTPException(status_code=400, detail="No active WebAuthn registration challenge.")
            raw_ch = base64.urlsafe_b64decode(ch["challenge_b64"] + "==")
            try:
                ver = verify_registration_response(
                    credential=body.credential,
                    expected_challenge=raw_ch,
                    expected_origin=settings.web_origin,
                    expected_rp_id=settings.webauthn_rp_id,
                )
            except Exception as exc:
                raise HTTPException(status_code=400, detail=f"Passkey registration verification failed: {type(exc).__name__}") from exc
            cred_id_b64 = base64.urlsafe_b64encode(ver.credential_id).decode("ascii").rstrip("=")
            pub_b64 = base64.urlsafe_b64encode(ver.credential_public_key).decode("ascii").rstrip("=")
            conn.execute("UPDATE webauthn_challenges SET consumed_at_utc = ? WHERE challenge_id = ?", (utc_now_iso(), ch["challenge_id"]))
            conn.execute(
                "INSERT INTO webauthn_credentials (credential_id, user_id, label, public_key_b64, sign_count, created_at_utc) VALUES (?, ?, ?, ?, ?, ?)",
                (cred_id_b64, ctx.user_id, body.label.strip() or "Passkey", pub_b64, int(ver.sign_count), utc_now_iso()),
            )
        record_audit_event(db, action="mfa:passkey_registered", resource=f"user:{ctx.user_id}", outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email)
        return {"status": "PASSKEY_REGISTERED", "credential_id": cred_id_b64}

    @router.post("/webauthn/login/options")
    def webauthn_login_options(request: Request, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            creds = conn.execute("SELECT credential_id FROM webauthn_credentials WHERE user_id = ?", (ctx.user_id,)).fetchall()
        if not creds:
            raise HTTPException(status_code=404, detail="No passkeys registered for this account.")
        allow = [PublicKeyCredentialDescriptor(id=base64.urlsafe_b64decode(c["credential_id"] + "==")) for c in creds]
        opts = generate_authentication_options(rp_id=settings.webauthn_rp_id, allow_credentials=allow, user_verification=UserVerificationRequirement.PREFERRED)
        ch_b64 = base64.urlsafe_b64encode(opts.challenge).decode("ascii").rstrip("=")
        with db.connect() as conn:
            conn.execute(
                "INSERT INTO webauthn_challenges (challenge_id, user_id, purpose, challenge_b64, expires_at_utc, created_at_utc) VALUES (?, ?, 'authenticate', ?, ?, ?)",
                (f"wac_{uuid.uuid4().hex[:14]}", ctx.user_id, ch_b64, _iso_after(minutes=5), utc_now_iso()),
            )
        return json.loads(options_to_json(opts))

    @router.post("/webauthn/login/verify")
    def webauthn_login_verify(body: WebAuthnVerifyBody, request: Request, response: Response, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        db: EnterpriseDB = request.app.state.db
        raw_id = str(body.credential.get("id") or "")
        with db.connect() as conn:
            ch = conn.execute("SELECT * FROM webauthn_challenges WHERE user_id = ? AND purpose = 'authenticate' AND consumed_at_utc IS NULL ORDER BY created_at_utc DESC LIMIT 1", (ctx.user_id,)).fetchone()
            cred = conn.execute("SELECT * FROM webauthn_credentials WHERE user_id = ? AND credential_id = ?", (ctx.user_id, raw_id)).fetchone()
            if not ch or not cred:
                raise HTTPException(status_code=400, detail="Invalid passkey assertion or challenge.")
            try:
                ver = verify_authentication_response(
                    credential=body.credential,
                    expected_challenge=base64.urlsafe_b64decode(ch["challenge_b64"] + "=="),
                    expected_origin=settings.web_origin,
                    expected_rp_id=settings.webauthn_rp_id,
                    credential_public_key=base64.urlsafe_b64decode(cred["public_key_b64"] + "=="),
                    credential_current_sign_count=int(cred["sign_count"]),
                )
            except Exception as exc:
                raise HTTPException(status_code=401, detail=f"Passkey verification failed: {type(exc).__name__}") from exc
            now = utc_now_iso()
            conn.execute("UPDATE webauthn_challenges SET consumed_at_utc = ? WHERE challenge_id = ?", (now, ch["challenge_id"]))
            conn.execute("UPDATE webauthn_credentials SET sign_count = ?, last_used_at_utc = ? WHERE credential_id = ?", (int(ver.new_sign_count), now, raw_id))
            conn.execute("UPDATE sessions SET revoked_at_utc = ? WHERE session_id = ?", (now, ctx.session_id))
        _, raw_tok, csrf = _create_session(db, settings, user_id=ctx.user_id, active_org_id=ctx.active_org_id, ip=request.client.host if request.client else "", ua=request.headers.get("user-agent", ""), mfa_verified=True, mfa_method="webauthn")
        _set_session_cookie(response, settings, raw_tok)
        return {"status": "MFA_VERIFIED_PASSKEY", "csrf_token": csrf}

    @router.get("/sessions")
    def list_sessions(request: Request, ctx: SessionContext = Depends(require_session)) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            rows = conn.execute(
                "SELECT session_id, active_org_id, mfa_verified, mfa_method, ip_address, user_agent, created_at_utc, last_seen_at_utc, expires_at_utc, revoked_at_utc "
                "FROM sessions WHERE user_id = ? ORDER BY created_at_utc DESC LIMIT 30",
                (ctx.user_id,),
            ).fetchall()
        return {"items": [{**dict(r), "current": r["session_id"] == ctx.session_id} for r in rows]}

    @router.delete("/sessions/{session_id}")
    def revoke_session(session_id: str, request: Request, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            cur = conn.execute("UPDATE sessions SET revoked_at_utc = ? WHERE session_id = ? AND user_id = ? AND revoked_at_utc IS NULL", (utc_now_iso(), session_id, ctx.user_id))
            if cur.rowcount == 0:
                raise HTTPException(status_code=404, detail="Active session not found.")
        record_audit_event(db, action="auth:session_revoked", resource=f"session:{session_id}", outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email)
        return {"status": "SESSION_REVOKED", "session_id": session_id}

    @router.patch("/profile")
    def update_profile(body: PreferencesBody, request: Request, ctx: SessionContext = Depends(require_csrf)) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            if body.full_name is not None:
                conn.execute("UPDATE users SET full_name = ?, updated_at_utc = ? WHERE user_id = ?", (body.full_name.strip(), utc_now_iso(), ctx.user_id))
            if body.job_title is not None:
                conn.execute("UPDATE users SET job_title = ?, updated_at_utc = ? WHERE user_id = ?", (body.job_title.strip(), utc_now_iso(), ctx.user_id))
            if body.theme_preference is not None:
                conn.execute("UPDATE users SET theme_preference = ?, updated_at_utc = ? WHERE user_id = ?", (body.theme_preference, utc_now_iso(), ctx.user_id))
        return {"status": "PROFILE_UPDATED"}

    @router.get("/security-summary")
    def security_summary(request: Request, ctx: SessionContext = Depends(require_session)) -> dict[str, Any]:
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            unused_rc = int(conn.execute("SELECT COUNT(*) FROM recovery_codes WHERE user_id = ? AND used_at_utc IS NULL", (ctx.user_id,)).fetchone()[0])
            passkeys = [dict(r) for r in conn.execute("SELECT credential_id, label, created_at_utc, last_used_at_utc FROM webauthn_credentials WHERE user_id = ?", (ctx.user_id,)).fetchall()]
        return {"mfa_enrolled": ctx.mfa_enrolled, "mfa_verified": ctx.mfa_verified, "email_verified": ctx.email_verified, "unused_recovery_codes": unused_rc, "passkeys": passkeys}

    @router.get("/dev-mailbox")
    def dev_mailbox(request: Request, email: str | None = None) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        if not settings.local_dev_mailbox:
            raise HTTPException(status_code=404, detail="Local dev mailbox is disabled.")
        mail: LocalMailSink = request.app.state.mail
        return {"delivery_mode": "LOCAL_TESTING_MAIL_SINK", "warning": "Local testing sink ONLY; never enabled in production.", "items": mail.list_recent(recipient=email)}

    return router
