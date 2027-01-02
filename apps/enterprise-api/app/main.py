"""FlowOS Enterprise FastAPI Application Factory."""
from __future__ import annotations

import logging
import uuid

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import ENTERPRISE_API_VERSION, EnterpriseSettings, immutable_governance
from .db import EnterpriseDB
from .mail import LocalMailSink
from .routes_auth import build_auth_router
from .routes_orgs import build_orgs_router
from .routes_membership import build_membership_router
from .routes_platform import build_platform_router
from .routes_predictions import build_predictions_router
from .security import SlidingRateLimiter, redact_text
from .v4_proxy import V4BackendClient

logger = logging.getLogger("flowos_enterprise.api")


def _apply_headers(resp: JSONResponse, req_id: str) -> JSONResponse:
    resp.headers["X-Request-ID"] = req_id
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["X-Frame-Options"] = "DENY"
    resp.headers["Referrer-Policy"] = "no-referrer"
    resp.headers["Cache-Control"] = "no-store"
    resp.headers["Cross-Origin-Resource-Policy"] = "same-origin"
    resp.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    resp.headers["X-FlowOS-Policy"] = "SHADOW_ONLY"
    return resp


def create_enterprise_app(settings: EnterpriseSettings | None = None) -> FastAPI:
    cfg = settings or EnterpriseSettings.from_env()
    db = EnterpriseDB(cfg.db_path, cfg.migrations_path)
    mail = LocalMailSink(db, cfg.mail_outbox_dir)
    v4_client = V4BackendClient(cfg)
    limiter = SlidingRateLimiter(max_requests=180, window_sec=60.0)

    app = FastAPI(
        title="FlowOS Enterprise API",
        version=ENTERPRISE_API_VERSION,
        docs_url=None,
        redoc_url=None,
        openapi_url="/api/enterprise/openapi.json",
    )
    app.state.settings = cfg
    app.state.db = db
    app.state.mail = mail
    app.state.v4_client = v4_client
    app.state.rate_limiter = limiter

    allowed_origins = list({cfg.web_origin, "http://127.0.0.1:3100", "http://localhost:3100"})
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "X-FlowOS-CSRF", "X-Request-ID"],
    )

    @app.middleware("http")
    async def request_guard(request: Request, call_next):
        req_id = request.headers.get("X-Request-ID") or f"ent_{uuid.uuid4().hex[:12]}"
        req_id = req_id[:64]
        request.state.request_id = req_id
        cl = request.headers.get("content-length")
        if cl and cl.isdigit() and int(cl) > 2_097_152:
            return _apply_headers(JSONResponse(status_code=413, content={"error_code": "PAYLOAD_TOO_LARGE", "message": "Request exceeds 2 MiB cap.", "request_id": req_id}), req_id)
        response = await call_next(request)
        response.headers["X-Request-ID"] = req_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Cache-Control"] = "no-store"
        response.headers["Cross-Origin-Resource-Policy"] = "same-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        response.headers["X-FlowOS-Policy"] = "SHADOW_ONLY"
        return response

    @app.exception_handler(HTTPException)
    async def http_err(request: Request, exc: HTTPException) -> JSONResponse:
        rid = getattr(request.state, "request_id", "unknown")
        return _apply_headers(
            JSONResponse(status_code=exc.status_code, content={"error_code": f"HTTP_{exc.status_code}", "message": redact_text(str(exc.detail)), "request_id": rid, "governance": immutable_governance()}, headers=getattr(exc, "headers", None)),
            rid,
        )

    @app.exception_handler(RequestValidationError)
    async def val_err(request: Request, exc: RequestValidationError) -> JSONResponse:
        rid = getattr(request.state, "request_id", "unknown")
        summary = "; ".join(f"{'.'.join(str(x) for x in e.get('loc', []))}: {e.get('msg')}" for e in exc.errors()[:5])
        return _apply_headers(
            JSONResponse(status_code=422, content={"error_code": "VALIDATION_ERROR", "message": redact_text(summary or "Invalid input"), "request_id": rid}),
            rid,
        )

    @app.exception_handler(Exception)
    async def unhandled_err(request: Request, exc: Exception) -> JSONResponse:
        rid = getattr(request.state, "request_id", "unknown")
        logger.exception("Unhandled enterprise API error request_id=%s", rid)
        return _apply_headers(
            JSONResponse(status_code=500, content={"error_code": "INTERNAL_ERROR", "message": f"Unexpected error ({type(exc).__name__})", "request_id": rid}),
            rid,
        )

    @app.get("/healthz")
    def healthz() -> dict[str, object]:
        return {"status": "ok", "version": ENTERPRISE_API_VERSION, "policy": "SHADOW_ONLY"}

    @app.get("/readyz")
    def readyz() -> dict[str, object]:
        dbh = db.health_check()
        v4p = v4_client.probe_livez()
        return {"ready": bool(dbh["ok"]), "db_ok": bool(dbh["ok"]), "v4_backend_reachable": bool(v4p["reachable"]), "governance": immutable_governance()}

    app.include_router(build_auth_router())
    app.include_router(build_orgs_router())
    app.include_router(build_membership_router())
    app.include_router(build_platform_router())
    app.include_router(build_predictions_router())
    return app


app = create_enterprise_app()
