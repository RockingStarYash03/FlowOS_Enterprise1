/**
 * Authentic FlowOS Enterprise Corporate Website Catalog (25 distinct pages).
 * Zero fictional testimonials, zero fabricated accuracy/profit claims, zero fake certifications.
 * Every numeric or operational reference matches verified Phase 1–30 records.
 */

export type SiteNavLink = {
  href: string;
  title: string;
  description: string;
  tag?: string;
};

export const MEGA_MENUS: { id: "product" | "research" | "enterprise"; label: string; columns: { heading: string; links: SiteNavLink[] }[] }[] = [
  {
    id: "product",
    label: "Platform",
    columns: [
      {
        heading: "Core Capabilities",
        links: [
          { href: "/platform", title: "Platform Overview", description: "Unified research, governance, and serving architecture." },
          { href: "/architecture", title: "System Architecture", description: "Service boundaries, identity and deployment roadmap." },
          { href: "/ml-intelligence", title: "ML Intelligence", description: "Model registry, cards, calibration, and research inference." },
          { href: "/data-intelligence", title: "Data Intelligence", description: "Dataset lineage, freshness monitors, and PIT blocker tracking." },
          { href: "/mlops-monitoring", title: "MLOps & Monitoring", description: "Drift alerts, recovery controls, incidents, and telemetry." },
        ],
      },
      {
        heading: "Trust & Operations",
        links: [
          { href: "/model-governance", title: "Model Governance", description: "Immutable SHADOW_ONLY locks and human review gates.", tag: "Enforced" },
          { href: "/security", title: "Security & Trust Center", description: "Argon2id, mandatory MFA, RBAC, and loopback isolation." },
          { href: "/developers/api", title: "Developer API Docs", description: "Typed BFF contracts, scopes, and error semantics." },
          { href: "/status", title: "System Status", description: "Live loopback availability probe for enterprise services." },
        ],
      },
    ],
  },
  {
    id: "research",
    label: "Research",
    columns: [
      {
        heading: "Equity Books",
        links: [
          { href: "/quantitative-research", title: "Quantitative Research", description: "Retrospective evaluation vs independent validation." },
          { href: "/research/growth", title: "Growth Research", description: "Large-cap growth universe study and baseline comparisons." },
          { href: "/research/value", title: "Value Research", description: "Value book evaluation, missingness, and feature stability." },
          { href: "/research/russell-2000", title: "Russell 2000 Research", description: "Frozen shadow capture tracking and liquidity drift analysis." },
        ],
      },
      {
        heading: "Evidence & Guides",
        links: [
          { href: "/methodology", title: "Research Methodology", description: "Purged walk-forward CV, embargoing, and multiplicity control." },
          { href: "/insights", title: "Research Insights", description: "Documented Phase 25–30 findings including negative results." },
          { href: "/resources", title: "Resource Center", description: "Runbooks, architecture blueprints, and governance specs." },
          { href: "/releases", title: "Release Notes", description: "Verified changelog through 4.0.0-rc.2-research." },
        ],
      },
    ],
  },
  {
    id: "enterprise",
    label: "Enterprise",
    columns: [
      {
        heading: "Solutions & Company",
        links: [
          { href: "/enterprise-solutions", title: "Enterprise Solutions", description: "Multi-org RBAC, SSO-ready OIDC, and audit workflows." },
          { href: "/solutions/research-teams", title: "Research Teams", description: "Quantitative evidence and research watchlists." },
          { href: "/solutions/ml-engineering", title: "ML Engineering", description: "Model registry and inference workflows." },
          { href: "/solutions/risk-compliance", title: "Risk & Compliance", description: "Review governance and security evidence." },
          { href: "/docs", title: "Product Documentation", description: "Guides for researchers, engineers, and compliance officers." },
          { href: "/about", title: "About FlowOS", description: "Design principles and scientific honesty mandate." },
          { href: "/faq", title: "FAQ", description: "Clear answers on scope, PIT status, and local deployment." },
        ],
      },
      {
        heading: "Connect",
        links: [
          { href: "/request-demo", title: "Request a Demo", description: "Submit a local demonstration request for stakeholders." },
          { href: "/contact", title: "Contact", description: "Authorized stakeholder and engineering contact channels." },
          { href: "/privacy", title: "Privacy Policy", description: "Local data handling, sessions, and audit retention." },
          { href: "/terms", title: "Terms of Use", description: "Research-only boundary and non-advisory disclosures." },
        ],
      },
    ],
  },
];

