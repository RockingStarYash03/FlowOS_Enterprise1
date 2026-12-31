"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge, Callout, Card, Skeleton } from "@flowos/ui";
import { ProgressRing } from "@flowos/charts";
import { apiGet } from "@flowos/api-client";
import { AppShell } from "@/components/AppShell";
import { JsonInspector } from "@/components/JsonInspector";

const FROZEN_SHA = "6bf933481910528bb5f7e7855af1e9a29fe1b0f67ae81fe7df79d56490de9495";

export default function ValidationCenterPage() {
  const prospQ = useQuery({
    queryKey: ["v4-prospective"],
    queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/prospective/status"),
  });

  const p = prospQ.data ?? {};
  const mature = Number(p.mature_untouched_sessions ?? p.mature_sessions ?? 0);
  const req = Number(p.required_mature_sessions ?? 120);
  const captured = Number(p.official_captured_sessions ?? p.captured_sessions ?? 0);

  return (
    <AppShell title="Independent Validation Center" subtitle="Immutable prospective capture tracking toward the pre-registered 120 mature untouched-session requirement.">
      <Callout tone="warning" title="Sealed Outcomes Strictly Locked">
        Forward prospective outcomes remain inaccessible and un-evaluated. Missed session <strong>2026-12-28</strong> is preserved permanently with zero backfilling permitted.
      </Callout>

      {prospQ.isLoading ? (
        <Skeleton className="h-44" />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 flex flex-col sm:flex-row items-center gap-6">
            <ProgressRing value={mature} max={req} size={140} label={`${mature}/${req}`} sublabel="Untouched" />
            <div className="space-y-2">
              <Badge tone="aqua">Estimated Window: 2027-07-22</Badge>
              <div className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>
                Official Captures: {prospQ.isSuccess ? captured : "—"}
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--fx-muted)" }}>
                Earliest evaluation date is an exchange-calendar estimate — not a guaranteed completion date.
              </p>
            </div>
          </Card>

          <Card className="lg:col-span-7 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--fx-muted)" }}>
              Protected Frozen Russell XGBoost Shadow Artifact SHA-256
            </div>
            <div className="break-all rounded-xl border p-3 font-mono text-xs font-semibold" style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)", color: "var(--fx-heading)" }}>
              {FROZEN_SHA}
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="blue">Backfill Prohibited</Badge>
              <Badge tone="violet">Outcomes Sealed</Badge>
              <Badge tone="neutral">Preserved Missed: 2026-12-28</Badge>
            </div>
          </Card>
        </div>
      )}

      <JsonInspector title="Live Prospective Ledger Summary (/api/enterprise/v4/prospective/status)" data={p} />
    </AppShell>
  );
}
