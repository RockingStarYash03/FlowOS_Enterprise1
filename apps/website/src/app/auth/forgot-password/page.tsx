"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button, Callout, Input } from "@flowos/ui";
import { apiPost } from "@flowos/api-client";
import { AuthShell } from "@/components/AuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      await apiPost("/api/enterprise/auth/forgot-password", { email });
      setSent(true);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Forgot password" subtitle="Request a single-use password reset link (valid 1 hour).">
      {sent ? (
        <div className="space-y-4">
          <Callout tone="success" title="Reset link issued (if account exists)">
            To prevent account enumeration, the same message is returned for all emails. Retrieve local test emails at{" "}
            <Link href="/auth/dev-mailbox" className="font-semibold underline">
              /auth/dev-mailbox
            </Link>
            .
          </Callout>
          <Link href="/auth/signin">
            <Button variant="secondary" className="w-full">
              Back to sign in
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          {err && <Callout tone="danger" title="Error">{err}</Callout>}
          <Input label="Work email" name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </Button>
          <p className="text-center text-xs" style={{ color: "var(--fx-muted)" }}>
            <Link href="/auth/signin" className="font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
