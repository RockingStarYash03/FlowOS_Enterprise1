"""Hardened Server-Side Read-Only/Infer Proxy to Existing FlowOS V4 Phase 30 Backend."""
from __future__ import annotations

import os
from typing import Any

from fastapi import HTTPException
import httpx

from .config import EnterpriseSettings, immutable_governance
from .security import redact_text


def _resolve_v4_token(scope: str) -> str | None:
    order = {
        "read": ("FLOWOS_V4_API_READ_TOKEN", "FLOWOS_V4_API_INFER_TOKEN", "FLOWOS_V4_API_OPS_TOKEN", "FLOWOS_V4_API_TOKEN"),
        "infer": ("FLOWOS_V4_API_INFER_TOKEN", "FLOWOS_V4_API_OPS_TOKEN", "FLOWOS_V4_API_TOKEN"),
        "ops": ("FLOWOS_V4_API_OPS_TOKEN", "FLOWOS_V4_API_TOKEN"),
    }[scope]
    for name in order:
        val = os.environ.get(name, "").strip()
        if len(val) >= 32:
            return val
    return None


def _verify_governance_locked(payload: Any) -> None:
    if not isinstance(payload, dict):
        return
    gov = payload.get("governance")
    if isinstance(gov, dict):
        if gov.get("policy") != "SHADOW_ONLY" or gov.get("production_eligible") is True or gov.get("live_weight", 0.0) != 0.0:
            raise HTTPException(status_code=502, detail="UPSTREAM_GOVERNANCE_LOCK_VIOLATION")
        if gov.get("pit_certified") is True or gov.get("auto_promote") is True:
            raise HTTPException(status_code=502, detail="UPSTREAM_GOVERNANCE_LOCK_VIOLATION")
    if payload.get("outcomes_exposed") is True:
        raise HTTPException(status_code=502, detail="UPSTREAM_SEALED_OUTCOME_VIOLATION")


class V4BackendClient:
    def __init__(self, settings: EnterpriseSettings) -> None:
        self.settings = settings

    def probe_livez(self) -> dict[str, Any]:
        try:
            with httpx.Client(trust_env=False, timeout=2.5) as hc:
                r = hc.get(f"{self.settings.v4_base_url}/livez")
                return {"reachable": r.status_code == 200, "status_code": r.status_code}
        except Exception:
            return {"reachable": False, "status_code": None}

    def forward(
        self,
        *,
        method: str,
        route: str,
        scope: str,
        params: dict[str, Any] | None = None,
        json_body: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        if not route.startswith("/api/v4/") or ".." in route:
            raise HTTPException(status_code=400, detail="Invalid upstream route")
        token = _resolve_v4_token(scope)
        if not token:
            raise HTTPException(
                status_code=503,
                detail=f"V4 backend token for scope '{scope}' is not configured on the enterprise server.",
            )
        url = f"{self.settings.v4_base_url}{route}"
        headers = {"Authorization": f"Bearer {token}", "Accept": "application/json"}
        last_exc: Exception | None = None
        for attempt in range(2 if method.upper() == "GET" else 1):
            try:
                with httpx.Client(trust_env=False, timeout=self.settings.v4_timeout_sec, follow_redirects=False) as hc:
                    resp = hc.request(method.upper(), url, params=params, json=json_body, headers=headers)
                if resp.status_code >= 500 and attempt == 0 and method.upper() == "GET":
                    continue
                if resp.status_code >= 400:
                    try:
                        err = resp.json()
                        msg = err.get("message") or err.get("detail") or f"Upstream HTTP {resp.status_code}"
                    except Exception:
                        msg = f"Upstream HTTP {resp.status_code}"
                    raise HTTPException(status_code=resp.status_code, detail=redact_text(str(msg)))
                data = resp.json()
                _verify_governance_locked(data)
                if isinstance(data, dict):
                    data.setdefault("enterprise_governance", immutable_governance())
                return data
            except HTTPException:
                raise
            except (httpx.ConnectError, httpx.TimeoutException) as exc:
                last_exc = exc
        raise HTTPException(
            status_code=503,
            detail=f"FlowOS V4 research backend is currently unavailable ({type(last_exc).__name__ if last_exc else 'offline'}).",
        )
