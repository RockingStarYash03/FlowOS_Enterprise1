"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Callout, Input } from "@flowos/ui";
import { apiPost } from "@flowos/api-client";
import { useAuth } from "@flowos/auth";
import { loginSchema } from "@flowos/validation";
import { AuthShell } from "@/components/AuthShell";

function routeForStep(step: string): string {
  if (step === "verify_email") return "/auth/verify-email";
  if (step === "enroll_mfa") return "/auth/mfa/enroll";
  if (step === "verify_mfa") return "/auth/mfa/challenge";
  if (step === "access_pending") return "/auth/access-pending";
  if (step === "access_denied") return "/auth/access-denied";
  return "/app";
}

export default function SigninPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setServerErr(null);
    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? "form");
        if (!next[k]) next[k] = issue.message;
      }
      setErrors(next);
      return;
    }
    setBusy(true);
    try {
      const res = await apiPost<{ required_step: string }>("/api/enterprise/auth/login", parsed.data);
      const sess = await refresh();
      router.push(routeForStep(sess.required_step || res.required_step));
    } catch (err) {
      setServerErr(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Sign in to FlowOS" subtitle="Password verification is followed by mandatory MFA before workspace access." activeStep={1}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {serverErr && <Callout tone="danger" title="Sign-in failed">{serverErr}</Callout>}
        <Input label="Work email" name="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
        <Input label="Password" name="password" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
        <div className="flex justify-end">
          <Link href="/auth/forgot-password" className="text-xs font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
            Forgot password?
          </Link>
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={busy}>
          {busy ? "Signing in…" : "Continue"}
        </Button>
        <p className="text-center text-xs" style={{ color: "var(--fx-muted)" }}>
          Need an account?{" "}
          <Link href="/auth/signup" className="font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
            Create one
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
