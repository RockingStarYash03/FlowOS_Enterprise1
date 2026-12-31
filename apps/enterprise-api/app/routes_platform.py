"""Protected Enterprise V4 Research Proxy & Research Reports Center (Strictly MFA + RBAC + Audit)."""
from __future__ import annotations

import json
from pathlib import Path
import re
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from .config import EnterpriseSettings, V4_RELEASE_TARGET, immutable_governance
from .db import EnterpriseDB
from .deps import SessionContext, require_csrf, require_permission
from .security import record_audit_event
from .v4_proxy import V4BackendClient

_SAFE_REPORT_REL_RE = re.compile(r"^[A-Za-z0-9_\-/]+\.(md|json)$")


def _list_safe_reports(reports_root: Path) -> list[dict[str, Any]]:
    if not reports_root.is_dir():
        return []
    out: list[dict[str, Any]] = []
    for p in sorted(reports_root.rglob("*")):
        if not p.is_file() or p.suffix.lower() not in (".md", ".json"):
            continue
        rel = p.relative_to(reports_root).as_posix()
        # Exclude any private raw data or sealed outcome file patterns
        low = rel.lower()
        if any(bad in low for bad in ("secret", "credential", ".env", "sealed_outcome", "raw_prediction")):
            continue
        phase_tag = "general"
        for part in rel.split("/"):
            if part.startswith("phase") and part.endswith("_reports"):
                phase_tag = part.replace("_reports", "").upper()
        if phase_tag == "general" and p.name.upper().startswith("PHASE"):
            phase_tag = p.name.split("_")[0].upper()
        out.append({"id": rel, "title": p.name, "phase": phase_tag, "format": p.suffix.lstrip(".").upper(), "size_bytes": p.stat().st_size})
    return out


