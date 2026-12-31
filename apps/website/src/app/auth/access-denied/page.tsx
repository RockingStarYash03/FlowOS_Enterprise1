"use client";

import React from "react";
import Link from "next/link";
import { ShieldBan } from "lucide-react";
import { Button } from "@flowos/ui";
import { useAuth } from "@flowos/auth";
import { AuthShell } from "@/components/AuthShell";

export default function AccessDeniedPage() {
  const { session, logout } = useAuth();
  return (
    <AuthShell title="Access denied" subtitle="Your account or membership is not permitted to view the requested workspace.">
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-2xl border p-4" style={{ background: "var(--fx-danger-bg)", borderColor: "#FECACA" }}>
          <ShieldBan className="h-5 w-5 text-red-700 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed" style={{ color: "var(--fx-text)" }}>
            Account: <strong>{session.user?.email ?? "Unauthenticated"}</strong>. Contact an Organization Administrator if you believe access should be restored.
          </div>
        </div>
        <div className="flex gap-2">
          <Link href="/" className="flex-1">
            <Button variant="secondary" className="w-full">Return home</Button>
          </Link>
          <Button variant="danger" onClick={() => void logout()}>Sign out</Button>
        </div>
      </div>
    </AuthShell>
  );
}
