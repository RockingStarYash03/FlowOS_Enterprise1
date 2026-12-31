/**
 * Shared immutable governance locks & domain types for FlowOS Enterprise.
 */
export type GovernanceLocks = {
  policy: "SHADOW_ONLY";
  production_eligible: false;
  selected_production_model: null;
  live_weight: 0.0;
  auto_promote: false;
  auto_retrain_enabled: false;
  pit_certified: false;
  public_deployment_allowed: false;
  trading_execution_enabled: false;
  outcomes_exposed: false;
  backfill_prohibited: true;
};

export const IMMUTABLE_GOVERNANCE: GovernanceLocks = {
  policy: "SHADOW_ONLY",
  production_eligible: false,
  selected_production_model: null,
  live_weight: 0.0,
  auto_promote: false,
  auto_retrain_enabled: false,
  pit_certified: false,
  public_deployment_allowed: false,
  trading_execution_enabled: false,
  outcomes_exposed: false,
  backfill_prohibited: true,
} as const;

export type EnterpriseRole =
  | "platform_admin"
  | "org_admin"
  | "ml_engineer"
  | "quant_researcher"
  | "data_engineer"
  | "risk_analyst"
  | "compliance_officer"
  | "enterprise_viewer";

export type MembershipStatus = "pending_approval" | "active" | "suspended" | "revoked";

export type UserProfile = {
  user_id: string;
  email: string;
  full_name: string;
  job_title: string;
  email_verified: boolean;
  mfa_enrolled: boolean;
  is_platform_admin: boolean;
  theme_preference: "light" | "dark";
  account_status: string;
  created_at_utc: string;
};

export type OrgMembership = {
  membership_id: string;
  org_id: string;
  org_slug: string;
  org_name: string;
  role: EnterpriseRole;
  status: MembershipStatus;
};

export type AuthSessionState = {
  authenticated: boolean;
  user: UserProfile | null;
  mfa_verified: boolean;
  mfa_method: string | null;
  csrf_token: string | null;
  active_org_id: string | null;
  active_membership: OrgMembership | null;
  memberships: OrgMembership[];
  permissions: string[];
  required_step:
    | "sign_in"
    | "verify_email"
    | "enroll_mfa"
    | "verify_mfa"
    | "access_pending"
    | "access_denied"
    | "ready";
  auth_mode: string;
  governance: GovernanceLocks;
};

export type ResearchBook = "growth" | "value" | "russell";
