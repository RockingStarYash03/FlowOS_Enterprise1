"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge, Callout, Card, Skeleton } from "@flowos/ui";
import { apiGet } from "@flowos/api-client";
import { AppShell } from "@/components/AppShell";
import { JsonInspector } from "@/components/JsonInspector";

export default function ExperimentsPage() {
  const expsQ = useQuery({
    queryKey: ["v4-experiments"],
    queryFn: () => apiGet<{ experiments?: Record<string, unknown>[]; items?: Record<string, unknown>[] }>("/api/enterprise/v4/experiments"),
  });
  const cmpQ = useQuery({
    queryKey: ["v4-models-compare"],
    queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/models/compare"),
  });

  const rows = expsQ.data?.experiments ?? expsQ.data?.items ?? [];

  return (
    <AppShell title="Experiment Intelligence" subtitle="Historical experiment lineage, candidate comparisons, and explicit retrospective disclaimers.">
      <Callout tone="warning" title="Exploratory Retrospective Evidence">
        Phase 26 evaluated 21 configurations across 11 model families on previously inspected development folds. Growth, Value, and Russell all returned <strong>RETAIN_FIXED_BASELINE</strong>.
      </Callout>

      {expsQ.isLoading ? (
        <Skeleton className="h-44" />
      ) : expsQ.isError ? (
        <Callout tone="warning" title="Experiments endpoint unavailable">{(expsQ.error as Error)?.message}</Callout>
      ) : (
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>Recorded Experiments ({rows.length})</h2>
            <Badge tone="violet">Non-PIT</Badge>
          </div>
          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--fx-border)" }}>
            <table className="w-full text-left text-xs">
              <thead style={{ background: "var(--fx-surface-subtle)", color: "var(--fx-heading)" }}>
                <tr>
                  <th className="px-3.5 py-2.5 font-bold">Experiment ID</th>
                  <th className="px-3.5 py-2.5 font-bold">Phase / Book</th>
                  <th className="px-3.5 py-2.5 font-bold">Status / Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--fx-border)" }}>
                {rows.slice(0, 25).map((r, i) => (
                  <tr key={String(r.experiment_id ?? r.id ?? i)} className="hover:bg-[#E8EFFF]/30">
                    <td className="px-3.5 py-2.5 font-mono font-semibold" style={{ color: "var(--fx-heading)" }}>{String(r.experiment_id ?? r.id ?? `exp-${i + 1}`)}</td>
                    <td className="px-3.5 py-2.5">{String(r.phase ?? r.book ?? "research")}</td>
                    <td className="px-3.5 py-2.5"><Badge tone="neutral">{String(r.status ?? r.decision ?? "recorded")}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <JsonInspector title="Live Model Comparison (/api/enterprise/v4/models/compare)" data={cmpQ.data ?? {}} />
    </AppShell>
  );
}