def build_platform_router() -> APIRouter:
    router = APIRouter(prefix="/api/enterprise", tags=["Protected V4 & Reports"])

    @router.get("/public/status")
    def public_system_status(request: Request) -> dict[str, Any]:
        """Minimal public status (ZERO internal paths, tokens, datasets, or model weights)."""
        v4: V4BackendClient = request.app.state.v4_client
        db: EnterpriseDB = request.app.state.db
        db_ok = bool(db.health_check()["ok"])
        v4_probe = v4.probe_livez()
        return {
            "platform": "FlowOS Enterprise",
            "release_target": V4_RELEASE_TARGET,
            "enterprise_api": "operational" if db_ok else "degraded",
            "ml_research_backend": "operational" if v4_probe["reachable"] else "offline",
            "public_deployment_allowed": False,
            "governance_policy": "SHADOW_ONLY",
        }

    # --- Strictly forbidden governance routes (explicitly prove server denies even platform_admin) ---
    @router.post("/v4/models/promote")
    def forbidden_promote(_ctx: SessionContext = Depends(require_permission("models:promote_production"))) -> dict[str, Any]:
        raise HTTPException(status_code=403, detail="GOVERNANCE_LOCKED")

    @router.post("/v4/trading/execute")
    def forbidden_trade(_ctx: SessionContext = Depends(require_permission("trading:execute_order"))) -> dict[str, Any]:
        raise HTTPException(status_code=403, detail="GOVERNANCE_LOCKED")

    @router.get("/v4/prospective/outcomes")
    def forbidden_outcomes(_ctx: SessionContext = Depends(require_permission("prospective:inspect_sealed_outcomes"))) -> dict[str, Any]:
        raise HTTPException(status_code=403, detail="GOVERNANCE_LOCKED")

    # --- Read-only & Research Inference Proxies ---
    @router.get("/v4/overview")
    def v4_overview(request: Request, ctx: SessionContext = Depends(require_permission("workspace:read"))) -> dict[str, Any]:
        v4: V4BackendClient = request.app.state.v4_client
        health = v4.forward(method="GET", route="/api/v4/health", scope="read")
        readiness = v4.forward(method="GET", route="/api/v4/readiness", scope="read")
        prosp = v4.forward(method="GET", route="/api/v4/prospective/status", scope="read")
        acceptance: dict[str, Any] | None = None
        if "mlops:read" in ctx.permissions or "risk:read" in ctx.permissions:
            try:
                acceptance = v4.forward(method="GET", route="/api/v4/ops/acceptance", scope="ops")
            except HTTPException:
                acceptance = None
        return {"health": health, "readiness": readiness, "prospective": prosp, "acceptance": acceptance, "governance": immutable_governance()}

    def _proxy_get(path: str, route: str, perm: str, scope: str):
        @router.get(path)
        def _handler(request: Request, ctx: SessionContext = Depends(require_permission(perm))) -> dict[str, Any]:
            v4: V4BackendClient = request.app.state.v4_client
            params = dict(request.query_params)
            return v4.forward(method="GET", route=route, scope=scope, params=params or None)
        return _handler

    _proxy_get("/v4/health", "/api/v4/health", "workspace:read", "read")
    _proxy_get("/v4/readiness", "/api/v4/readiness", "workspace:read", "read")
    _proxy_get("/v4/version", "/api/v4/version", "workspace:read", "read")
    _proxy_get("/v4/governance", "/api/v4/governance", "workspace:read", "read")
    _proxy_get("/v4/models", "/api/v4/models", "models:read", "read")
    _proxy_get("/v4/model-versions", "/api/v4/model-versions", "models:read", "read")
    _proxy_get("/v4/model-cards", "/api/v4/model-cards", "models:read", "read")
    _proxy_get("/v4/models/compare", "/api/v4/models/compare", "models:read", "read")
    _proxy_get("/v4/experiments", "/api/v4/experiments", "experiments:read", "read")
    _proxy_get("/v4/research-metrics", "/api/v4/research-metrics", "research:read", "read")
    _proxy_get("/v4/datasets", "/api/v4/datasets", "data:read", "read")
    _proxy_get("/v4/feature-schemas", "/api/v4/feature-schemas", "models:read", "read")
    _proxy_get("/v4/data-quality", "/api/v4/data-quality", "data:read", "read")
    _proxy_get("/v4/prospective/status", "/api/v4/prospective/status", "validation:read", "read")
    _proxy_get("/v4/telemetry", "/api/v4/telemetry", "mlops:read", "ops")
    _proxy_get("/v4/audit/status", "/api/v4/audit/status", "risk:read", "ops")
    _proxy_get("/v4/ops/overview", "/api/v4/ops/overview", "mlops:read", "ops")
    _proxy_get("/v4/ops/drift", "/api/v4/ops/drift", "mlops:read", "ops")
    _proxy_get("/v4/ops/incidents", "/api/v4/ops/incidents", "mlops:read", "ops")
    _proxy_get("/v4/ops/backups", "/api/v4/ops/backups", "mlops:read", "ops")
    _proxy_get("/v4/ops/retraining-governance", "/api/v4/ops/retraining-governance", "risk:read", "ops")
    _proxy_get("/v4/ops/pit-readiness", "/api/v4/ops/pit-readiness", "data:read", "ops")
    _proxy_get("/v4/ops/pipeline-recovery", "/api/v4/ops/pipeline-recovery", "mlops:read", "ops")
    _proxy_get("/v4/ops/deployment-readiness", "/api/v4/ops/deployment-readiness", "mlops:read", "ops")
    _proxy_get("/v4/ops/acceptance", "/api/v4/ops/acceptance", "risk:read", "ops")

    @router.post("/v4/research/predict")
    async def v4_predict(request: Request, ctx: SessionContext = Depends(require_permission("models:infer"))) -> dict[str, Any]:
        require_csrf(request, ctx)
        body = await request.json()
        v4: V4BackendClient = request.app.state.v4_client
        db: EnterpriseDB = request.app.state.db
        res = v4.forward(method="POST", route="/api/v4/research/predict", scope="infer", json_body=body)
        record_audit_event(db, action="v4:predict", resource=str(body.get("model_id", "")), outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email, org_id=ctx.active_org_id)
        return res

    @router.post("/v4/research/predict-batch")
    async def v4_predict_batch(request: Request, ctx: SessionContext = Depends(require_permission("models:infer"))) -> dict[str, Any]:
        require_csrf(request, ctx)
        body = await request.json()
        v4: V4BackendClient = request.app.state.v4_client
        db: EnterpriseDB = request.app.state.db
        res = v4.forward(method="POST", route="/api/v4/research/predict-batch", scope="infer", json_body=body)
        record_audit_event(db, action="v4:predict_batch", resource=str(body.get("model_id", "")), outcome="success", actor_user_id=ctx.user_id, actor_email=ctx.email, org_id=ctx.active_org_id, details={"rows": len(body.get("items") or [])})
        return res

    @router.get("/reports")
    def list_reports(
        request: Request,
        query: str | None = Query(default=None),
        phase: str | None = Query(default=None),
        ctx: SessionContext = Depends(require_permission("reports:read")),
    ) -> dict[str, Any]:
        settings: EnterpriseSettings = request.app.state.settings
        items = _list_safe_reports(settings.v4_reports_root)
        if query:
            ql = query.strip().lower()
            items = [it for it in items if ql in it["title"].lower() or ql in it["id"].lower()]
        if phase:
            pl = phase.strip().upper()
            items = [it for it in items if it["phase"] == pl]
        return {"items": items[:150], "total": len(items), "governance": immutable_governance()}

    @router.get("/reports/content")
    def get_report_content(
        request: Request,
        report_id: str = Query(..., min_length=3, max_length=240),
        ctx: SessionContext = Depends(require_permission("reports:read")),
    ) -> dict[str, Any]:
        if ".." in report_id or report_id.startswith("/") or not _SAFE_REPORT_REL_RE.fullmatch(report_id):
            raise HTTPException(status_code=400, detail="Invalid report identifier.")
        settings: EnterpriseSettings = request.app.state.settings
        target = (settings.v4_reports_root / report_id).resolve()
        if settings.v4_reports_root not in target.parents or not target.is_file():
            raise HTTPException(status_code=404, detail="Report not found.")
        low = report_id.lower()
        if any(bad in low for bad in ("secret", "credential", ".env", "sealed_outcome", "raw_prediction")):
            raise HTTPException(status_code=403, detail="Access to restricted file denied.")
        text = target.read_text(encoding="utf-8", errors="replace")[:200_000]
        return {"id": report_id, "title": target.name, "format": target.suffix.lstrip(".").upper(), "content": text, "governance": immutable_governance()}

    return router
