"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { IMMUTABLE_GOVERNANCE } from "@flowos/shared-types";
import { Badge, Callout, Card } from "@flowos/ui";
import { apiGet } from "@flowos/api-client";
import { AppShell } from "@/components/AppShell";
import { JsonInspector } from "@/components/JsonInspector";

export default function RiskGovernancePage() {
  const govQ = useQuery({ queryKey: ["v4-gov"], queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/governance") });
  const auditQ = useQuery({ queryKey: ["v4-audit"], queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/audit/status") });
  const accQ = useQuery({ queryKey: ["v4-acc"], queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/ops/acceptance") });

  return (
    <AppShell title="Risk & Governance" subtitle="Immutable server-enforced safety locks, audit evidence, and acceptance posture.">
      <Callout tone="info" title="Non-Overridable Locks Enforced Across Every Role">
        Even a Platform Administrator cannot invoke model promotion, live order execution, or sealed prospective outcome inspection. Forbidden routes return HTTP 403 GOVERNANCE_LOCKED.
      </Callout>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(IMMUTABLE_GOVERNANCE).map(([k, v]) => (
          <Card key={k} padding="p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold" style={{ color: "var(--fx-muted)" }}>{k}</span>
              <Lock className="h-3.5 w-3.5 text-[#0AB7BA]" />
            </div>
            <div className="mt-1.5">
              <Badge tone={v === false || v === null || v === 0 ? "aqua" : "blue"}>{String(v)}</Badge>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <JsonInspector title="Live Governance (/api/enterprise/v4/governance)" data={govQ.data ?? {}} />
        <JsonInspector title="Audit Status (/api/enterprise/v4/audit/status)" data={auditQ.data ?? { note: auditQ.isError ? "Restricted or backend offline" : "" }} />
      </div>
      <JsonInspector title="Phase 30 Acceptance Gate Snapshot (/api/enterprise/v4/ops/acceptance)" data={accQ.data ?? { note: accQ.isError ? "Restricted or backend offline" : "" }} />
    </AppShell>
  );
}
