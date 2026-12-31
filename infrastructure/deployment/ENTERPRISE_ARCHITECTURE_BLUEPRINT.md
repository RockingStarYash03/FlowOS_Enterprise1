# Future Enterprise Deployment Blueprint (Templates Only — NOT Deployed)

This blueprint documents what is required before any future authorized enterprise deployment outside loopback-only local research mode:

1. **TLS & Reverse Proxy:** Terminate TLS 1.3 at an enterprise WAF/Ingress with HSTS, strict CSP nonces, and private VPC routing to `enterprise-web` (`3100`) and `enterprise-api` (`8144`).
2. **Centralized Identity Provider:** Switch `AUTH_MODE=keycloak_oidc` (or Entra ID / Okta OIDC) with mandatory WebAuthn/TOTP MFA (`amr`/`acr` enforcement), SCIM group sync, and SAML/OIDC enterprise SSO.
3. **Secrets Management:** Replace local `.totp_fernet.key` and `.env` files with HashiCorp Vault / cloud KMS envelope encryption and automated credential rotation.
4. **Database High Availability:** Migrate enterprise SQLite store (`database/migrations/001_initial.sql`) to dedicated managed PostgreSQL with separate least-privilege credentials, automated encrypted PITR backups, and row-level tenant isolation policies.
5. **Real Transactional Email:** Replace `LOCAL_TESTING_MAIL_SINK` (`LOCAL_DEV_MAILBOX=false`) with DKIM/SPF-verified SES/Postmark/SMTP relay.
6. **Observability:** Ship structured JSON audit logs and OpenTelemetry traces to immutable SIEM storage with alert routing.
7. **Governance & PIT Prerequisite:** Keep `SHADOW_ONLY`, `trading_execution_enabled=false`, and `pit_certified=false` until ACQ-01..04 external data and 120 mature untouched prospective sessions clear independent formal sign-off.
