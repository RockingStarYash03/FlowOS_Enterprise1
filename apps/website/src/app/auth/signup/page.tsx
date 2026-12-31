"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Callout, Input } from "@flowos/ui";
import { apiPost } from "@flowos/api-client";
import { useAuth } from "@flowos/auth";
import { signupSchema } from "@flowos/validation";
import { AuthShell } from "@/components/AuthShell";

export default function SignupPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({ full_name: "", email: "", job_title: "", organization_name: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setServerErr(null);
    const parsed = signupSchema.safeParse(form);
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
      await apiPost("/api/enterprise/auth/signup", parsed.data);
      await refresh();
      router.push("/auth/verify-email");
    } catch (err) {
      setServerErr(err instanceof Error ? err.message : "Could not create account.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create your enterprise account" subtitle="New accounts start pending email verification, MFA enrollment, and organization approval." activeStep={1}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {serverErr && <Callout tone="danger" title="Sign-up failed">{serverErr}</Callout>}
        <Input label="Full name" name="full_name" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} error={errors.full_name} />
        <Input label="Work email" name="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
        <Input label="Job title (optional)" name="job_title" value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} error={errors.job_title} />
        <Input label="Password (12+ chars, upper/lower/digit/symbol)" name="password" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
        <Button type="submit" className="w-full" size="lg" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </Button>
        <p className="text-center text-xs" style={{ color: "var(--fx-muted)" }}>
          Already have an account?{" "}
          <Link href="/auth/signin" className="font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
