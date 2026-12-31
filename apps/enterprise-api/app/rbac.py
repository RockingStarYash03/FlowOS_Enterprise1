"""Authoritative Server-Side 8-Role RBAC Matrix & Non-Overridable Governance Denies."""
from __future__ import annotations

ALL_PERMISSIONS: tuple[str, ...] = (
    "workspace:read",
    "research:read",
    "models:read",
    "models:infer",
    "experiments:read",
    "data:read",
    "risk:read",
    "mlops:read",
    "validation:read",
    "reports:read",
    "reports:export",
    "watchlists:write",
    "views:write",
    "org:read",
    "org:manage",
    "org:invite",
    "org:members:manage",
    "audit:read",
    "platform:admin",
)

FORBIDDEN_GOVERNANCE_ACTIONS: frozenset[str] = frozenset(
    {
        "models:promote_production",
        "trading:execute_order",
        "prospective:inspect_sealed_outcomes",
        "prospective:backfill",
        "pit:self_certify",
    }
)

ROLE_PERMISSIONS: dict[str, frozenset[str]] = {
    "platform_admin": frozenset(ALL_PERMISSIONS),
    "org_admin": frozenset(
        {
            "workspace:read", "research:read", "models:read", "models:infer", "experiments:read",
            "data:read", "risk:read", "mlops:read", "validation:read", "reports:read", "reports:export",
            "watchlists:write", "views:write", "org:read", "org:manage", "org:invite", "org:members:manage", "audit:read",
        }
    ),
    "ml_engineer": frozenset(
        {
            "workspace:read", "research:read", "models:read", "models:infer", "experiments:read",
            "data:read", "risk:read", "mlops:read", "validation:read", "reports:read", "reports:export",
            "watchlists:write", "views:write", "org:read",
        }
    ),
    "quant_researcher": frozenset(
        {
            "workspace:read", "research:read", "models:read", "models:infer", "experiments:read",
            "data:read", "risk:read", "validation:read", "reports:read", "reports:export",
            "watchlists:write", "views:write", "org:read",
        }
    ),
    "data_engineer": frozenset(
        {
            "workspace:read", "data:read", "mlops:read", "experiments:read", "reports:read",
            "views:write", "org:read",
        }
    ),
    "risk_analyst": frozenset(
        {
            "workspace:read", "research:read", "models:read", "risk:read", "validation:read",
            "reports:read", "reports:export", "watchlists:write", "views:write", "org:read",
        }
    ),
    "compliance_officer": frozenset(
        {
            "workspace:read", "models:read", "risk:read", "validation:read", "reports:read",
            "reports:export", "audit:read", "org:read",
        }
    ),
    "enterprise_viewer": frozenset(
        {"workspace:read", "research:read", "models:read", "reports:read", "org:read"}
    ),
}

ASSIGNABLE_ORG_ROLES: frozenset[str] = frozenset(r for r in ROLE_PERMISSIONS if r != "platform_admin")


def permissions_for_role(role: str | None, *, is_platform_admin: bool = False) -> list[str]:
    if is_platform_admin:
        return sorted(ROLE_PERMISSIONS["platform_admin"])
    if not role:
        return []
    return sorted(ROLE_PERMISSIONS.get(role, frozenset()))


def is_governance_forbidden(permission: str) -> bool:
    return permission in FORBIDDEN_GOVERNANCE_ACTIONS
