"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button, Callout } from "@flowos/ui";
import { apiGet } from "@flowos/api-client";
import { AppShell } from "@/components/AppShell";
import { JsonInspector } from "@/components/JsonInspector";

export default function MlopsPage() {
  const opsOverview = useQuery({ queryKey: ["ops-overview"], queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/ops/overview") });
  const drift = useQuery({ queryKey: ["ops-drift"], queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/ops/drift") });
  const incidents = useQuery({ queryKey: ["ops-incidents"], queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/ops/incidents") });
  const recovery = useQuery({ queryKey: ["ops-recovery"], queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/ops/pipeline-recovery") });
  const backups = useQuery({ queryKey: ["ops-backups"], queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/ops/backups") });
  const deploy = useQuery({ queryKey: ["ops-deploy"], queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/ops/deployment-readiness") });

  return (
    <AppShell title="MLOps Command Center" subtitle="Pipeline health, drift monitoring, incidents, backups, recovery evidence, and deployment readiness.">
      <div className="flex justify-end">
        <Button variant="secondary" size="sm" onClick={() => { void opsOverview.refetch(); void drift.refetch(); void incidents.refetch(); }}>
          <RefreshCw className="h-3.5 w-3.5" /> Refresh MLOps
        </Button>
      </div>
      {opsOverview.isError && (
        <Callout tone="warning" title="MLOps scope restricted or V4 backend offline">
          {(opsOverview.error as Error)?.message}
        </Callout>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <JsonInspector title="Operations Overview" data={opsOverview.data ?? {}} />
        <JsonInspector title="Pipeline Recovery & Freshness" data={recovery.data ?? {}} />
        <JsonInspector title="Feature & Model Drift" data={drift.data ?? {}} />
        <JsonInspector title="Incidents & Alerts" data={incidents.data ?? {}} />
        <JsonInspector title="Backups & Restoration Evidence" data={backups.data ?? {}} />
        <JsonInspector title="Deployment Readiness" data={deploy.data ?? {}} />
      </div>
    </AppShell>
  );
}
