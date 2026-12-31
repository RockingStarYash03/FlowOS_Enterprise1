import test from "node:test";
import assert from "node:assert/strict";
import {
  ASSIGNABLE_ROLES,
  FORBIDDEN_GOVERNANCE_ACTIONS,
  ROLE_PERMISSIONS,
  hasPermission,
} from "../../packages/permissions/index.ts";
import { IMMUTABLE_GOVERNANCE } from "../../packages/shared-types/index.ts";
import { passwordSchema, safeRedirectPath, watchlistSchema } from "../../packages/validation/index.ts";

test("immutable governance locks remain strictly enforced", () => {
  assert.equal(IMMUTABLE_GOVERNANCE.policy, "SHADOW_ONLY");
  assert.equal(IMMUTABLE_GOVERNANCE.production_eligible, false);
  assert.equal(IMMUTABLE_GOVERNANCE.selected_production_model, null);
  assert.equal(IMMUTABLE_GOVERNANCE.live_weight, 0.0);
  assert.equal(IMMUTABLE_GOVERNANCE.auto_promote, false);
  assert.equal(IMMUTABLE_GOVERNANCE.pit_certified, false);
  assert.equal(IMMUTABLE_GOVERNANCE.trading_execution_enabled, false);
  assert.equal(IMMUTABLE_GOVERNANCE.outcomes_exposed, false);
  assert.equal(IMMUTABLE_GOVERNANCE.backfill_prohibited, true);
});

test("no role including platform_admin contains forbidden governance actions", () => {
  for (const [role, perms] of Object.entries(ROLE_PERMISSIONS)) {
    for (const forbidden of FORBIDDEN_GOVERNANCE_ACTIONS) {
      assert.equal(
        (perms as readonly string[]).includes(forbidden),
        false,
        `Role ${role} must never grant ${forbidden}`
      );
    }
  }
});

test("assignable org roles exclude platform_admin escalation", () => {
  assert.equal((ASSIGNABLE_ROLES as readonly string[]).includes("platform_admin"), false);
  assert.equal(hasPermission(ROLE_PERMISSIONS.enterprise_viewer, "models:infer"), false);
  assert.equal(hasPermission(ROLE_PERMISSIONS.quant_researcher, "models:infer"), true);
  assert.equal(hasPermission(ROLE_PERMISSIONS.compliance_officer, "audit:read"), true);
});

test("password policy enforces strong complexity", () => {
  assert.equal(passwordSchema.safeParse("short").success, false);
  assert.equal(passwordSchema.safeParse("alllowercase123!").success, false);
  assert.equal(passwordSchema.safeParse("StrongPass!2026").success, true);
});

test("safeRedirectPath blocks open redirects", () => {
  assert.equal(safeRedirectPath("https://evil.example"), "/app");
  assert.equal(safeRedirectPath("//evil.example/path"), "/app");
  assert.equal(safeRedirectPath("/\\evil"), "/app");
  assert.equal(safeRedirectPath("/app/studio"), "/app/studio");
});

test("watchlist schema validates tickers cleanly", () => {
  assert.equal(watchlistSchema.safeParse({ name: "Core", book: "russell", tickers: ["IWM", "VTI"] }).success, true);
  assert.equal(watchlistSchema.safeParse({ name: "Bad", book: "russell", tickers: ["../DROP"] }).success, false);
});
