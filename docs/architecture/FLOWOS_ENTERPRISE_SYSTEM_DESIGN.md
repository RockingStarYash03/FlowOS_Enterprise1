# FlowOS Enterprise — system design and evolution blueprint

## 1. Product intent and boundaries
FlowOS is a governed quantitative research workspace. Users discover the product, create an account, verify email, enroll in MFA, receive organization authorization, and inspect real research artifacts through a same-origin BFF. It is **not a trading, advisory, or production prediction platform**. V4 remains SHADOW_ONLY; live_weight=0.0, production_eligible=false, pit_certified=false, auto promotion and sealed-outcome inspection disabled. This architecture is an independent application around the immutable V3/V4 engines. Never import model artifacts or raw market data into the public website.

### Roles and primary journeys
- Visitor: explore product, research books, methods, security and planned memberships; submit a local demo request.
- Researcher: verified account + MFA + active organization + role; watchlists, registry, experiments, schema-driven research scores and reports.
- Organization administrator: invitations, member management, organization-specific plan inquiry, status history.
- Platform administrator: explicitly review plan inquiries; no global override of model governance.
- Compliance/operations: inspect evidence, data lineage, drift, fail-closed incidents and independent validation counts.

## 2. Logical topology
```mermaid
flowchart LR
  V[Browser: public website / protected workspace] -->|Same origin JSON + cookie| W[Next.js BFF]
  W -->|Private loopback; timeouts| A[Enterprise FastAPI]
  A --> I[Identity + verified session + MFA]
  A --> Z[Tenant / RBAC / CSRF policy]
  A --> M[Membership inquiries and review]
  I --> D[(Enterprise SQLite WAL)]
  M --> D
  Z --> G[Scoped V4 proxy]
  G --> R[FlowOS V4 research API]
  R --> E[Verified model registry / read-only evidence]
  D --> Q[Audit and operational evidence]
  R -. frozen, no mutation .-> P[Prospective ledger]
```
The browser never receives V4 access tokens; paths and request limits are checked by BFF and V4 adapter. SQLite and local mail sink are explicitly local-only. V3 runs separately and is not accessed by this application.

## 3. Implementation organization
- `apps/website`: App Router web application; corporate routes, account lifecycle, protected workspace shell; not a policy authority.
- `packages`: shared UI/design system, validation types, permission mirror, HTTP client and authentication state.
- `apps/enterprise-api/app`: authentication, authorization, organization operations, research proxy, local inquiries and audit. Router boundaries separate domains; persistence module controls transactions.
- `database/migrations`: additive SQL migrations, schema versions, uniqueness and constraints. Version 2 adds organization membership inquiries; prior accounts are preserved.
- `tests`: portable TS unit, Python integration/security and browser tests. GitHub CI builds the current source, never depends on V3 or live prices.

## 4. Data model and invariants
Users -> sessions (hashed bearer cookie, expiration and MFA state); users <-> organizations via unique membership; organization -> invitation; organization+user -> watchlists/views; organization -> membership inquiries; audit events link to actor and organization. Inquiry rows carry plan, cycle, request id, state, timestamps, requesting user, reviewing actor. Partial unique index permits only one open inquiry per organization. Each state transition and its audit entry commit in the same SQLite transaction.
- `submitted -> reviewed | declined | withdrawn`; only platform admin can review/decline; org manager can withdraw a submitted request for the active tenant.
- Reviewed means acknowledged for commercial discussion, NOT subscription activation. No payments, invoices, automatic entitlements or permission changes. No stored card details. Server derives org_id from session and validates that the org exists and is active for the requester.
- Plan cycle and id are enumerated; free is a research-access request through signup and approval; professional, enterprise, custom are inquiries. No invented prices.

