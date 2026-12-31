"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Callout, Input } from "@flowos/ui";
import { apiPost, setCsrfToken } from "@flowos/api-client";
import { useAuth } from "@flowos/auth";
import { AuthShell } from "@/components/AuthShell";

export default function MfaRecoveryPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const res = await apiPost<{ csrf_token?: string }>("/api/enterprise/auth/mfa/recovery/verify", { code: code.trim() });
      if (res.csrf_token) setCsrfToken(res.csrf_token);
      const sess = await refresh();
      router.push(sess.required_step === "access_pending" ? "/auth/access-pending" : "/app");
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Invalid recovery code.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="MFA recovery code" subtitle="Each recovery code is single-use and audited immediately." activeStep={4}>
      <form onSubmit={onSubmit} className="space-y-4">
        {err && <Callout tone="danger" title="Recovery failed">{err}</Callout>}
        <Input label="Recovery code" name="code" required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="XXXX-XXXX-XXXX" />
        <Button type="submit" className="w-full" size="lg" disabled={busy}>
          {busy ? "Verifying…" : "Verify recovery code"}
        </Button>
        <p className="text-center text-xs">
          <Link href="/auth/mfa/challenge" className="font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
            Back to authenticator code
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
