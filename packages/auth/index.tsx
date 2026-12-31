/**
 * Client-side auth state & mandatory MFA/Org gate context.
 * Server ALWAYS re-validates every session cookie, email_verified, mfa_verified, org status & RBAC permission.
 */
"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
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

export function AuthProvider({ children, onScopeChange }: { children: React.ReactNode; onScopeChange?: () => void }) {
  const [session, setSession] = useState<AuthSessionState>(EMPTY_SESSION);
  const [loading, setLoading] = useState(true);
  const scopeRef = useRef("");
  const applySession = useCallback((next:AuthSessionState) => {
    const key = JSON.stringify([next.user?.user_id,next.active_org_id,next.required_step,next.mfa_verified,next.permissions.slice().sort()]);
    if (scopeRef.current!==key) {
      scopeRef.current=key;
      bumpAuthEpoch();
      onScopeChange?.();
    }
    setCsrfToken(next.csrf_token ?? null);
    setSession(next);
  },[onScopeChange]);

  const refresh = useCallback(async () => {
    try {
      const data = await apiGet<AuthSessionState>("/api/enterprise/auth/me");
      applySession(data);
      return data;
    } catch {
      applySession(EMPTY_SESSION);
      return EMPTY_SESSION;
    } finally {
      setLoading(false);
    }
  }, [applySession]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await apiPost("/api/enterprise/auth/logout");
    } finally {
      bumpAuthEpoch();
      onScopeChange?.();
      applySession(EMPTY_SESSION);
    }
  }, [applySession,onScopeChange]);

  const switchOrg = useCallback(
    async (orgId: string) => {
      await apiPost("/api/enterprise/orgs/switch", { org_id: orgId });
      bumpAuthEpoch();
      onScopeChange?.();
      await refresh();
    },
    [refresh,onScopeChange]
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
