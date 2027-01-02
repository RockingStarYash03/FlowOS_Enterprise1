"""Prediction Intelligence Enterprise Proxy & Org-Scoped Historical Replay History.

Strictly MFA + RBAC + CSRF protected. Zero V4 backend tokens leave the server.
History table is completely isolated from the official V4 prospective capture ledger.
"""
from __future__ import annotations

import json
import re
from typing import Any
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field

from .config import immutable_governance
from .db import EnterpriseDB, utc_now_iso
from .deps import SessionContext, require_csrf, require_permission
from .security import record_audit_event
from .v4_proxy import V4BackendClient

_TICKER_RE = re.compile(r"^[A-Z0-9.\-]{1,16}$")


class AnalyzeRequest(BaseModel):
    book: str = Field(..., pattern="^(russell|growth|value)$")
    ticker: str = Field(..., min_length=1, max_length=16)
    session_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    model_id: str = Field(..., min_length=1, max_length=200)
    version: str = Field(..., min_length=1, max_length=100)
    lookback_sessions: int = Field(default=60, ge=5, le=180)
    include_local_contributions: bool = True
    save_to_history: bool = True


class CompareModelItem(BaseModel):
    model_id: str = Field(..., min_length=1, max_length=200)
    version: str = Field(..., min_length=1, max_length=100)


class CompareRequest(BaseModel):
    book: str = Field(..., pattern="^(russell|growth|value)$")
    ticker: str = Field(..., min_length=1, max_length=16)
    session_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    models: list[CompareModelItem] = Field(..., min_length=2, max_length=6)


class BatchReplayRequest(BaseModel):
    book: str = Field(..., pattern="^(russell|growth|value)$")
    session_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    model_id: str = Field(..., min_length=1, max_length=200)
    version: str = Field(..., min_length=1, max_length=100)
    tickers: list[str] = Field(..., min_length=1, max_length=20)


def _clean_ticker(raw: str) -> str:
    t = raw.strip().upper()
    if not _TICKER_RE.fullmatch(t):
        raise HTTPException(status_code=422, detail=f"Invalid ticker symbol: {raw!r}")
    return t


