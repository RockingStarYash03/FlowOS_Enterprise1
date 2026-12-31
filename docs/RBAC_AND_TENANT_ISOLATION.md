# RBAC Matrix & Multi-Organization Tenant Isolation

## Eight Roles (`apps/enterprise-api/app/rbac.py`)

| Role | Key Allowed Capabilities | Explicitly Denied |
| :--- | :--- | :--- |
| `platform_admin` | All org/platform/admin/research/ops/infer/audit permissions | Promote models, trade, backfill, inspect sealed outcomes, self-certify PIT |
| `org_admin` | Org management, member approval, invitations, audit, research, infer, ops | Cross-org access + all forbidden governance actions |
| `ml_engineer` | Models, infer, experiments, data, risk, MLOps, validation, reports, watchlists | Org admin/invites/audit + forbidden governance |
| `quant_researcher` | Research, models, infer, experiments, data, risk, validation, reports, watchlists | MLOps/org admin/audit + forbidden governance |
| `data_engineer` | Data, MLOps, experiments, reports, saved views | Model inference/org admin + forbidden governance |
| `risk_analyst` | Research, models, risk, validation, reports, watchlists | Inference/org admin/MLOps + forbidden governance |
| `compliance_officer` | Models, risk, validation, reports, audit read | Inference/org mutations + forbidden governance |
| `enterprise_viewer` | Read-only workspace, research, models, reports | Mutations, inference, audit, org admin + forbidden governance |

## Tenant Isolation Controls

- Active `org_id` is stored server-side on the `sessions` record (`POST /api/enterprise/orgs/switch` rejects unauthorized target orgs with HTTP `403` and logs `org:switch_denied`).
- Member listing, invitations, role updates, watchlists, saved views, and non-admin audit queries filter strictly by `org_id`.
- `ASSIGNABLE_ROLES` prohibits organization admins from escalating any invited/updated user to `platform_admin`.
