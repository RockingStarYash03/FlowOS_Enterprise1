"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Badge, Button, Callout, Card, Skeleton } from "@flowos/ui";
import { apiGet } from "@flowos/api-client";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

type PublicStatus = {
  platform: string;
  release_target: string;
  enterprise_api: string;
  ml_research_backend: string;
  public_deployment_allowed: boolean;
  governance_policy: string;
};

export default function StatusPage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["public-status"],
    queryFn: () => apiGet<PublicStatus>("/api/enterprise/public/status"),
    refetchInterval: 30_000,
  });

  const toneFor = (s?: string) => (s === "operational" ? "success" : s === "degraded" ? "warning" : "danger");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="aqua">Live Loopback Probe</Badge>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight" style={{ color: "var(--fx-heading)" }}>
              System Status
            </h1>
            <p className="mt-1 text-sm" style={{ color: "var(--fx-muted)" }}>
              Minimal non-sensitive availability check. Internal paths, datasets, and model weights remain protected.
            </p>
          </div>
          <Button variant="secondary" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {isLoading ? (
            <>
              <Skeleton className="h-28 rounded-2xl" />
              <Skeleton className="h-28 rounded-2xl" />
            </>
          ) : isError ? (
            <div className="sm:col-span-2">
              <Callout tone="danger" title="Enterprise API Unreachable">
                {(error as Error)?.message ?? "Unable to reach /api/enterprise/public/status."} Start the local API with scripts/start_enterprise.ps1.
              </Callout>
            </div>
          ) : (
            <>
              <Card>
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold" style={{ color: "var(--fx-heading)" }}>
                    Enterprise Identity & BFF API
                  </div>
                  <Badge tone={toneFor(data?.enterprise_api)}>{data?.enterprise_api ?? "unknown"}</Badge>
                </div>
                <p className="mt-2 text-xs" style={{ color: "var(--fx-muted)" }}>
                  Local loopback authentication, MFA, RBAC, and audit persistence service.
                </p>
              </Card>
              <Card>
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold" style={{ color: "var(--fx-heading)" }}>
                    V4 ML Research Backend
                  </div>
                  <Badge tone={toneFor(data?.ml_research_backend)}>{data?.ml_research_backend ?? "unknown"}</Badge>
                </div>
                <p className="mt-2 text-xs" style={{ color: "var(--fx-muted)" }}>
                  Read-only proxy target {data?.release_target}. Infrastructure health does not imply predictive validity.
                </p>
              </Card>
            </>
          )}
        </div>

        {data && (
          <Card className="mt-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--fx-muted)" }}>
                  Governance Policy
                </div>
                <div className="mt-1 font-bold" style={{ color: "var(--fx-heading)" }}>
                  {data.governance_policy}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--fx-muted)" }}>
                  Public Exposure Allowed
                </div>
                <div className="mt-1 font-bold" style={{ color: "var(--fx-heading)" }}>
                  {String(data.public_deployment_allowed)}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--fx-muted)" }}>
                  Release Target
                </div>
                <div className="mt-1 font-bold" style={{ color: "var(--fx-heading)" }}>
                  {data.release_target}
                </div>
              </div>
            </div>
          </Card>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
