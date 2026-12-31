# Database Architecture — Isolated Application Store

`FlowOS_Enterprise` uses a completely isolated SQLite WAL database (`data/enterprise.sqlite3`, auto-migrated from `database/migrations/001_initial.sql`). It **never** writes to the existing FlowOS V3/V4 PostgreSQL research warehouse.

## Schema Inventory (16 Tables)

1. `schema_migrations` — versioned migration ledger
2. `users` — accounts, Argon2id password hashes, encrypted TOTP secrets, `totp_last_step`, lockouts, theme preferences
3. `email_tokens` — SHA-256 digests of single-use verification & reset tokens
4. `recovery_codes` — Argon2id-hashed single-use MFA backup codes
5. `webauthn_credentials` & `webauthn_challenges` — passkey registrations and replay-safe challenges
6. `sessions` — SHA-256 opaque cookie digests, CSRF tokens, `mfa_verified`, `active_org_id`, idle/absolute expiration, revocation
7. `organizations`, `memberships`, `invitations` — multi-tenant workspace isolation & RBAC assignments
8. `watchlists`, `saved_views` — tenant- and user-scoped research collaboration data
9. `notifications`, `audit_events` — security alerts and immutable audit trail (redacted JSON details)
10. `demo_requests`, `email_outbox` — local stakeholder demo submissions and `LOCAL_TESTING_MAIL_SINK` messages

## Integrity & Concurrency Controls

- `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`, `PRAGMA busy_timeout = 10000`, thread-safe `RLock` around connections.
- All audit writes (`record_audit_event`) execute **outside** open write transactions to eliminate nested SQLite self-deadlocks (verified by `test_progressive_lockout_and_redaction`).
- For future multi-instance deployment, `database/migrations/001_initial.sql` maps cleanly to dedicated managed PostgreSQL with row-level tenant policies.
