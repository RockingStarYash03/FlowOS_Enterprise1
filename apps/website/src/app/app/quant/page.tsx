"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { Badge, Button, Callout, Card, EmptyState, Input, Skeleton } from "@flowos/ui";
import { apiDelete, apiGet, apiPost } from "@flowos/api-client";
import { AppShell } from "@/components/AppShell";
import { JsonInspector } from "@/components/JsonInspector";

type Watchlist = {
  watchlist_id: string;
  name: string;
  book: "growth" | "value" | "russell";
  tickers: string[];
};

export default function QuantIntelligencePage() {
  const [book, setBook] = useState<"growth" | "value" | "russell">("russell");
  const [wlName, setWlName] = useState("");
  const [wlTickers, setWlTickers] = useState("IWM, VTI");
  const [err, setErr] = useState<string | null>(null);

  const metrics = useQuery({
    queryKey: ["v4-research-metrics"],
    queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/research-metrics"),
  });
  const watchlists = useQuery({
    queryKey: ["enterprise-watchlists"],
    queryFn: () => apiGet<{ items: Watchlist[] }>("/api/enterprise/watchlists"),
  });

  const createWl = useMutation({
    mutationFn: () =>
      apiPost("/api/enterprise/watchlists", {
        name: wlName.trim(),
        book,
        tickers: wlTickers.split(/[,\s]+/).map((s) => s.trim().toUpperCase()).filter(Boolean),
      }),
    onSuccess: () => {
      setWlName("");
      setErr(null);
      void watchlists.refetch();
    },
    onError: (e) => setErr(e instanceof Error ? e.message : "Could not save watchlist."),
  });

  const delWl = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/enterprise/watchlists/${id}`),
    onSuccess: () => void watchlists.refetch(),
  });

  const booksMeta = {
    growth: { title: "Growth Research", note: "Phase 26 verdict: RETAIN_FIXED_BASELINE. Missingness tracked separately from covariate shift." },
    value: { title: "Value Research", note: "Phase 26 verdict: RETAIN_FIXED_BASELINE. Unverified DM/HMS inputs remain quarantined." },
    russell: { title: "Russell 2000 Research", note: "Protected frozen XGBoost shadow artifact active. 1 official capture (2026-12-29), 0/120 mature." },
  }[book];

  return (
    <AppShell title="Quantitative Intelligence" subtitle="Explore Growth, Value, and Russell 2000 books while separating observed facts from model scores.">
      <div className="flex flex-wrap gap-2">
        {(["growth", "value", "russell"] as const).map((b) => (
          <Button key={b} variant={book === b ? "primary" : "secondary"} size="sm" onClick={() => setBook(b)}>
            {b === "russell" ? "Russell 2000" : b.charAt(0).toUpperCase() + b.slice(1)}
          </Button>
        ))}
      </div>

      <Callout tone="info" title={`${booksMeta.title} — Observed vs Model Output`}>
        {booksMeta.note} Historical evaluation folds are retrospective research only, never independent forward proof.
      </Callout>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>Personal Research Watchlists</h2>
            <Badge tone="blue">{watchlists.data?.items.length ?? 0} saved</Badge>
          </div>
          {err && <Callout tone="danger" title="Watchlist error">{err}</Callout>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createWl.mutate();
            }}
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <Input label="Watchlist name" value={wlName} onChange={(e) => setWlName(e.target.value)} placeholder="Core Small-Cap" required />
            <Input label="Tickers (comma-separated)" value={wlTickers} onChange={(e) => setWlTickers(e.target.value)} placeholder="IWM, AAPL" required />
            <div className="flex items-end">
              <Button type="submit" className="w-full" disabled={createWl.isPending}>
                <Plus className="h-4 w-4" /> Save ({book})
              </Button>
            </div>
          </form>

          {watchlists.isLoading ? (
            <Skeleton className="h-24" />
          ) : !watchlists.data?.items.length ? (
            <EmptyState title="No watchlists saved yet" description="Create a book-scoped watchlist stored securely in your organization workspace." />
          ) : (
            <div className="space-y-2.5">
              {watchlists.data.items.map((w) => (
                <div key={w.watchlist_id} className="flex items-center justify-between rounded-xl border p-3" style={{ borderColor: "var(--fx-border)", background: "var(--fx-surface-subtle)" }}>
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold" style={{ color: "var(--fx-heading)" }}>
                      <span>{w.name}</span>
                      <Badge tone={w.book === "russell" ? "aqua" : w.book === "value" ? "violet" : "blue"}>{w.book}</Badge>
                    </div>
                    <div className="mt-0.5 font-mono text-xs" style={{ color: "var(--fx-muted)" }}>
                      {w.tickers.join(" · ")}
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => delWl.mutate(w.watchlist_id)} aria-label={`Delete ${w.name}`}>
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 space-y-3">
          <h2 className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>Book Phase 26 Decision Context</h2>
          <p className="text-xs" style={{ color: "var(--fx-muted)" }}>
            Summary of Phase 26 exploratory comparison across the three equity books (non-PIT, 21 configs across 11 families):
          </p>
          <div className="space-y-2.5 pt-1">
            {[
              { name: "Growth Book", verdict: "RETAIN_FIXED_BASELINE", note: "Missingness tracked separately from covariate shift", tone: "blue" as const, bar: "#2459D9" },
              { name: "Value Book", verdict: "RETAIN_FIXED_BASELINE", note: "DM/HMS unverified vendor fields remain quarantined", tone: "violet" as const, bar: "#8266ED" },
              { name: "Russell 2000", verdict: "RETAIN_FIXED_BASELINE", note: "Frozen shadow capture active · 0 / 120 mature", tone: "aqua" as const, bar: "#0AB7BA" },
            ].map((row) => (
              <div key={row.name} className="rounded-xl border p-3" style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)" }}>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-bold" style={{ color: "var(--fx-heading)" }}>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: row.bar }} />
                    {row.name}
                  </span>
                  <Badge tone={row.tone}>{row.verdict}</Badge>
                </div>
                <p className="mt-1 text-[11px]" style={{ color: "var(--fx-muted)" }}>{row.note}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px]" style={{ color: "var(--fx-muted)" }}>
            Challenger gains did not clear pre-registered statistical significance thresholds.
          </p>
        </Card>
      </div>

      {metrics.isError ? (
        <Callout tone="warning" title="Live research metrics unavailable">
          {(metrics.error as Error)?.message ?? "V4 research backend offline."}
        </Callout>
      ) : (
        <JsonInspector title="Live /api/enterprise/v4/research-metrics Response" data={metrics.data ?? {}} />
      )}
    </AppShell>
  );
}
