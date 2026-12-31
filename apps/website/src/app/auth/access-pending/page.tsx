"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Clock } from "lucide-react";
import { Button, Callout } from "@flowos/ui";
import { useAuth } from "@flowos/auth";
import { AuthShell } from "@/components/AuthShell";

export default function AccessPendingPage() {
  const router = useRouter();
  const { session, refresh, logout } = useAuth();

  const recheck = async () => {
    const s = await refresh();
    if (s.required_step === "ready") router.push("/app");
  };

  return (
    <AuthShell title="Workspace approval pending" subtitle="Your identity and MFA are verified. An Organization Administrator must activate your access." activeStep={5}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl border p-4" style={{ background: "var(--fx-warning-bg)", borderColor: "#FDE68A" }}>
          <Clock className="h-5 w-5 text-amber-700 shrink-0" />
          <div className="text-xs leading-relaxed" style={{ color: "var(--fx-text)" }}>
            Signed in as <strong>{session.user?.email ?? "your account"}</strong>. New accounts never receive automatic research data privileges.
          </div>
        </div>
        <Callout tone="info" title="Have an invitation link?">
          Accept it at <a href="/auth/invitation" className="font-semibold underline">/auth/invitation</a> to activate membership automatically.
        </Callout>
        <div className="flex gap-2">
          <Button className="flex-1" onClick={() => void recheck()}>Check status</Button>
          <Button variant="secondary" onClick={() => { void logout(); router.push("/"); }}>Sign out</Button>
        </div>
      </div>
    </AuthShell>
  );
}
