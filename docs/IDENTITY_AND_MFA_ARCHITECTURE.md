# Identity, Verification & Mandatory MFA Architecture (ADR-001)

## Mandatory Onboarding Pipeline

`Account Creation → Email Verification → MFA Enrollment → MFA Verification → Organization Approval → Dashboard`

Every protected API dependency (`require_authorized_workspace` and `require_permission`) re-validates all gates server-side from the database on every request. Client flags and hidden UI links are never trusted.

## ADR-001: `local_identity` Default vs Optional `keycloak_oidc`

- **Default (`AUTH_MODE=local_identity`):** Uses audited libraries only (`argon2-cffi`, `pyotp`, `cryptography` Fernet, `webauthn`, CSPRNG SHA-256 opaque cookies, double-submit CSRF tokens, progressive login/MFA lockout, session rotation on MFA elevation, and automatic revocation of all sessions on password reset). Eliminates 1 GB JVM cold-start overhead on local Windows workstations while preserving real cryptographic security.
- **Enterprise Federation (`AUTH_MODE=keycloak_oidc`):** Full adapter in `apps/enterprise-api/app/oidc_adapter.py` enforcing JWKS validation, `email_verified=true`, and `amr`/`acr` MFA claims, paired with `services/identity/docker-compose.keycloak.yml` and `keycloak-realm-flowos.json` + Mailpit.

## Transparent Local Email Handling

Until an authorized SMTP/API mail provider is configured, verification, password-reset, and invitation links write to a clearly labeled `LOCAL_TESTING_MAIL_SINK` (`/auth/dev-mailbox`, disabled automatically when `LOCAL_DEV_MAILBOX=false`).
