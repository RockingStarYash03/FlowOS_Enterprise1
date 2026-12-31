/**
 * Client-side auth state & mandatory MFA/Org gate context.
 * Server ALWAYS re-validates every session cookie, email_verified, mfa_verified, org status & RBAC permission.
 */
"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { AuthSessionState } from "@flowos/shared-types";
import { IMMUTABLE_GOVERNANCE } from "@flowos/shared-types";
import { apiGet, apiPost, bumpAuthEpoch, setCsrfToken } from "@flowos/api-client";

const EMPTY_SESSION: AuthSessionState = {
  authenticated: false,
  user: null,
  mfa_verified: false,
  mfa_method: null,
  csrf_token: null,
  active_org_id: null,
  active_membership: null,
  memberships: [],
  permissions: [],
  required_step: "sign_in",
  auth_mode: "local_identity",
  governance: IMMUTABLE_GOVERNANCE,
};

type AuthContextValue = {
  session: AuthSessionState;
  loading: boolean;
  refresh: () => Promise<AuthSessionState>;
  logout: () => Promise<void>;
  switchOrg: (orgId: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue>({
  session: EMPTY_SESSION,
  loading: true,
  refresh: async () => EMPTY_SESSION,
  logout: async () => {},
  switchOrg: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSessionState>(EMPTY_SESSION);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await apiGet<AuthSessionState>("/api/enterprise/auth/me");
      setCsrfToken(data.csrf_token ?? null);
      setSession(data);
      return data;
    } catch {
      setCsrfToken(null);
      setSession(EMPTY_SESSION);
      return EMPTY_SESSION;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await apiPost("/api/enterprise/auth/logout");
    } finally {
      bumpAuthEpoch();
      setCsrfToken(null);
      setSession(EMPTY_SESSION);
    }
  }, []);

  const switchOrg = useCallback(
    async (orgId: string) => {
      await apiPost("/api/enterprise/orgs/switch", { org_id: orgId });
      bumpAuthEpoch();
      await refresh();
    },
    [refresh]
  );

  return (
    <AuthContext.Provider value={{ session, loading, refresh, logout, switchOrg }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
