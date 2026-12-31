# Enterprise Deployment Prerequisites

Before **any** future authorization to expose FlowOS Enterprise outside local loopback research mode:

1. **Reverse Proxy & TLS 1.3** with HSTS, strict CSP nonces, WAF, and private VPC networking.
2. **Managed Identity Provider** (`AUTH_MODE=keycloak_oidc` or Entra/Okta OIDC) with mandatory MFA (`amr`/`acr`) and SCIM provisioning.
3. **Secrets Management** via Vault / KMS (replace local `.totp_fernet.key` and `.env`).
4. **Dedicated Managed PostgreSQL** for enterprise accounts/orgs/audit (migrated from SQLite `001_initial.sql`) with automated encrypted backups and PITR.
5. **Verified Transactional Email** (disable `LOCAL_DEV_MAILBOX=true`).
6. **Centralized SIEM Logging & OpenTelemetry Alerting**.
7. **Scientific & Governance Gates:** Acquire external PIT histories (`ACQ-01..04`) and collect `120` mature untouched prospective sessions (earliest est. `2027-07-22`) with formal statistical sign-off before altering `SHADOW_ONLY` or `production_eligible=false`.
