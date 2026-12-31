"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Badge, Button, Callout, Card, Input } from "@flowos/ui";
import { apiPost } from "@flowos/api-client";
import { demoRequestSchema } from "@flowos/validation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function RequestDemoPage() {
  const [form, setForm] = useState({ full_name: "", work_email: "", organization: "", role_title: "", message: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ request_id: string; note: string } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const plan = params.get("plan"), cycle = params.get("cycle");
    if (plan && ["professional", "enterprise", "custom"].includes(plan)) {
      setForm(current => ({...current, message: current.message || `Interested in ${plan} membership (${cycle === "annual" ? "yearly" : "monthly"}). Please provide plan details.`}));
    }
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setServerError(null);
    const parsed = demoRequestSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiPost<{ request_id: string; note: string }>("/api/enterprise/public/demo-request", parsed.data);
      setResult(res);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not record demo request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <Badge tone="blue">Stakeholder Walkthrough</Badge>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl" style={{ color: "var(--fx-heading)" }}>
          Request a local FlowOS demonstration.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed" style={{ color: "var(--fx-muted)" }}>
          Submissions are saved strictly inside the local enterprise SQLite database for stakeholder scheduling. No external email or CRM call is triggered.
        </p>

        <Card className="mt-8 p-6 sm:p-8" padding="p-0">
          {result ? (
            <div className="space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: "var(--fx-success-bg)", color: "var(--fx-success)" }}>
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold" style={{ color: "var(--fx-heading)" }}>
                Demo request recorded locally
              </h2>
              <p className="text-sm" style={{ color: "var(--fx-text)" }}>
                Reference ID: <strong>{result.request_id}</strong>. {result.note}
              </p>
              <Button variant="secondary" onClick={() => { setResult(null); setForm({ full_name: "", work_email: "", organization: "", role_title: "", message: "" }); }}>
                Submit another request
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              {serverError && <Callout tone="danger" title="Submission failed">{serverError}</Callout>}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input label="Full name" name="full_name" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} error={fieldErrors.full_name} />
                <Input label="Work email" name="work_email" type="email" required value={form.work_email} onChange={(e) => setForm({ ...form, work_email: e.target.value })} error={fieldErrors.work_email} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input label="Organization" name="organization" required value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} error={fieldErrors.organization} />
                <Input label="Role / title (optional)" name="role_title" value={form.role_title} onChange={(e) => setForm({ ...form, role_title: e.target.value })} error={fieldErrors.role_title} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="message" className="text-xs font-semibold" style={{ color: "var(--fx-heading)" }}>
                  Focus areas (optional)
                </label>
                <textarea
                  id="message"
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Example: model governance, mandatory MFA walkthrough, Russell 2000 validation protocol…"
                  className="fx-focus-ring rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-text)" }}
                />
              </div>
              <Button type="submit" size="lg" disabled={submitting}>
                {submitting ? "Saving locally…" : "Submit Demo Request"}
              </Button>
            </form>
          )}
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
