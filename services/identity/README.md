# Optional Local Keycloak OIDC + Mailpit Identity Profile

By default, **FlowOS Enterprise** runs with `AUTH_MODE=local_identity` (zero JVM overhead) using audited cryptographic libraries (`argon2-cffi`, `pyotp`, `cryptography` Fernet, `webauthn`, opaque HttpOnly session cookies, CSRF double-submit, and a clearly labeled `LOCAL_TESTING_MAIL_SINK`).

When testing enterprise SSO / centralized OIDC federation locally:

```powershell
$env:KEYCLOAK_ADMIN_PASSWORD = "<strong-local-password>"
docker compose -f services/identity/docker-compose.keycloak.yml up -d
```

- Keycloak Admin Console: `http://127.0.0.1:8180`
- Mailpit Testing UI: `http://127.0.0.1:8025`
- Adapter Implementation: `apps/enterprise-api/app/oidc_adapter.py` (enforces `email_verified=true` plus `amr`/`acr` MFA evidence).

Do not expose Keycloak `start-dev` or Mailpit to any public network interface.
