"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, RefreshCw } from "lucide-react";
import { Badge, Button, Callout, Card, Skeleton } from "@flowos/ui";
import { BarMetricChart, ProgressRing } from "@flowos/charts";
import { apiGet } from "@flowos/api-client";
import { AppShell } from "@/components/AppShell";

export default function ExecutiveOverviewPage() {
  const overview = useQuery({
    queryKey: ["v4-overview"],
    queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/overview"),
  });
  const models = useQuery({
    queryKey: ["v4-models"],
    queryFn: () => apiGet<{ models?: unknown[]; items?: unknown[] }>("/api/enterprise/v4/models"),
  });
  const datasets = useQuery({
    queryKey: ["v4-datasets"],
    queryFn: () => apiGet<{ datasets?: unknown[]; items?: unknown[] }>("/api/enterprise/v4/datasets"),
  });
  const exps = useQuery({
    queryKey: ["v4-experiments"],
    queryFn: () => apiGet<{ experiments?: unknown[]; items?: unknown[] }>("/api/enterprise/v4/experiments"),
  });

  const prosp = (overview.data?.prospective ?? {}) as Record<string, unknown>;
  const mature = Number(prosp.mature_untouched_sessions ?? prosp.mature_sessions ?? 0);
  const target = Number(prosp.required_mature_sessions ?? 120);
  const captures = Number(prosp.official_captured_sessions ?? prosp.captured_sessions ?? 0);
  const modelList = (models.data?.models ?? models.data?.items ?? []) as Record<string, unknown>[];
  const persistedCount = modelList.filter((m) => m.artifact_available || m.artifact_persisted || m.has_artifact).length;
  const datasetList = (datasets.data?.datasets ?? datasets.data?.items ?? []) as unknown[];
  const expList = (exps.data?.experiments ?? exps.data?.items ?? []) as unknown[];

  return (
    <AppShell title="Executive Overview" subtitle="Live operational posture, research inventory, and independent validation progress.">
      <div className="flex justify-end">
        <Button variant="secondary" size="sm" onClick={() => { void overview.refetch(); void models.refetch(); }}>
          <RefreshCw className="h-3.5 w-3.5" /> Refresh live data
        </Button>
      </div>

      {overview.isError && (
        <Callout tone="warning" title="V4 Research Backend Currently Unavailable">
          {(overview.error as Error)?.message ?? "Could not reach /api/enterprise/v4/overview."} Enterprise identity, RBAC, watchlists, and reports remain available. No placeholder metrics are fabricated.
        </Callout>
      )}

      {/* KPI Band */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {overview.isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)
        ) : (
          <>
            <Card>
              <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--fx-muted)" }}>Registered Models</div>
              <div className="mt-1.5 text-3xl font-extrabold" style={{ color: "var(--fx-royal)" }}>
                {models.isSuccess ? modelList.length : "—"}
              </div>
              <div className="mt-1 text-xs" style={{ color: "var(--fx-muted)" }}>
                {models.isSuccess ? `${persistedCount || "Check registry"} persisted artifacts` : "Backend unreachable"}
              </div>
            </Card>
            <Card>
              <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--fx-muted)" }}>Datasets Tracked</div>
              <div className="mt-1.5 text-3xl font-extrabold" style={{ color: "#6043D6" }}>
                {datasets.isSuccess ? datasetList.length : "—"}
              </div>
              <div className="mt-1 text-xs" style={{ color: "var(--fx-muted)" }}>Read-only lineage catalog</div>
            </Card>
            <Card>
              <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--fx-muted)" }}>Experiments</div>
              <div className="mt-1.5 text-3xl font-extrabold" style={{ color: "#067B7E" }}>
                {exps.isSuccess ? expList.length : "—"}
              </div>
              <div className="mt-1 text-xs" style={{ color: "var(--fx-muted)" }}>Retrospective research log</div>
            </Card>
            <Card>
              <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--fx-muted)" }}>Governance Policy</div>
              <div className="mt-1.5 flex items-center gap-2">
                <Badge tone="aqua">SHADOW_ONLY</Badge>
              </div>
              <div className="mt-2 text-xs" style={{ color: "var(--fx-muted)" }}>live_weight: 0.0 · PIT: false</div>
            </Card>
          </>
        )}
      </div>

      {/* Validation Ring & Snapshot Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 flex flex-col sm:flex-row items-center gap-6">
          <ProgressRing value={mature} max={target} size={132} label={`${mature}/${target}`} sublabel="Mature" />
          <div className="space-y-2">
            <Badge tone="blue">Independent Validation</Badge>
            <h2 className="text-lg font-bold" style={{ color: "var(--fx-heading)" }}>
              Untouched Prospective Cohort
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: "var(--fx-muted)" }}>
              Official captured sessions: <strong>{overview.isSuccess ? captures : "—"}</strong>. Sealed outcomes remain locked until {target} mature untouched sessions accumulate.
            </p>
            <Link href="/app/validation" className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: "var(--fx-royal)" }}>
              Open Validation Center <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>Live Platform Inventory</h2>
              <p className="text-xs" style={{ color: "var(--fx-muted)" }}>Counts returned directly by authorized V4 endpoints</p>
            </div>
            <Link href="/app/studio" className="text-xs font-semibold" style={{ color: "var(--fx-royal)" }}>Inspect Registry →</Link>
          </div>
          <BarMetricChart
            data={[
              { label: "Models", value: modelList.length, color: "#2459D9" },
              { label: "Datasets", value: datasetList.length, color: "#8266ED" },
              { label: "Experiments", value: expList.length, color: "#0AB7BA" },
              { label: "Captures", value: captures, color: "#4E7FF0" },
            ]}
            height={175}
            ariaLabel="Live FlowOS inventory counts"
          />
        </Card>
      </div>

      {/* Quick Workspaces */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { t: "Machine Learning Studio", d: "Search registry, compare cards, run bounded research inference.", h: "/app/studio" },
          { t: "MLOps Command Center", d: "Inspect drift monitors, incidents, backups, and pipeline recovery.", h: "/app/mlops" },
          { t: "Enterprise Administration", d: "Approve pending members, manage roles, MFA recovery, and audit logs.", h: "/app/admin" },
        ].map((q) => (
          <Link key={q.h} href={q.h}>
            <Card className="h-full hover:border-[#2459D9]/50 transition">
              <div className="text-sm font-bold" style={{ color: "var(--fx-heading)" }}>{q.t}</div>
              <p className="mt-1 text-xs" style={{ color: "var(--fx-muted)" }}>{q.d}</p>
            </Card>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
