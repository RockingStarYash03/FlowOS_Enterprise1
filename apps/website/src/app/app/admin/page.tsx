"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { KeyRound, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { Badge, Button, Callout, Card, Input } from "@flowos/ui";
import { apiDelete, apiGet, apiPatch, apiPost } from "@flowos/api-client";
import { useAuth } from "@flowos/auth";
import { ASSIGNABLE_ROLES } from "@flowos/permissions";
import { AppShell } from "@/components/AppShell";
import { ThemeToggle } from "@/components/ThemeToggle";

type TabId = "org" | "security" | "sessions" | "audit" | "profile";

function AdminInner() {
  const params = useSearchParams();
  const initialTab = (params.get("tab") as TabId) || "org";
  const [tab, setTab] = useState<TabId>(["org", "security", "sessions", "audit", "profile"].includes(initialTab) ? initialTab : "org");
  const { session, refresh } = useAuth();
  const orgId = session.active_org_id;

  const [newOrgName, setNewOrgName] = useState("");
  const [invEmail, setInvEmail] = useState("");
  const [invRole, setInvRole] = useState("quant_researcher");
  const [regenCodes, setRegenCodes] = useState<string[] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [profName, setProfName] = useState(session.user?.full_name ?? "");
  const [profTitle, setProfTitle] = useState(session.user?.job_title ?? "");

  const membersQ = useQuery({
    queryKey: ["org-members", orgId],
    queryFn: () => apiGet<{ items: Record<string, unknown>[] }>(`/api/enterprise/orgs/${orgId}/members`),
    enabled: Boolean(orgId) && tab === "org" && session.permissions.includes("org:read"),
  });
  const secQ = useQuery({
    queryKey: ["security-summary"],
    queryFn: () => apiGet<{ mfa_enrolled: boolean; unused_recovery_codes: number; passkeys: unknown[] }>("/api/enterprise/auth/security-summary"),
    enabled: tab === "security",
  });
  const sessionsQ = useQuery({
    queryKey: ["auth-sessions"],
    queryFn: () => apiGet<{ items: Record<string, unknown>[] }>("/api/enterprise/auth/sessions"),
    enabled: tab === "sessions",
  });
  const auditQ = useQuery({
    queryKey: ["audit-events", orgId],
    queryFn: () => apiGet<{ items: Record<string, unknown>[] }>("/api/enterprise/audit-events"),
    enabled: tab === "audit" && session.permissions.includes("audit:read"),
  });

  const updateMember = useMutation({
    mutationFn: ({ id, status, role }: { id: string; status?: string; role?: string }) =>
      apiPatch(`/api/enterprise/orgs/${orgId}/members/${id}`, { status, role }),
    onSuccess: () => {
      setMsg("Member updated.");
      setErr(null);
      void membersQ.refetch();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : "Update failed."),
  });

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;
    setErr(null);
    try {
      await apiPost(`/api/enterprise/orgs/${orgId}/invitations`, { email: invEmail, role: invRole });
      setInvEmail("");
      setMsg("Invitation created in local mail sink (/auth/dev-mailbox).");
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Invite failed.");
    }
  };

  const createOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    try {
      await apiPost("/api/enterprise/orgs", { name: newOrgName });
      setNewOrgName("");
      setMsg("New organization created.");
      await refresh();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Org creation denied.");
    }
  };

  const regenerate = async () => {
    setErr(null);
    try {
      const res = await apiPost<{ recovery_codes: string[] }>("/api/enterprise/auth/mfa/recovery/regenerate");
      setRegenCodes(res.recovery_codes);
      void secQ.refetch();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to regenerate codes.");
    }
  };

  const revokeSes = async (sid: string) => {
    setErr(null);
    try {
      await apiDelete(`/api/enterprise/auth/sessions/${sid}`);
      setMsg("Session revoked.");
      void sessionsQ.refetch();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Revoke failed.");
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    try {
      await apiPatch("/api/enterprise/auth/profile", { full_name: profName, job_title: profTitle });
      setMsg("Profile saved.");
      await refresh();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Profile update failed.");
    }
  };

  return (
    <AppShell title="Enterprise Administration" subtitle="Organization memberships, RBAC invitations, MFA security controls, active sessions, and audit history.">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["org", "Organization & RBAC"],
            ["security", "Account Security & MFA"],
            ["sessions", "Active Sessions"],
            ["audit", "Security Audit Log"],
            ["profile", "Profile & Appearance"],
          ] as [TabId, string][]
        ).map(([id, label]) => (
          <Button key={id} variant={tab === id ? "primary" : "secondary"} size="sm" onClick={() => { setTab(id); setMsg(null); setErr(null); }}>
            {label}
          </Button>
        ))}
      </div>

      {msg && <Callout tone="success" title="Updated">{msg}</Callout>}
      {err && <Callout tone="danger" title="Action denied or failed">{err}</Callout>}

      {tab === "org" && (
        <div className="space-y-6">
          {session.permissions.includes("org:invite") && (
            <Card className="space-y-4">
              <h2 className="text-base font-bold flex items-center gap-2" style={{ color: "var(--fx-heading)" }}>
                <UserPlus className="h-4 w-4 text-[#2459D9]" /> Invite Member
              </h2>
              <form onSubmit={invite} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input label="Email" type="email" required value={invEmail} onChange={(e) => setInvEmail(e.target.value)} />
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="inv-role" className="text-xs font-semibold" style={{ color: "var(--fx-heading)" }}>Role</label>
                  <select id="inv-role" value={invRole} onChange={(e) => setInvRole(e.target.value)} className="rounded-xl border px-3 py-2.5 text-sm" style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)" }}>
                    {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="flex items-end"><Button type="submit" className="w-full">Send Local Invite</Button></div>
              </form>
            </Card>
          )}

          {session.user?.is_platform_admin && (
            <Card className="space-y-3">
              <h2 className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>Create Organization (Platform Admin)</h2>
              <form onSubmit={createOrg} className="flex flex-col gap-3 sm:flex-row">
                <div className="flex-1"><Input aria-label="Organization name" placeholder="e.g. Quantitative Risk Desk" value={newOrgName} onChange={(e) => setNewOrgName(e.target.value)} required /></div>
                <Button type="submit">Create Org</Button>
              </form>
            </Card>
          )}

          <Card className="space-y-3">
            <h2 className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>Organization Memberships</h2>
            {!session.permissions.includes("org:read") ? (
              <p className="text-xs" style={{ color: "var(--fx-muted)" }}>Your role does not include `org:read` membership visibility.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--fx-border)" }}>
                <table className="w-full text-left text-xs">
                  <thead style={{ background: "var(--fx-surface-subtle)", color: "var(--fx-heading)" }}>
                    <tr>
                      <th className="px-3 py-2.5 font-bold">User</th>
                      <th className="px-3 py-2.5 font-bold">Role</th>
                      <th className="px-3 py-2.5 font-bold">Status</th>
                      <th className="px-3 py-2.5 font-bold">MFA</th>
                      <th className="px-3 py-2.5 font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--fx-border)" }}>
                    {(membersQ.data?.items ?? []).map((m) => (
                      <tr key={String(m.membership_id)}>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold" style={{ color: "var(--fx-heading)" }}>{String(m.full_name)}</div>
                          <div className="text-[11px]" style={{ color: "var(--fx-muted)" }}>{String(m.email)}</div>
                        </td>
                        <td className="px-3 py-2.5"><Badge tone="blue">{String(m.role)}</Badge></td>
                        <td className="px-3 py-2.5"><Badge tone={m.status === "active" ? "success" : "warning"}>{String(m.status)}</Badge></td>
                        <td className="px-3 py-2.5">{m.mfa_enrolled ? "Enrolled" : "Pending"}</td>
                        <td className="px-3 py-2.5">
                          {session.permissions.includes("org:members:manage") && m.status === "pending_approval" && (
                            <Button size="sm" onClick={() => updateMember.mutate({ id: String(m.membership_id), status: "active" })}>Approve</Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "security" && (
        <Card className="space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2" style={{ color: "var(--fx-heading)" }}>
            <ShieldCheck className="h-4 w-4 text-[#0AB7BA]" /> Account Security & MFA
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
            <div className="rounded-xl border p-4" style={{ borderColor: "var(--fx-border)" }}>
              <div className="text-xs" style={{ color: "var(--fx-muted)" }}>TOTP Authenticator</div>
              <div className="mt-1 font-bold">{secQ.data?.mfa_enrolled ? "Active" : "Not enrolled"}</div>
            </div>
            <div className="rounded-xl border p-4" style={{ borderColor: "var(--fx-border)" }}>
              <div className="text-xs" style={{ color: "var(--fx-muted)" }}>Unused Recovery Codes</div>
              <div className="mt-1 font-bold">{secQ.data?.unused_recovery_codes ?? "—"}</div>
            </div>
            <div className="rounded-xl border p-4" style={{ borderColor: "var(--fx-border)" }}>
              <div className="text-xs" style={{ color: "var(--fx-muted)" }}>Registered Passkeys</div>
              <div className="mt-1 font-bold">{secQ.data?.passkeys?.length ?? 0}</div>
            </div>
          </div>
          <Button variant="secondary" onClick={() => void regenerate()}>
            <KeyRound className="h-4 w-4" /> Regenerate 10 recovery codes
          </Button>
          {regenCodes && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-xl border p-3 font-mono text-xs font-bold" style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)" }}>
              {regenCodes.map((c) => <div key={c} className="text-center">{c}</div>)}
            </div>
          )}
        </Card>
      )}

      {tab === "sessions" && (
        <Card className="space-y-3">
          <h2 className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>Active & Recent Sessions</h2>
          <div className="space-y-2">
            {(sessionsQ.data?.items ?? []).map((s) => (
              <div key={String(s.session_id)} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-xs" style={{ borderColor: "var(--fx-border)" }}>
                <div>
                  <div className="flex items-center gap-2 font-mono font-semibold" style={{ color: "var(--fx-heading)" }}>
                    <span>{String(s.session_id)}</span>
                    {Boolean(s.current) && <Badge tone="aqua">current</Badge>}
                    {Boolean(s.revoked_at_utc) && <Badge tone="danger">revoked</Badge>}
                  </div>
                  <div style={{ color: "var(--fx-muted)" }}>
                    MFA: {String(s.mfa_method ?? "none")} · Last seen: {String(s.last_seen_at_utc)}
                  </div>
                </div>
                {!s.revoked_at_utc && !s.current && (
                  <Button variant="danger" size="sm" onClick={() => void revokeSes(String(s.session_id))}>
                    <Trash2 className="h-3.5 w-3.5" /> Revoke
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "audit" && (
        <Card className="space-y-3">
          <h2 className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>Security Audit Events</h2>
          {!session.permissions.includes("audit:read") ? (
            <p className="text-xs" style={{ color: "var(--fx-muted)" }}>Your role does not include `audit:read` access.</p>
          ) : (
            <div className="max-h-96 overflow-auto rounded-xl border" style={{ borderColor: "var(--fx-border)" }}>
              <table className="w-full text-left text-xs">
                <thead style={{ background: "var(--fx-surface-subtle)", color: "var(--fx-heading)" }}>
                  <tr>
                    <th className="px-3 py-2 font-bold">Time (UTC)</th>
                    <th className="px-3 py-2 font-bold">Action</th>
                    <th className="px-3 py-2 font-bold">Outcome</th>
                    <th className="px-3 py-2 font-bold">Actor</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--fx-border)" }}>
                  {(auditQ.data?.items ?? []).map((e) => (
                    <tr key={String(e.event_id)}>
                      <td className="px-3 py-2 font-mono whitespace-nowrap">{String(e.created_at_utc).slice(0, 19)}</td>
                      <td className="px-3 py-2 font-mono font-semibold">{String(e.action)}</td>
                      <td className="px-3 py-2"><Badge tone={e.outcome === "success" ? "success" : "danger"}>{String(e.outcome)}</Badge></td>
                      <td className="px-3 py-2">{String(e.actor_email ?? "system")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === "profile" && (
        <Card className="space-y-5 max-w-xl">
          <h2 className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>Personal Profile & Appearance</h2>
          <form onSubmit={saveProfile} className="space-y-4">
            <Input label="Full name" value={profName} onChange={(e) => setProfName(e.target.value)} required />
            <Input label="Job title" value={profTitle} onChange={(e) => setProfTitle(e.target.value)} />
            <Button type="submit">Save Profile</Button>
          </form>
          <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: "var(--fx-border)" }}>
            <div>
              <div className="text-sm font-semibold" style={{ color: "var(--fx-heading)" }}>Theme Preference</div>
              <div className="text-xs" style={{ color: "var(--fx-muted)" }}>Bright FlowOS Spectrum is the default experience.</div>
            </div>
            <ThemeToggle onPersist={(t) => void apiPatch("/api/enterprise/auth/profile", { theme_preference: t }).catch(() => {})} />
          </div>
        </Card>
      )}
    </AppShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading enterprise administration…</div>}>
      <AdminInner />
    </Suspense>
  );
}