def build_predictions_router() -> APIRouter:
    router = APIRouter(prefix="/api/enterprise/predictions", tags=["Prediction Intelligence"])

    @router.get("/models")
    def list_compatible_models(
        request: Request,
        book: str | None = Query(default=None),
        ctx: SessionContext = Depends(require_permission("models:read")),
    ) -> dict[str, Any]:
        v4: V4BackendClient = request.app.state.v4_client
        params = {"book": book.strip().lower()} if book else None
        return v4.forward(method="GET", route="/api/v4/research/compatible-models", scope="read", params=params)

    @router.get("/instruments")
    def list_instruments(
        request: Request,
        book: str = Query(default="russell", pattern="^(russell|growth|value)$"),
        query: str | None = Query(default=None, max_length=64),
        limit: int = Query(default=250, ge=1, le=500),
        ctx: SessionContext = Depends(require_permission("research:read")),
    ) -> dict[str, Any]:
        v4: V4BackendClient = request.app.state.v4_client
        params: dict[str, Any] = {"book": book, "limit": limit}
        if query and query.strip():
            params["query"] = query.strip()
        return v4.forward(method="GET", route="/api/v4/research/instruments", scope="read", params=params)

    @router.get("/dates")
    def list_dates(
        request: Request,
        book: str = Query(..., pattern="^(russell|growth|value)$"),
        ticker: str = Query(..., min_length=1, max_length=16),
        limit: int = Query(default=250, ge=1, le=1000),
        ctx: SessionContext = Depends(require_permission("research:read")),
    ) -> dict[str, Any]:
        t = _clean_ticker(ticker)
        v4: V4BackendClient = request.app.state.v4_client
        return v4.forward(
            method="GET",
            route="/api/v4/research/dates",
            scope="read",
            params={"book": book, "ticker": t, "limit": limit},
        )

    @router.get("/features")
    def preview_features(
        request: Request,
        book: str = Query(..., pattern="^(russell|growth|value)$"),
        ticker: str = Query(..., min_length=1, max_length=16),
        session_date: str = Query(..., pattern=r"^\d{4}-\d{2}-\d{2}$"),
        model_id: str = Query(..., min_length=1, max_length=200),
        version: str = Query(..., min_length=1, max_length=100),
        lookback_sessions: int = Query(default=60, ge=5, le=180),
        ctx: SessionContext = Depends(require_permission("research:read")),
    ) -> dict[str, Any]:
        t = _clean_ticker(ticker)
        v4: V4BackendClient = request.app.state.v4_client
        return v4.forward(
            method="GET",
            route="/api/v4/research/features",
            scope="read",
            params={
                "book": book,
                "ticker": t,
                "session_date": session_date,
                "model_id": model_id,
                "version": version,
                "lookback_sessions": lookback_sessions,
            },
        )

    @router.post("/analyze")
    def analyze_stock(
        body: AnalyzeRequest,
        request: Request,
        ctx: SessionContext = Depends(require_permission("models:infer")),
    ) -> dict[str, Any]:
        require_csrf(request, ctx)
        t = _clean_ticker(body.ticker)
        v4: V4BackendClient = request.app.state.v4_client
        db: EnterpriseDB = request.app.state.db

        payload = {
            "book": body.book,
            "ticker": t,
            "session_date": body.session_date,
            "model_id": body.model_id,
            "version": body.version,
            "lookback_sessions": body.lookback_sessions,
            "include_local_contributions": body.include_local_contributions,
        }
        res = v4.forward(method="POST", route="/api/v4/research/historical-predict", scope="infer", json_body=payload)

        history_id: str | None = None
        if body.save_to_history and ctx.active_org_id:
            history_id = f"prh_{uuid.uuid4().hex[:14]}"
            prov = res.get("provenance") or {}
            # Strip large OHLCV arrays before persisting history summary
            slim = {k: v for k, v in res.items() if k != "price_history"}
            with db.connect() as conn:
                conn.execute(
                    """
                    INSERT INTO prediction_research_history (
                        history_id, org_id, user_id, book, ticker, session_date,
                        model_id, model_version, model_family, artifact_sha256,
                        dataset_id, benchmark_etf, target_definition, horizon_sessions,
                        research_probability, raw_score, response_json, created_at_utc
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        history_id,
                        ctx.active_org_id,
                        ctx.user_id,
                        body.book,
                        t,
                        body.session_date,
                        str(res.get("model_id") or body.model_id),
                        str(res.get("model_version") or body.version),
                        str(res.get("model_family") or "unknown"),
                        res.get("artifact_sha256"),
                        prov.get("dataset_id"),
                        res.get("benchmark_etf"),
                        res.get("target_definition"),
                        int(res.get("horizon_sessions") or 20),
                        float(res.get("research_probability") or 0.0),
                        float(res.get("raw_score") or 0.0),
                        json.dumps(slim),
                        utc_now_iso(),
                    ),
                )
        record_audit_event(
            db,
            action="predictions:historical_analyze",
            resource=f"{body.book}:{t}@{body.session_date}",
            outcome="success",
            actor_user_id=ctx.user_id,
            actor_email=ctx.email,
            org_id=ctx.active_org_id,
            details={"model_id": body.model_id, "version": body.version, "history_id": history_id},
        )
        res["history_id"] = history_id
        return res

    @router.post("/compare")
    def compare_models(
        body: CompareRequest,
        request: Request,
        ctx: SessionContext = Depends(require_permission("models:infer")),
    ) -> dict[str, Any]:
        require_csrf(request, ctx)
        t = _clean_ticker(body.ticker)
        v4: V4BackendClient = request.app.state.v4_client
        db: EnterpriseDB = request.app.state.db
        res = v4.forward(
            method="POST",
            route="/api/v4/research/historical-compare",
            scope="infer",
            json_body={
                "book": body.book,
                "ticker": t,
                "session_date": body.session_date,
                "models": [m.model_dump() for m in body.models],
            },
        )
        record_audit_event(
            db,
            action="predictions:historical_compare",
            resource=f"{body.book}:{t}@{body.session_date}",
            outcome="success",
            actor_user_id=ctx.user_id,
            actor_email=ctx.email,
            org_id=ctx.active_org_id,
            details={"model_count": len(body.models)},
        )
        return res

    @router.post("/batch")
    def batch_replay(
        body: BatchReplayRequest,
        request: Request,
        ctx: SessionContext = Depends(require_permission("models:infer")),
    ) -> dict[str, Any]:
        require_csrf(request, ctx)
        clean_tickers = [_clean_ticker(t) for t in body.tickers]
        v4: V4BackendClient = request.app.state.v4_client
        db: EnterpriseDB = request.app.state.db
        res = v4.forward(
            method="POST",
            route="/api/v4/research/historical-batch",
            scope="infer",
            json_body={
                "book": body.book,
                "session_date": body.session_date,
                "model_id": body.model_id,
                "version": body.version,
                "tickers": clean_tickers,
            },
        )
        record_audit_event(
            db,
            action="predictions:historical_batch",
            resource=f"{body.book}@{body.session_date}",
            outcome="success",
            actor_user_id=ctx.user_id,
            actor_email=ctx.email,
            org_id=ctx.active_org_id,
            details={"model_id": body.model_id, "requested": len(clean_tickers)},
        )
        return res

    @router.get("/history")
    def list_history(
        request: Request,
        limit: int = Query(default=30, ge=1, le=100),
        ctx: SessionContext = Depends(require_permission("research:read")),
    ) -> dict[str, Any]:
        if not ctx.active_org_id:
            return {"items": [], "governance": immutable_governance()}
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            rows = conn.execute(
                """
                SELECT h.history_id, h.book, h.ticker, h.session_date, h.model_id, h.model_version,
                       h.model_family, h.artifact_sha256, h.dataset_id, h.benchmark_etf,
                       h.target_definition, h.horizon_sessions, h.research_probability,
                       h.raw_score, h.created_at_utc, u.full_name AS created_by_name
                FROM prediction_research_history h
                LEFT JOIN users u ON u.user_id = h.user_id
                WHERE h.org_id = ?
                ORDER BY h.created_at_utc DESC
                LIMIT ?
                """,
                (ctx.active_org_id, limit),
            ).fetchall()
        return {"items": [dict(r) for r in rows], "governance": immutable_governance()}

    @router.delete("/history/{history_id}")
    def delete_history(
        history_id: str,
        request: Request,
        ctx: SessionContext = Depends(require_permission("models:infer")),
    ) -> dict[str, Any]:
        require_csrf(request, ctx)
        db: EnterpriseDB = request.app.state.db
        with db.connect() as conn:
            cur = conn.execute(
                "DELETE FROM prediction_research_history WHERE history_id = ? AND org_id = ?",
                (history_id, ctx.active_org_id),
            )
            if cur.rowcount == 0:
                raise HTTPException(status_code=404, detail="History record not found in your organization.")
        return {"status": "DELETED", "history_id": history_id}

    return router