## 5. API contracts (this release)
| Endpoint | Access | Semantics |
|---|---|---|
| GET /api/enterprise/membership/catalog | Public | proposed plans and cycles, billing_enabled=false |
| GET /api/enterprise/membership/requests | org:manage or platform:admin | active organization only |
| POST /api/enterprise/membership/requests | org:manage + CSRF | submit validated inquiry; 409 if open request exists |
| PATCH /api/enterprise/membership/requests/{id} | org:manage + CSRF (withdraw), platform:admin + CSRF (review/decline) | atomic conditional transition in active organization; no entitlement mutation |
| GET /api/enterprise/auth/me | session | verified identity scope, required_step; no internal backend credential |
| /api/enterprise/v4/* | active session + scoped role | existing V4 evidence only, no trading or production promotion |

Errors: 401 unauthenticated; 403 insufficient access/CSRF/governance; 404 missing or other-tenant inquiry; 409 conflicting/stale transition; 422 invalid fields; 503 upstream unavailable. No fake metrics or successful predictions on outage. Bounded lists (100 requests max). Client invalidates queries after mutation and on session scope change. For HTTP request lifecycle, rely on existing BFF timeout and API rate limits; do not retry non-idempotent mutations automatically.

## 6. Threat model and controls
| Threat | Current control | Remaining production prerequisite |
|---|---|---|
| Credential theft / CSRF | HttpOnly cookie, server session TTL, mandatory MFA, scoped permission, CSRF on mutations | HTTPS, secure cookies on production, audited external IdP, phishing-resistant MFA policy |
| IDOR / tenant leakage | active-org predicates, permission checks, scoped query cache, explicit session switch | penetration test and PostgreSQL RLS/tenant isolation |
| Duplicate or stale membership request | DB partial unique index, write transaction, conditional state update | idempotent provider webhooks and durable event ingestion |
| Data leakage / model misuse | loopback BFF, scoped V4 tokens, sanitized reports, non-overridable model governance | network security policies, secrets vault, artifact signing, privacy/legal review |
| Outage / data corruption | SQLite WAL, explicit unavailability, isolated QA | encrypted off-host backups, HA, restores, SLO metrics and alert routing |
| Stolen payment data | payment processing not enabled | hosted checkout only; never collect card details; verified provider webhooks and reconciliation |
| Financial misrepresentation | retrospective evidence clearly labelled, no fabricated returns, sealed holdout | external PIT acquisition and independent prospective validation |

## 7. Target-state deployment (design only)
Use a deployment-specific TLS edge/WAF, replicated stateless web workers, private API service, managed PostgreSQL with schema migrations and row-level tenant policies, Redis or equivalent for bounded shared session/rate-limit primitives if justified by measured load, worker queue with retry/dead-letter for email/billing events, secrets manager, immutable object storage and encrypted backups. V4 inference remains separate behind service identity, and its future production enabling decision is independent from the SaaS launch. Do not deploy this local release to the public internet.

Future billing: server-side price catalog in approved currency using immutable provider price IDs; hosted checkout only after verified user/MFA and valid org. Provider-signed webhooks are deduplicated using unique event IDs and applied transactionally to subscription ledger and versioned entitlements. Provider events never modify governance. Server authorization evaluates account status + org membership + role + entitlement; handle trial/active/past_due/canceled/grace separately. Audit and reconcile state periodically; staff support actions require scoped permission. Tax, refund, terms, pricing and provider details require explicit business approval. No actual gateway, charge or payment provider is configured today.

## 8. Performance, reliability and security acceptance (targets, not measurements)
- Define SLO per endpoint group; for future single-region staging target P95 BFF overhead <100 ms, metadata reads <300 ms at tested concurrency; model inference separate. Load-test and tune before making any promise.
- Capacity model: request rate = active concurrent users × requests/user/second; size CPU/memory from measured throughput and background workloads. DB connection quota capped; backpressure and bounded queue. Never infer SLA from local benchmark.
- Health vs readiness vs predictive validity remain separate; instrument request IDs, latency, status and service dependency health; avoid raw session/feature payloads in logs.
- Backup/recovery: point-in-time recovery and isolated restore drill in target deployment; choose RPO/RTO with stakeholders. Current local SQLite is not HA.
- Acceptance: typecheck/build/unit tests, genuine local auth + MFA tests, tenancy and CSRF rejection, inquiry concurrency and transition tests, browser responsive checks and pricing journey; CI on isolated branch. Do not claim live V4 test without that backend. Independent model validation remains pending.

## 9. Delivery roadmap / production gates
1. Current local research application: corporate UX, access, 10 research workspaces, membership inquiry lifecycle and architecture documentation.
2. Real identity provider/email delivery and security hardening; verified SMTP or provider account, domain TLS, secrets and privacy approvals.
3. Commercial catalog and hosted billing integration with approved plan prices, idempotent signed webhooks, transaction ledger and entitlement feature matrix. Test in sandbox before charging.
4. Staging platform: PostgreSQL, observability, restore/DR, load tests, penetration/security review, accessibility, service isolation.
5. Prospective evidence and point-in-time certification proceed independently; no release may bypass the existing scientific/governance locks.
6. Stakeholder acceptance, reviewed rollout and rollback plan, production signoff only when prerequisites genuinely met.
