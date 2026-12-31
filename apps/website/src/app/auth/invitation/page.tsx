"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Callout, Input } from "@flowos/ui";
import { apiPost } from "@flowos/api-client";
import { useAuth } from "@flowos/auth";
import { AuthShell } from "@/components/AuthShell";

function InviteInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { session, refresh } = useAuth();
  const [token, setToken] = useState(params.get("token") ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const accept = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const res = await apiPost<{ role: string }>("/api/enterprise/invitations/accept", { token: token.trim() });
      await refresh();
      setOk(`Invitation accepted with role '${res.role}'.`);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Could not accept invitation.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Organization invitation" subtitle="You must sign in, verify your email, and pass MFA before accepting an invitation." activeStep={5}>
      <div className="space-y-4">
        {!session.authenticated && (
          <Callout tone="warning" title="Sign in required">
            <Link href="/auth/signin" className="font-semibold underline">Sign in</Link> or <Link href="/auth/signup" className="font-semibold underline">create an account</Link> with the invited email address first.
          </Callout>
        )}
        {err && <Callout tone="danger" title="Invitation error">{err}</Callout>}
        {ok ? (
          <div className="space-y-3">
            <Callout tone="success" title="Joined organization">{ok}</Callout>
            <Button className="w-full" onClick={() => router.push("/app")}>Open workspace</Button>
          </div>
        ) : (
          <form onSubmit={accept} className="space-y-3">
            <Input label="Invitation token" name="token" required value={token} onChange={(e) => setToken(e.target.value)} />
            <Button type="submit" className="w-full" disabled={busy || !session.authenticated}>
              {busy ? "Accepting…" : "Accept invitation"}
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}

export default function InvitationPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading invitation…</div>}>
      <InviteInner />
    </Suspense>
  );
}
