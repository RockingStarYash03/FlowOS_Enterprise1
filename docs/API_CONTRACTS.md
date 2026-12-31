# API Contracts — FlowOS Enterprise BFF

Base URL (via website BFF): `http://127.0.0.1:3100/api/enterprise`  
Direct API (loopback only): `http://127.0.0.1:8144/api/enterprise`  
OpenAPI Spec: `GET http://127.0.0.1:8144/api/enterprise/openapi.json`

## Route Families

1. **Health & Public:** `GET /healthz`, `GET /readyz`, `GET /api/enterprise/public/status`, `POST /api/enterprise/public/demo-request`
2. **Identity & MFA:** `GET /auth/me`, `POST /auth/signup`, `POST /auth/verify-email`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/mfa/totp/{enroll,confirm,verify}`, `POST /auth/mfa/recovery/{verify,regenerate}`, `POST /auth/webauthn/{register,login}/{options,verify}`, `GET /auth/sessions`, `DELETE /auth/sessions/{id}`, `PATCH /auth/profile`, `GET /auth/security-summary`, `GET /auth/dev-mailbox`
3. **Organizations & Collaboration:** `GET/POST /orgs`, `POST /orgs/switch`, `GET /orgs/{id}/members`, `PATCH /orgs/{id}/members/{mid}`, `GET/POST /orgs/{id}/invitations`, `POST /invitations/accept`, `GET /audit-events`, `GET /notifications`, `POST /notifications/{id}/read`, `GET/POST /watchlists`, `DELETE /watchlists/{id}`, `GET/POST /saved-views`
4. **Protected V4 Research Proxy:** `GET /v4/{overview,health,readiness,version,governance,models,model-versions,model-cards,models/compare,experiments,research-metrics,datasets,feature-schemas,data-quality,prospective/status,telemetry,audit/status,ops/*}`, `POST /v4/research/{predict,predict-batch}`
5. **Reports Center:** `GET /reports?query=&phase=`, `GET /reports/content?report_id=`
6. **Explicit Governance Denials (`403 GOVERNANCE_LOCKED`):** `POST /v4/models/promote`, `POST /v4/trading/execute`, `GET /v4/prospective/outcomes`

All error responses return `{ error_code, message, request_id, governance }` with redacted messages and `Cache-Control: no-store`.
