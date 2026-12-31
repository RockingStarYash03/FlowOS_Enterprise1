"""Keycloak / OIDC Integration Adapter (JWKS signature + acr/amr MFA claim validation)."""
from __future__ import annotations

from typing import Any

import httpx
from authlib.jose import JsonWebKey, jwt


class OIDCVerificationError(ValueError):
    """Raised when an external OIDC token fails issuer, audience, signature, or MFA claim checks."""


class KeycloakOIDCAdapter:
    """Validates OIDC ID/Access tokens issued by Keycloak when AUTH_MODE=keycloak_oidc."""

    def __init__(self, issuer_url: str, client_id: str, timeout_sec: float = 5.0) -> None:
        self.issuer_url = issuer_url.rstrip("/")
        self.client_id = client_id
        self.timeout_sec = timeout_sec
        self._jwks_cache: dict[str, Any] | None = None

    def discover_and_fetch_jwks(self) -> dict[str, Any]:
        with httpx.Client(trust_env=False, timeout=self.timeout_sec) as hc:
            disc = hc.get(f"{self.issuer_url}/.well-known/openid-configuration")
            disc.raise_for_status()
            jwks_uri = str(disc.json()["jwks_uri"])
            jwks = hc.get(jwks_uri)
            jwks.raise_for_status()
            self._jwks_cache = jwks.json()
            return self._jwks_cache

    def verify_token_require_mfa(self, raw_jwt: str) -> dict[str, Any]:
        jwks_data = self._jwks_cache or self.discover_and_fetch_jwks()
        key_set = JsonWebKey.import_key_set(jwks_data)
        try:
            claims = jwt.decode(raw_jwt, key_set)
            claims.validate()
        except Exception as exc:
            raise OIDCVerificationError(f"OIDC JWT validation failed: {type(exc).__name__}") from exc

        if str(claims.get("iss", "")).rstrip("/") != self.issuer_url:
            raise OIDCVerificationError("OIDC issuer mismatch")
        aud = claims.get("aud")
        aud_ok = (aud == self.client_id) or (isinstance(aud, list) and self.client_id in aud)
        if not aud_ok and claims.get("azp") != self.client_id:
            raise OIDCVerificationError("OIDC audience mismatch")
        if not claims.get("email_verified"):
            raise OIDCVerificationError("OIDC email_verified claim must be true")
        amr = set(claims.get("amr") or [])
        acr = str(claims.get("acr") or "").lower()
        if not ({"otp", "totp", "webauthn", "hwk", "mfa"} & amr or "mfa" in acr or acr in {"2", "3", "aal2", "aal3"}):
            raise OIDCVerificationError("OIDC MFA claim (amr/acr) missing — access denied fail-closed")
        return dict(claims)