export type PageSection = {
  heading: string;
  body: string;
  bullets?: string[];
  accent?: "blue" | "violet" | "aqua";
};

export type MetricFact = {
  label: string;
  value: string;
  note: string;
};

export type SitePageSpec = {
  slug: string;
  category: string;
  title: string;
  subtitle: string;
  accent: "blue" | "violet" | "aqua";
  badge: string;
  facts?: MetricFact[];
  sections: PageSection[];
  callout?: { title: string; text: string; tone?: "info" | "warning" | "success" };
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
};

export const SITE_PAGES: Record<string, SitePageSpec> = {
  platform: {
    slug: "platform",
    category: "Platform",
    title: "One cohesive architecture for disciplined ML research.",
    subtitle: "FlowOS Enterprise unifies corporate product navigation, identity and mandatory MFA, organization RBAC, and the read-only V4 quantitative research engine inside a bright, auditable workspace.",
    accent: "blue",
    badge: "Architecture",
    facts: [
      { label: "V4 Engine Target", value: "4.0.0-rc.2", note: "Phase 30 research release" },
      { label: "Dashboard Workspaces", value: "10 Modules", note: "Overview through Enterprise Admin" },
      { label: "Governance Mode", value: "SHADOW_ONLY", note: "Non-overridable server lock" },
      { label: "Network Default", value: "Loopback", note: "127.0.0.1 private local binding" },
    ],
    sections: [
      {
        heading: "Three Clear Isolation Layers",
        body: "Separation of concerns prevents UI convenience or administrative privileges from corrupting historical research records or legacy V3 systems.",
        bullets: [
          "Public Experience & First-Party BFF: Next.js 16 serves corporate pages, authentication flows, and a same-origin proxy that never exposes backend tokens.",
          "Enterprise Identity & RBAC API: FastAPI manages Argon2id accounts, email verification, TOTP MFA, recovery codes, WebAuthn readiness, organizations, watchlists, and audit logs in an isolated SQLite store.",
          "V4 Research Engine (Read-Only Proxy): Existing Phase 30 FastAPI service remains untouched on loopback port 8044 with SHA-256 verified artifacts and zero production trading endpoints.",
        ],
        accent: "blue",
      },
      {
        heading: "Zero Hidden Legacy Coupling",
        body: "FlowOS V3 production scripts, model weights, PostgreSQL research tables, and the Windows prospective capture scheduler remain completely untouched and independently verified.",
        accent: "aqua",
      },
    ],
    primaryCta: { label: "Explore ML Intelligence", href: "/ml-intelligence" },
    secondaryCta: { label: "Get Started", href: "/auth/signup" },
  },
  "ml-intelligence": {
    slug: "ml-intelligence",
    category: "Platform",
    title: "Machine learning studio built around evidence, not hype.",
    subtitle: "Inspect registered models, feature schemas, SHA-256 checksums, calibration curves, and bounded research inference—without fabricating missing weights or promoting unproven challengers.",
    accent: "violet",
    badge: "ML Intelligence",
    facts: [
      { label: "Registered Models", value: "32 Models", note: "Phase 30 registry snapshot" },
      { label: "Persisted Artifacts", value: "23 Binaries", note: "Unpersisted stay honestly flagged" },
      { label: "Feature Schemas", value: "4 Schemas", note: "Strict contract enforcement" },
      { label: "Production Eligible", value: "False", note: "All models research-only" },
    ],
    sections: [
      {
        heading: "Artifact Provenance & Safe Serving",
        body: "Every persisted research model binary is verified by SHA-256 checksum before serving. Tampered or missing binaries fail closed rather than falling back silently.",
        bullets: [
          "Interactive single-record and batch research inference guarded by CSRF and RBAC scopes.",
          "Model comparison separates ranking metrics (ROC-AUC, Rank IC) from probability quality (Brier score, Log loss).",
          "Unpersisted historical experiments appear transparently as unavailable for live inference.",
        ],
        accent: "violet",
      },
      {
        heading: "Honest Performance Reporting",
        body: "Phase 26 evaluated 21 candidate configurations across 11 model families. All three books returned RETAIN_FIXED_BASELINE because challenger improvements did not clear pre-registered statistical criteria.",
        accent: "blue",
      },
    ],
    callout: {
      title: "Research Only — Not Investment Advice",
      text: "Model outputs represent probabilistic research scores from historical data and must never be used to execute live capital allocation.",
      tone: "warning",
    },
    primaryCta: { label: "View Research Methodology", href: "/methodology" },
    secondaryCta: { label: "Open Dashboard", href: "/app/studio" },
  },
  "quantitative-research": {
    slug: "quantitative-research",
    category: "Research",
    title: "Separate historical exploration from untouched forward validation.",
    subtitle: "FlowOS organizes equity research across Growth, Value, and Russell 2000 books while enforcing strict separation between retrospective folds and the sealed prospective capture cohort.",
    accent: "blue",
    badge: "Quantitative Research",
    facts: [
      { label: "Equity Books", value: "3 Books", note: "Growth, Value, Russell 2000" },
      { label: "Phase 25A Rows", value: "3.14M Total", note: "2.85M eligible historical rows" },
      { label: "Phase 26 Trials", value: "21 Configs", note: "11 model families tested" },
      { label: "Validation Gate", value: "120 Sessions", note: "Untouched prospective target" },
    ],
    sections: [
      {
        heading: "Why Retrospective Metrics Are Not Enough",
        body: "Repeated inspection of 2016–2023 development folds creates selection bias and multiple-testing inflation. FlowOS treats past fold results strictly as exploratory research.",
        bullets: [
          "Cross-book tracking across Growth, Value, and Russell 2000 with explicit missingness diagnostics.",
          "Observed warehouse facts are visually separated from model-generated probability scores.",
          "Sealed forward outcomes remain inaccessible until 120 mature untouched sessions accumulate.",
        ],
        accent: "blue",
      },
      {
        heading: "External Data Prerequisites",
        body: "Point-in-time certification remains blocked until genuine vendor histories are acquired for ACQ-01 (index membership), ACQ-02 (delisting returns), ACQ-03 (corporate actions), and ACQ-04 (vendor timestamps).",
        accent: "aqua",
      },
    ],
    primaryCta: { label: "Explore Russell 2000", href: "/research/russell-2000" },
    secondaryCta: { label: "Data Intelligence", href: "/data-intelligence" },
  },
  "research/growth": {
    slug: "research/growth",
    category: "Research Book",
    title: "Growth equity research and feature stability.",
    subtitle: "Investigate large-cap growth signals, historical coverage windows, missingness patterns, and baseline probability calibration under a non-PIT exploratory protocol.",
    accent: "blue",
    badge: "Growth Book",
    sections: [
      {
        heading: "Research Focus",
        body: "Evaluates multi-horizon momentum, relative strength, volatility regimes, and trailing liquidity features across the verified Growth shard cohort from 2016-02-01 through 2023-12-29.",
        bullets: [
          "Phase 26 decision: RETAIN_FIXED_BASELINE under pre-registered statistical acceptance rules.",
          "Tracks missingness differences independently from covariate drift so data gaps are never mistaken for market alpha.",
          "Requires authorized authenticated access to inspect live registry entries and per-fold research metrics.",
        ],
        accent: "blue",
      },
    ],
    primaryCta: { label: "Compare Value Research", href: "/research/value" },
    secondaryCta: { label: "Sign In to Explore", href: "/auth/signin" },
  },
  "research/value": {
    slug: "research/value",
    category: "Research Book",
    title: "Value equity research under strict validation discipline.",
    subtitle: "Examine Value book coverage, corporate-action sensitivity, probability calibration, and comparative ranking performance relative to fixed linear and tree baselines.",
    accent: "violet",
    badge: "Value Book",
    sections: [
      {
        heading: "Research Focus",
        body: "Analyzes whether cross-sectional normalization and downside-volatility controls improve stability over fixed baselines without overfitting historical regime transitions.",
        bullets: [
          "Phase 26 decision: RETAIN_FIXED_BASELINE — no unverified challenger promoted.",
          "Unverified vendor DM/HMS fields remain quarantined from model training pipelines.",
          "Delisting returns and historical index composition (ACQ-01/02) remain disclosed limitations.",
        ],
        accent: "violet",
      },
    ],
    primaryCta: { label: "Russell 2000 Research", href: "/research/russell-2000" },
    secondaryCta: { label: "Research Methodology", href: "/methodology" },
  },
  "research/russell-2000": {
    slug: "research/russell-2000",
    category: "Research Book",
    title: "Russell 2000 research & frozen prospective shadow capture.",
    subtitle: "Track the protected frozen Russell XGBoost shadow artifact, liquidity-shift diagnostics, and the immutable prospective capture ledger toward the 120-session requirement.",
    accent: "aqua",
    badge: "Russell 2000",
    facts: [
      { label: "Shadow Capture", value: "1 Official", note: "2026-12-29 · 220 rows" },
      { label: "Mature Untouched", value: "0 / 120", note: "Minimum pre-registered gate" },
      { label: "Preserved Missed", value: "2026-12-28", note: "No backfilling permitted" },
      { label: "Earliest Eval Est.", value: "2027-07-22", note: "Estimate, not guarantee" },
    ],
    sections: [
      {
        heading: "Frozen Model Integrity",
        body: "The protected Russell XGBoost shadow artifact is pinned to SHA-256 6bf933481910528bb5f7e7855af1e9a29fe1b0f67ae81fe7df79d56490de9495. It cannot be replaced, retrained autonomously, or promoted via the dashboard.",
        bullets: [
          "Phase 26 observed promising but statistically unsupported challenger deltas; verdict remained RETAIN_FIXED_BASELINE.",
          "Cross-sectional liquidity ranks were studied to separate nominal dollar-volume inflation from genuine predictive shift.",
          "Sealed forward outcomes are strictly hidden until formal post-maturity authorization.",
        ],
        accent: "aqua",
      },
    ],
    callout: {
      title: "Independent Validation In Progress",
      text: "The earliest estimated evaluation date (2027-07-22) is computed from exchange trading days and label maturity; holidays or missed sessions shift it forward.",
      tone: "info",
    },
    primaryCta: { label: "Open Validation Center", href: "/app/validation" },
    secondaryCta: { label: "Model Governance", href: "/model-governance" },
  },
  "model-governance": {
    slug: "model-governance",
    category: "Governance",
    title: "Fail-closed governance locks enforced at the server layer.",
    subtitle: "Governance rules are immutable server policies—not UI checkboxes. Even a Platform Administrator cannot promote models to production, enable trading, backfill captures, or view sealed outcomes.",
    accent: "blue",
    badge: "Immutable Policy",
    sections: [
      {
        heading: "Non-Overridable Locks",
        body: "Every enterprise API response and V4 proxy call echoes and enforces identical governance flags:",
        bullets: [
          "policy = SHADOW_ONLY | production_eligible = false | live_weight = 0.0",
          "auto_promote = false | auto_retrain_enabled = false | pit_certified = false",
          "public_deployment_allowed = false | trading_execution_enabled = false",
          "outcomes_exposed = false | backfill_prohibited = true",
        ],
        accent: "blue",
      },
      {
        heading: "Explicitly Audited Denials",
        body: "Forbidden routes for model promotion, order execution, and sealed outcome inspection always return HTTP 403 GOVERNANCE_LOCKED and write an immutable security audit event.",
        accent: "violet",
      },
    ],
    primaryCta: { label: "Security & Trust Center", href: "/security" },
    secondaryCta: { label: "Risk Workspace", href: "/app/risk" },
  },
  "data-intelligence": {
    slug: "data-intelligence",
    category: "Platform",
    title: "Transparent data lineage, freshness, and PIT readiness.",
    subtitle: "Monitor dataset catalogs, feature schemas, OHLCV quality flags, benchmark reconciliation, and the four unresolved external acquisition blockers required before PIT certification.",
    accent: "aqua",
    badge: "Data Intelligence",
    sections: [
      {
        heading: "Data Integrity Without Silent Fixes",
        body: "Phase 25A documented anomalies explicitly with quarantine reasons and original lineage rather than silently interpolating or deleting historical rows.",
        bullets: [
          "Read-only PostgreSQL warehouse policy prevents V4 or Enterprise UI operations from mutating source tables.",
          "Automated freshness gates differentiate DATA_READY, DATA_STALE, DATA_PARTIALLY_AVAILABLE, and SOURCE_UNAVAILABLE.",
          "Unresolved external data gaps (ACQ-01 through ACQ-04) remain visible in both the dashboard and API.",
        ],
        accent: "aqua",
      },
    ],
    primaryCta: { label: "View MLOps Monitoring", href: "/mlops-monitoring" },
    secondaryCta: { label: "Request Stakeholder Demo", href: "/request-demo" },
  },
  "mlops-monitoring": {
    slug: "mlops-monitoring",
    category: "Operations",
    title: "Operational resilience across pipelines, drift, and recovery.",
    subtitle: "Track scheduler reliability, incident severity, feature drift, backup verification, API telemetry, and release readiness without confusing uptime with predictive accuracy.",
    accent: "violet",
    badge: "MLOps",
    sections: [
      {
        heading: "Monitoring That Respects Scientific Reality",
        body: "Infrastructure availability, data readiness, and model predictive validity are tracked as separate signals so healthy API uptime never masks stale data or weak skill.",
        bullets: [
          "Automated incident lifecycle with deduplication, severity levels, and recovery detection.",
          "Verified Phase 29/30 backup restoration rehearsals and SHA-256 artifact checks.",
          "Strict read-only monitoring scopes separate operations visibility from model inference permissions.",
        ],
        accent: "violet",
      },
    ],
    primaryCta: { label: "Check System Status", href: "/status" },
    secondaryCta: { label: "Open Command Center", href: "/app/mlops" },
  },
  "enterprise-solutions": {
    slug: "enterprise-solutions",
    category: "Enterprise",
    title: "Built for multi-team quantitative research and risk governance.",
    subtitle: "Designed for engineering, quantitative research, data operations, risk, and compliance teams working under strict tenant isolation and auditability requirements.",
    accent: "blue",
    badge: "Enterprise",
    sections: [
      {
        heading: "Eight Role-Based Access Profiles",
        body: "Permissions are checked on every server request with strict cross-organization denial:",
        bullets: [
          "Platform Administrator & Organization Administrator: manage organizations, memberships, invitations, and audits (never model promotion).",
          "ML Engineer & Quantitative Researcher: inspect registries, run authorized research inference, manage personal watchlists and saved views.",
          "Data Engineer, Risk Analyst, Compliance Officer & Enterprise Viewer: scoped least-privilege access to datasets, governance logs, and reports.",
        ],
        accent: "blue",
      },
    ],
    primaryCta: { label: "Request a Demo", href: "/request-demo" },
    secondaryCta: { label: "Developer API Docs", href: "/developers/api" },
  },
  methodology: {
    slug: "methodology",
    category: "Research",
    title: "Pre-registered, leak-aware evaluation methodology.",
    subtitle: "Our scientific protocol prioritizes honest falsification over inflated backtest curves.",
    accent: "violet",
    badge: "Methodology",
    sections: [
      {
        heading: "Core Statistical Controls",
        bullets: [
          "Purged chronological walk-forward splits with explicit label-maturity embargo windows.",
          "Date-block bootstrap confidence intervals and multiple-comparison corrections across candidate families.",
          "Separate reporting of ranking quality (ROC-AUC, PR-AUC, Rank IC) and probability calibration (Brier skill score, Log loss).",
          "Explicit preservation of null or negative findings alongside promising hypotheses.",
        ],
        body: "A model candidate is retained only when improvements are reproducible, causally leak-free, and statistically supported on appropriate cohorts.",
        accent: "violet",
      },
    ],
    primaryCta: { label: "Read Research Insights", href: "/insights" },
    secondaryCta: { label: "Data Intelligence", href: "/data-intelligence" },
  },
  security: {
    slug: "security",
    category: "Trust",
    title: "Security & Trust Center.",
    subtitle: "Defense-in-depth engineering using audited cryptographic libraries, mandatory MFA, CSRF double-submit protection, and strict loopback isolation.",
    accent: "aqua",
    badge: "Security",
    sections: [
      {
        heading: "Implemented Controls (Verified Locally)",
        body: "No claim is made of external SOC 2 or ISO 27001 certification. Every listed control is implemented directly in code and covered by automated security tests:",
        bullets: [
          "Argon2id password hashing, 12+ char complexity policy, progressive account lockout, and session revocation on password reset.",
          "Mandatory email verification and authenticator TOTP MFA (Fernet-encrypted secrets at rest, replay window protection, 10 Argon2id recovery codes) plus WebAuthn passkey support.",
          "HttpOnly SameSite=Lax opaque session cookies (SHA-256 hashed in DB), CSRF token validation, and strict auth-epoch cache isolation in the browser client.",
          "First-party Next.js BFF proxy prevents backend V4 tokens from ever reaching client JavaScript.",
          "CSP, X-Frame-Options: DENY, nosniff, Referrer-Policy, Permissions-Policy, 2 MiB request body cap, and log redaction.",
        ],
        accent: "aqua",
      },
    ],
    callout: {
      title: "Local Scope Disclosure",
      text: "FlowOS Enterprise currently runs in loopback-only local research mode. External email delivery uses a clearly labeled LOCAL_TESTING_MAIL_SINK until an authorized SMTP/API provider is configured.",
      tone: "info",
    },
    primaryCta: { label: "Create Verified Account", href: "/auth/signup" },
    secondaryCta: { label: "Privacy Policy", href: "/privacy" },
  },
  docs: {
    slug: "docs",
    category: "Documentation",
    title: "Product Documentation.",
    subtitle: "Clear operating guides covering local installation, authentication & MFA onboarding, dashboard workspaces, governance rules, and disaster recovery.",
    accent: "blue",
    badge: "Docs",
    sections: [
      {
        heading: "Quick Navigation",
        body: "Authenticated team members can also preview all Phase 10–30 technical markdown reports inside the Research Reports Center.",
        bullets: [
          "Getting Started: Start API (127.0.0.1:8144) and Website (127.0.0.1:3100) using scripts/start_enterprise.ps1.",
          "Onboarding Flow: Create Account → Verify Email via local mail sink → Enroll TOTP MFA → Wait for Org Admin approval → Dashboard.",
          "Keycloak OIDC Profile: Optional local docker-compose profile under services/identity/ for enterprise SSO testing.",
          "Governance Contract: Review /model-governance for immutable SHADOW_ONLY locks.",
        ],
        accent: "blue",
      },
    ],
    primaryCta: { label: "Developer API Docs", href: "/developers/api" },
    secondaryCta: { label: "Resource Center", href: "/resources" },
  },
  "developers/api": {
    slug: "developers/api",
    category: "Developers",
    title: "Enterprise BFF & API Documentation.",
    subtitle: "All browser requests travel through same-origin /api/enterprise/* routes backed by typed FastAPI handlers, CSRF checks, and scoped server-side proxy tokens.",
    accent: "violet",
    badge: "API Reference",
    sections: [
      {
        heading: "Core Endpoint Groups",
        body: "Requests returning errors use structured envelopes containing error_code, redacted message, request_id, and governance locks.",
        bullets: [
          "Public: GET /api/enterprise/public/status, POST /api/enterprise/public/demo-request",
          "Identity & MFA: /auth/me, /auth/signup, /auth/verify-email, /auth/login, /auth/logout, /auth/forgot-password, /auth/reset-password, /auth/mfa/totp/*, /auth/mfa/recovery/*, /auth/webauthn/*, /auth/sessions",
          "Organizations & Workspace: /orgs, /orgs/switch, /orgs/{id}/members, /orgs/{id}/invitations, /invitations/accept, /audit-events, /notifications, /watchlists, /saved-views",
          "Protected V4 Proxy (read/ops/infer): /v4/overview, /v4/models, /v4/experiments, /v4/datasets, /v4/research-metrics, /v4/ops/*, /v4/prospective/status, POST /v4/research/predict",
          "Forbidden (always HTTP 403 GOVERNANCE_LOCKED): POST /v4/models/promote, POST /v4/trading/execute, GET /v4/prospective/outcomes",
        ],
        accent: "violet",
      },
    ],
    primaryCta: { label: "System Status", href: "/status" },
    secondaryCta: { label: "Platform Overview", href: "/platform" },
  },
  resources: {
    slug: "resources",
    category: "Resources",
    title: "Resource Center.",
    subtitle: "Architecture blueprints, stakeholder demonstration guides, and curated links to verified technical documentation.",
    accent: "aqua",
    badge: "Resources",
    sections: [
      {
        heading: "Available Local Assets",
        body: "All project deliverables live directly in the repository with zero private dataset leakage:",
        bullets: [
          "System Architecture & RBAC Specifications under docs/.",
          "Identity & MFA Architecture (ADR-001) comparing local_identity vs optional Keycloak OIDC.",
          "Stakeholder Demo Guide & Local Installation Handbook.",
          "Phase 1–30 verified reports searchable inside /app/reports after MFA sign-in.",
        ],
        accent: "aqua",
      },
    ],
    primaryCta: { label: "Open Reports Center", href: "/app/reports" },
    secondaryCta: { label: "Release Notes", href: "/releases" },
  },
  insights: {
    slug: "insights",
    category: "Research",
    title: "Research Insights — Evidence over narrative.",
    subtitle: "Summaries of actual findings across Phases 25–30, including preserved null results and open external data limitations.",
    accent: "blue",
    badge: "Insights",
    sections: [
      {
        heading: "Key Documented Findings",
        bullets: [
          "Phase 25A Remediation: Reconciled benchmark adjustment semantics and assembled candidate dataset cand-p25a-46556d24b14d with 3,138,208 total observations.",
          "Phase 26 Benchmarking: Tested 21 model configurations across 11 families; all three books returned RETAIN_FIXED_BASELINE rather than claiming unsupported superiority.",
          "Phase 27–28 Reliability: Preserved the missed 2026-12-28 session honestly and audited the genuine 2026-12-29 Russell capture (220 rows) without exposing outcomes.",
          "Phase 29–30 Release Hardening: Achieved PASS_LOCAL_RESEARCH_ACCEPTANCE (11/11 gates) while keeping production_eligible=false.",
        ],
        body: "Documenting what did not clear statistical gates is essential to institutional credibility.",
        accent: "blue",
      },
    ],
    primaryCta: { label: "Release Notes", href: "/releases" },
    secondaryCta: { label: "Methodology", href: "/methodology" },
  },
  releases: {
    slug: "releases",
    category: "Releases",
    title: "Release Notes & Verified Milestones.",
    subtitle: "Complete traceability from FlowOS V4 Phase 30 research acceptance through the isolated FlowOS Enterprise platform.",
    accent: "violet",
    badge: "Changelog",
    sections: [
      {
        heading: "FlowOS Enterprise 1.0.0-enterprise-local (Phase 31)",
        body: "Isolated monorepo introducing the bright FlowOS Spectrum design language, 25 corporate website pages, end-to-end MFA identity system, 8-role RBAC, 10 executive dashboard workspaces, and full automated testing.",
        accent: "violet",
      },
      {
        heading: "FlowOS V4 4.0.0-rc.2-research (Phase 30)",
        body: "Passed 11/11 local research acceptance gates, 244 V4 pytest tests, 41 V3 regression tests, 61 portable CI tests, Docker 16/16 live controls, and pip-audit/bandit complete scans with 2 disclosed unpatched upstream advisories in the container build.",
        accent: "blue",
      },
    ],
    primaryCta: { label: "System Status", href: "/status" },
    secondaryCta: { label: "Get Started", href: "/auth/signup" },
  },
  about: {
    slug: "about",
    category: "Company",
    title: "Built around scientific honesty and operational rigor.",
    subtitle: "FlowOS Enterprise is engineered as an internal quantitative research and model governance platform—transparent about what is proven, what is pending, and what remains intentionally locked.",
    accent: "blue",
    badge: "About",
    sections: [
      {
        heading: "Operating Principles",
        bullets: [
          "Evidence before complexity: retain simple baselines unless challengers pass strict statistical criteria.",
          "Fail-closed governance: enforce safety rules server-side across every role.",
          "Complete traceability: record datasets, checksums, sessions, missed captures, and audit denials without silent edits.",
          "Human-centered clarity: bright, accessible, fast interfaces that separate observed facts from model probabilities.",
        ],
        body: "We intentionally avoid claiming external customers, regulatory approvals, or guaranteed returns where none exist.",
        accent: "blue",
      },
    ],
    primaryCta: { label: "Contact Team", href: "/contact" },
    secondaryCta: { label: "Request a Demo", href: "/request-demo" },
  },
  contact: {
    slug: "contact",
    category: "Company",
    title: "Contact FlowOS Engineering.",
    subtitle: "This platform runs inside an isolated local research environment. Use the stakeholder demo form to record inquiries locally without sending external emails.",
    accent: "aqua",
    badge: "Contact",
    sections: [
      {
        heading: "Authorized Channels",
        body: "For internal workspace approvals, role changes, or technical walkthroughs, contact your Organization Administrator or submit a request via the Request a Demo page.",
        bullets: [
          "External email dispatch is intentionally disabled in local research mode.",
          "Do not submit sensitive credentials, API keys, or brokerage details in inquiry forms.",
          "Approved stakeholders can inspect audit history and invitation links inside the Enterprise Admin workspace.",
        ],
        accent: "aqua",
      },
    ],
    primaryCta: { label: "Request a Demo", href: "/request-demo" },
    secondaryCta: { label: "FAQ", href: "/faq" },
  },
  faq: {
    slug: "faq",
    category: "Support",
    title: "Frequently Asked Questions.",
    subtitle: "Straightforward answers on research scope, MFA requirements, PIT certification, and deployment boundaries.",
    accent: "violet",
    badge: "FAQ",
    sections: [
      {
        heading: "Can FlowOS execute live trades or promote models to production?",
        body: "No. Server-side immutable locks keep policy=SHADOW_ONLY, trading_execution_enabled=false, and auto_promote=false for every role including Platform Administrator.",
        accent: "blue",
      },
      {
        heading: "Is FlowOS Point-in-Time (PIT) certified?",
        body: "No. PIT certification remains blocked pending external acquisition of genuine historical constituent membership (ACQ-01), delisting returns (ACQ-02), corporate actions (ACQ-03), and vendor publication timestamps (ACQ-04).",
        accent: "violet",
      },
      {
        heading: "Why is MFA mandatory before accessing the dashboard?",
        body: "Every user must complete email verification, enroll an authenticator app (or passkey), verify MFA on the server, and hold active organization approval before protected research APIs return data.",
        accent: "aqua",
      },
      {
        heading: "Are real emails sent during local testing?",
        body: "No. Verification, reset, and invitation links write to a clearly labeled LOCAL_TESTING_MAIL_SINK inbox (/auth/dev-mailbox) until an authorized SMTP/API mail provider is configured.",
        accent: "blue",
      },
    ],
    primaryCta: { label: "Create Account", href: "/auth/signup" },
    secondaryCta: { label: "Security Center", href: "/security" },
  },
  privacy: {
    slug: "privacy",
    category: "Legal",
    title: "Privacy Policy (Local Research Environment).",
    subtitle: "How FlowOS Enterprise handles local account records, MFA secrets, session cookies, and audit logs.",
    accent: "blue",
    badge: "Legal",
    sections: [
      {
        heading: "Data Collected Locally",
        body: "Account profiles, Argon2id password hashes, encrypted TOTP secrets, Argon2id-hashed recovery codes, session metadata, watchlists, demo inquiries, and audit events are stored exclusively inside the local enterprise SQLite database.",
        bullets: [
          "Session cookies use HttpOnly, SameSite=Lax, and store only SHA-256 token digests server-side.",
          "Raw passwords, verification tokens, and recovery codes are never written to application logs.",
          "No third-party analytics trackers or external marketing beacons are embedded.",
        ],
        accent: "blue",
      },
    ],
    primaryCta: { label: "Terms of Use", href: "/terms" },
    secondaryCta: { label: "Security Center", href: "/security" },
  },
  terms: {
    slug: "terms",
    category: "Legal",
    title: "Terms of Use — Research-Only Notice.",
    subtitle: "Scope and acceptable use governing local access to FlowOS Enterprise.",
    accent: "violet",
    badge: "Legal",
    sections: [
      {
        heading: "Non-Advisory, Research-Only Boundary",
        body: "FlowOS Enterprise is provided strictly for authorized quantitative research, ML governance, and software demonstration. Nothing displayed on this platform constitutes financial, investment, legal, or tax advice.",
        bullets: [
          "Users must not attempt to bypass MFA, organization isolation, CSRF checks, or sealed prospective outcome restrictions.",
          "Public internet exposure and real-money order execution are explicitly prohibited.",
          "Existing FlowOS V3 production data and historical V4 research records remain strictly read-only.",
        ],
        accent: "violet",
      },
    ],
    primaryCta: { label: "Privacy Policy", href: "/privacy" },
    secondaryCta: { label: "Model Governance", href: "/model-governance" },
  },
};
