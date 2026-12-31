"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Callout, Input } from "@flowos/ui";
import { apiPost } from "@flowos/api-client";
import { useAuth } from "@flowos/auth";
import { AuthShell } from "@/components/AuthShell";

function VerifyEmailInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { refresh } = useAuth();
  const [token, setToken] = useState(params.get("token") ?? "");
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const verify = async (tok: string) => {
    setBusy(true);
    setStatus("idle");
    try {
      await apiPost("/api/enterprise/auth/verify-email", { token: tok });
      await refresh();
      setStatus("ok");
      setMsg("Email confirmed. Proceed to mandatory MFA enrollment.");
    } catch (err) {
      setStatus("err");
      setMsg(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const q = params.get("token");
    if (q) {
      setToken(q);
      void verify(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthShell title="Verify your email" subtitle="Open the single-use verification link sent to the local mail sink, or paste the token below." activeStep={2}>
      <div className="space-y-4">
        <Callout tone="info" title="Local Testing Mail Sink">
          External SMTP is intentionally disabled in local mode. Open{" "}
          <Link href="/auth/dev-mailbox" className="font-semibold underline" style={{ color: "var(--fx-royal)" }}>
            /auth/dev-mailbox
          </Link>{" "}
          to retrieve your genuine single-use verification link.
        </Callout>
        {status === "ok" && <Callout tone="success" title="Email verified">{msg}</Callout>}
        {status === "err" && <Callout tone="danger" title="Could not verify">{msg}</Callout>}
        {status === "ok" ? (
          <Button className="w-full" size="lg" onClick={() => router.push("/auth/mfa/enroll")}>
            Continue to MFA enrollment
          </Button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verify(token);
            }}
            className="space-y-3"
          >
            <Input label="Verification token" name="token" value={token} onChange={(e) => setToken(e.target.value)} required />
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Verifying…" : "Verify email"}
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading verification…</div>}>
      <VerifyEmailInner />
    </Suspense>
  );
}
