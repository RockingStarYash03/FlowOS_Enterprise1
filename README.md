# FlowOS Enterprise

A unified, light-first (**FlowOS Spectrum Aurora**) enterprise platform for quantitative machine learning research, data intelligence, mandatory MFA identity management, multi-organization RBAC, and fail-closed model governance.

> **Governance Boundary:** Local loopback research and demonstration environment only (`SHADOW_ONLY`, `production_eligible=false`, `live_weight=0.0`, `pit_certified=false`, `trading_execution_enabled=false`, `outcomes_exposed=false`). Existing FlowOS V3 production systems and Phase 30 repositories remain completely untouched.

## What's Inside

- **Multi-page Corporate Website** — Product, research books (Growth, Value, Russell 2000), governance, methodology, security center, API docs, live `/status`, and SQLite-backed `/request-demo` with multi-column mega menus.
- **Defense-in-Depth Auth & Mandatory MFA** — Account signup → Email verification (`LOCAL_TESTING_MAIL_SINK` or optional Keycloak/Mailpit) → TOTP MFA (QR SVG, Fernet encryption, replay window protection, 10 Argon2id recovery codes) + WebAuthn passkeys → Organization approval → Workspace access.
- **8-Role Multi-Tenant RBAC** — `platform_admin`, `org_admin`, `ml_engineer`, `quant_researcher`, `data_engineer`, `risk_analyst`, `compliance_officer`, `enterprise_viewer` enforced server-side. Even `platform_admin` receives `403 GOVERNANCE_LOCKED` on forbidden promotion, trading, or sealed-outcome actions.
- **11 Enterprise Dashboard Workspaces** — Executive Overview, Quantitative Intelligence (with persistent watchlists), Machine Learning Studio (TanStack Table + bounded inference), Experiment Intelligence, Data Intelligence (`ACQ-01..04`), Risk & Governance, MLOps Command Center, Independent Validation Center (`0/120` mature), Research Reports Center, Membership & Access, and Enterprise Administration.
- **Same-Origin First-Party BFF Proxy** — Keeps session cookies strictly first-party (`127.0.0.1:3100`) and prevents backend V4 tokens from ever reaching client JavaScript.

## Spectrum Premium UI upgrade

The premium light-first experience adds a dedicated membership/pricing page with monthly/yearly plan inquiries, refreshed corporate and product pages, a permission-aware executive overview, a real Data Intelligence route, schema-driven model inference, and improved organization/session cache isolation. Membership tiers are proposals only; no paid checkout, automatic entitlement or public rollout is enabled. All Phase 30 research/governance boundaries remain unchanged.

## Spectrum Aurora enterprise architecture upgrade

Bright product-led experience with original glass architecture artwork, a live interactive product explorer, dedicated role-based solution pages, a public architecture view, a pricing comparison matrix, grouped workspace navigation, and a protected membership inquiry workspace. The inquiry workflow is stored in SQLite, with one submitted inquiry per organization, authorized review/withdrawal and atomic audit events. Billing is deliberately disabled. Public visitors request demos; authorized org managers submit and track membership inquiries. A reviewed inquiry does **not** change access, permissions, model governance or payment state.

Read the [end-to-end system design](docs/architecture/FLOWOS_ENTERPRISE_SYSTEM_DESIGN.md) for current service boundaries, tenant invariants, API contracts, threat model, future deployment and billing design, SLO targets, and release gates. See the [Aurora validation report](docs/architecture/AURORA_VALIDATION_REPORT.md) for verification and limitations.

## Architecture

```text
FlowOS_Enterprise/
├── apps/
│   ├── website/          # Next.js 16.5.3 App Router (57 static pages generated in Aurora build) + BFF proxy
│   └── enterprise-api/   # FastAPI identity, MFA, RBAC, audit & V4 read-only proxy
├── packages/             # @flowos/{design-system,ui,charts,api-client,auth,permissions,validation,shared-types}
├── services/identity/    # Optional Keycloak OIDC + Mailpit local compose stack
├── infrastructure/       # Dockerfiles, compose template & future prod blueprint
├── database/migrations/  # Isolated SQLite schema (versioned additive migrations 001 and 002)
├── scripts/              # init_db.py, seed_demo.py, start/stop/health_check.ps1
├── tests/                # unit (TS), integration & security (pytest), e2e (Playwright)
└── docs/                 # 17 engineering/security/acceptance reports + screenshots
```

## Product discovery

The Aurora website now includes a direct Home route, responsive product navigation, two original one-minute HD product films at `/films`, guided research workflow and enterprise evaluation FAQs. The films are hosted locally with playback controls, transcripts and downloads. See [Aurora product discovery](docs/architecture/AURORA_PRODUCT_DISCOVERY.md).

## Quick Start (Windows Localhost)

```powershell
# 1. Install dependencies (isolated from V3/V4)
npm install
python -m venv apps\enterprise-api\.venv
apps\enterprise-api\.venv\Scripts\python.exe -m pip install -r apps\enterprise-api\requirements.txt

# 2. Launch API (127.0.0.1:8144) & Web (127.0.0.1:3100)
.\scripts\start_enterprise.ps1 -BuildWeb

# 3. Verify readiness
.\scripts\health_check.ps1
```

Stop cleanly with `.\scripts\stop_enterprise.ps1`. See [`docs/LOCAL_INSTALLATION_GUIDE.md`](docs/LOCAL_INSTALLATION_GUIDE.md) and [`docs/STAKEHOLDER_DEMO_GUIDE.md`](docs/STAKEHOLDER_DEMO_GUIDE.md) for optional admin seeding and walkthrough instructions.

## Baseline Phase 31 checks (historical evidence)

- `npm run test:unit`: **6 / 6 passed**
- `npm run typecheck`: **0 errors**
- `npm run build`: **51 / 51 routes compiled (`5.3s`)**
- `pytest tests/integration tests/security -v`: **4 / 4 passed**
- `tests/e2e/verify_enterprise_e2e.py`: **6 / 6 flows passed, 0 overflow issues** across `390px`, `768px`, `1280px`, `1440px`
- `npm audit --audit-level=high`: **0 vulnerabilities**
- `bandit`: **0 HIGH, 0 MEDIUM, 1 LOW** (`1,926 LOC`)
- Secret scan: **0 hits**

See [`docs/PHASE31_ACCEPTANCE_REPORT.md`](docs/PHASE31_ACCEPTANCE_REPORT.md) for complete evidence and open scientific/operational limitations.
