/**
 * Client-side mirror of server-enforced FlowOS Enterprise 8-role RBAC matrix.
 * NOTE: Server (apps/enterprise-api/app/rbac.py) is ALWAYS the authoritative enforcer.
 * Platform Administrators do NOT receive model promotion or sealed-outcome permissions.
 */
import type { EnterpriseRole } from "@flowos/shared-types";

export const PERMISSIONS = [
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
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Explicitly forbidden for EVERY role including platform_admin */
export const FORBIDDEN_GOVERNANCE_ACTIONS = [
  "models:promote_production",
  "trading:execute_order",
  "prospective:inspect_sealed_outcomes",
  "prospective:backfill",
  "pit:self_certify",
] as const;

export const ROLE_LABELS: Record<EnterpriseRole, string> = {
  platform_admin: "Platform Administrator",
  org_admin: "Organization Administrator",
  ml_engineer: "ML Engineer",
  quant_researcher: "Quantitative Researcher",
  data_engineer: "Data Engineer",
  risk_analyst: "Risk Analyst",
  compliance_officer: "Compliance Officer",
  enterprise_viewer: "Enterprise Viewer",
};

export const ROLE_PERMISSIONS: Record<EnterpriseRole, readonly Permission[]> = {
  platform_admin: [...PERMISSIONS],
  org_admin: [
    "workspace:read", "research:read", "models:read", "models:infer", "experiments:read",
    "data:read", "risk:read", "mlops:read", "validation:read", "reports:read", "reports:export",
    "watchlists:write", "views:write", "org:read", "org:manage", "org:invite", "org:members:manage", "audit:read",
  ],
  ml_engineer: [
    "workspace:read", "research:read", "models:read", "models:infer", "experiments:read",
    "data:read", "risk:read", "mlops:read", "validation:read", "reports:read", "reports:export",
    "watchlists:write", "views:write", "org:read",
  ],
  quant_researcher: [
    "workspace:read", "research:read", "models:read", "models:infer", "experiments:read",
    "data:read", "risk:read", "validation:read", "reports:read", "reports:export",
    "watchlists:write", "views:write", "org:read",
  ],
  data_engineer: [
    "workspace:read", "data:read", "mlops:read", "experiments:read", "reports:read",
    "views:write", "org:read",
  ],
  risk_analyst: [
    "workspace:read", "research:read", "models:read", "risk:read", "validation:read",
    "reports:read", "reports:export", "watchlists:write", "views:write", "org:read",
  ],
  compliance_officer: [
    "workspace:read", "models:read", "risk:read", "validation:read", "reports:read",
    "reports:export", "audit:read", "org:read",
  ],
  enterprise_viewer: [
    "workspace:read", "research:read", "models:read", "reports:read", "org:read",
  ],
};

export const ASSIGNABLE_ROLES: readonly EnterpriseRole[] = [
  "org_admin",
  "ml_engineer",
  "quant_researcher",
  "data_engineer",
  "risk_analyst",
  "compliance_officer",
  "enterprise_viewer",
] as const;

export function hasPermission(permissions: readonly string[], required: Permission): boolean {
  return permissions.includes(required);
}
