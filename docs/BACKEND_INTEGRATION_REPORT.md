# V4 Backend Integration Report

## Same-Origin First-Party BFF Proxy

Browser calls go strictly to `/api/enterprise/*` on the website origin (`127.0.0.1:3100`). The Next.js App Router handler (`apps/website/src/app/api/enterprise/[...path]/route.ts`) forwards requests to the loopback Enterprise API (`http://127.0.0.1:8144`) while:

- Forwarding `Cookie`, multiple `Set-Cookie` headers (`getSetCookie()`), `X-FlowOS-CSRF`, and `X-Request-ID` cleanly.
- Rejecting path traversal segments (`.`, `..`, `%`, `\`, `\0`) and non-loopback upstream URLs (except Docker service hostname `enterprise-api`).
- Enforcing `2 MiB` request body cap, `8 MiB` response cap, `15s` timeout, and `Cache-Control: no-store`.

## Scoped Server-Side V4 Proxy (`apps/enterprise-api/app/v4_proxy.py`)

- Forwards read/ops/infer calls to `FLOWOS_V4_URL` (default `http://127.0.0.1:8044`) using server-side tokens (`FLOWOS_V4_READ_TOKEN`, `FLOWOS_V4_OPS_TOKEN`, `FLOWOS_V4_INFER_TOKEN`).
- Fails closed with HTTP `503` when a scoped token is not configured — verified live during Playwright E2E with honest warning banners and zero fabricated numbers.
- Redacts internal file paths and credentials from error responses.
- Enforces explicit HTTP `403 GOVERNANCE_LOCKED` on forbidden routes (`/v4/models/promote`, `/v4/trading/execute`, `/v4/prospective/outcomes`).
