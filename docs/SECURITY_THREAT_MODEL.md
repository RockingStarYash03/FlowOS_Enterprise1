# Security Threat Model & Verification

| Threat | Control Implemented | Verification |
| :--- | :--- | :--- |
| Credential stuffing / weak passwords | Argon2id (`t=2, m=64MiB, p=2`), 12+ char mixed-class policy, progressive lockout after 5 fails | `test_progressive_lockout_and_redaction` PASSED |
| MFA bypass / replay | Mandatory server-side `mfa_verified` gate, Fernet-encrypted TOTP secrets, `totp_last_step` replay reject (`409`), 10 single-use Argon2id recovery codes | `test_full_onboarding_mfa_and_workspace_lifecycle` PASSED |
| CSRF on state-changing routes | `X-FlowOS-CSRF` constant-time validation bound to session cookie | `test_csrf_cross_org_rbac_and_path_traversal` PASSED |
| Cross-organization data access | Tenant-scoped queries + server-verified `active_org_id` + `403` audit logging | `test_csrf_cross_org_rbac_and_path_traversal` PASSED |
| Privilege / governance escalation | Hard-denied `FORBIDDEN_GOVERNANCE_ACTIONS` even for `platform_admin` (`403 GOVERNANCE_LOCKED`) | `test_platform_admin_cannot_bypass_governance_locks` PASSED |
| Path traversal / restricted file read | Regex allow-list + `resolve().parents` check + sealed-outcome filename block | `test_csrf_cross_org_rbac_and_path_traversal` PASSED |
| SSRF / open redirect | Strict loopback URL validation + `safeRedirectPath()` unit tests | `tests/unit/enterprise.test.ts` PASSED |
| Dependency vulnerabilities | Upgraded `zod` `^3.25.0` → `^4.6.7` (`GHSA-mrhx-c7xc-m3w5` resolved) & `pip` `25.3` → `26.3.1` | `npm audit`: `0` vulns; Bandit: `0` HIGH/MED |
| Secret leakage | Zero secrets/tokens in browser or Git; regex scan & `redact_text` / `redact_dict` | Secret scan: `0` hits |

## Known Local Scope Limitations

- TLS termination, HSM/Vault key management, external SMTP, and reverse-proxy WAF are **not** deployed in local loopback research mode.
- Bandit reported `1 LOW` finding (informational) across 1,926 Python LOC (`0` Medium, `0` High).
