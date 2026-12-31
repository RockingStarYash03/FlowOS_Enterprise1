"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button, Callout, Input } from "@flowos/ui";
import { apiPost } from "@flowos/api-client";
import { AuthShell } from "@/components/AuthShell";

function ResetInner() {
  const params = useSearchParams();
  const [token, setToken] = useState(params.get("token") ?? "");
  const [pw, setPw] = useState("");
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      await apiPost("/api/enterprise/auth/reset-password", { token, new_password: pw });
      setDone(true);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Password reset failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Reset password" subtitle="Completing a reset automatically revokes all previous sessions.">
      {done ? (
        <div className="space-y-4">
          <Callout tone="success" title="Password updated">
            All prior sessions were revoked. Sign in again with your new password and MFA code.
          </Callout>
          <Link href="/auth/signin">
            <Button className="w-full">Go to sign in</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {err && <Callout tone="danger" title="Reset failed">{err}</Callout>}
          <Input label="Reset token" name="token" required value={token} onChange={(e) => setToken(e.target.value)} />
          <Input label="New password (12+ chars, mixed classes)" name="new_password" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Updating…" : "Set new password"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading reset form…</div>}>
      <ResetInner />
    </Suspense>
  );
}
