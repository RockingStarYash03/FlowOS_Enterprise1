# System Architecture — FlowOS Enterprise

```mermaid
flowchart LR
  Browser["Browser (Light Spectrum UI)"] -->|"Same-origin HTTP / Cookies"| BFF["Next.js 16 First-Party BFF\n127.0.0.1:3100"]
  BFF -->|"Loopback proxy + Cookie/CSRF"| EntAPI["Enterprise FastAPI\n127.0.0.1:8144"]
  EntAPI --> EntDB[("Isolated SQLite WAL\nenterprise.sqlite3")]
  EntAPI --> Mail["LOCAL_TESTING_MAIL_SINK\n(or Keycloak/Mailpit profile)"]
  EntAPI -->|"Read/Ops/Infer scoped tokens\n(server-side only)"| V4["Existing FlowOS V4 API\n127.0.0.1:8044 (Read-Only)"]
  V4 --> PG[("Existing PG Warehouse\n(Strictly Read-Only)")]
```

## Isolation Guarantees

1. **Zero V3 Touchpoints:** `src/flowos_ml/`, `src/flowos_serving/`, port `8000`, V3 model weights, and PostgreSQL records are never mutated.
2. **Zero Phase 30 Repo Changes:** `Company_Project_V2/flowos_v4` and `FlowOS_Platform` remain clean and unmodified.
3. **Token Secrecy:** Backend V4 service tokens live exclusively in server environment variables on `enterprise-api` and never enter client JS bundles or browser storage.
4. **Non-Conflicting Ports:** Enterprise Web (`3100`), Enterprise API (`8144`), optional Keycloak (`8180`), optional Mailpit (`8025` / `1025`), leaving V3 (`8000`) and V4 (`8044` / `3000`) untouched.

## Monorepo Layout

- `apps/website/` — Next.js 16 App Router (25 corporate routes, 13+ auth routes, 10 workspaces, BFF proxy)
- `apps/enterprise-api/` — FastAPI identity, MFA, WebAuthn, RBAC, orgs, watchlists, reports, and V4 proxy
- `packages/` — `design-system`, `shared-types`, `permissions`, `validation`, `api-client`, `auth`, `charts`, `ui`
- `services/identity/` — Optional Keycloak + Mailpit compose stack & realm JSON
- `infrastructure/` — Dockerfiles, compose stack, and future enterprise deployment blueprint
- `database/migrations/` — Versioned SQL schema (`001_initial.sql`)
- `scripts/` — `init_db.py`, `seed_demo.py`, `start_enterprise.ps1`, `stop_enterprise.ps1`, `health_check.ps1`
