"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText } from "lucide-react";
import { Badge, Button, Callout, Card, Input, Skeleton } from "@flowos/ui";
import { apiGet } from "@flowos/api-client";
import { AppShell } from "@/components/AppShell";

type ReportItem = { id: string; title: string; phase: string; format: string; size_bytes: number };

export default function ReportsCenterPage() {
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const listQ = useQuery({
    queryKey: ["enterprise-reports", q],
    queryFn: () => apiGet<{ items: ReportItem[]; total: number }>(`/api/enterprise/reports${q.trim() ? `?query=${encodeURIComponent(q.trim())}` : ""}`),
  });

  const contentQ = useQuery({
    queryKey: ["enterprise-report-content", selectedId],
    queryFn: () => apiGet<{ id: string; title: string; format: string; content: string }>(`/api/enterprise/reports/content?report_id=${encodeURIComponent(selectedId ?? "")}`),
    enabled: Boolean(selectedId),
  });

  const download = () => {
    if (!contentQ.data) return;
    const blob = new Blob([contentQ.data.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = contentQ.data.title;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell title="Research Reports Center" subtitle="Search and preview genuine Phase 1–30 markdown and JSON evidence (secrets and sealed outcomes excluded).">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 space-y-4">
          <Input aria-label="Search reports" placeholder="Search phase, report name…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="text-xs font-semibold" style={{ color: "var(--fx-muted)" }}>
            Matching documents: {listQ.data?.total ?? 0}
          </div>
          {listQ.isLoading ? (
            <Skeleton className="h-64" />
          ) : listQ.isError ? (
            <Callout tone="warning" title="Reports unavailable">{(listQ.error as Error)?.message}</Callout>
          ) : (
            <div className="max-h-[520px] space-y-1.5 overflow-y-auto pr-1">
              {listQ.data?.items.map((it) => {
                const active = selectedId === it.id;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setSelectedId(it.id)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition cursor-pointer hover:bg-[#E8EFFF]/50"
                    style={{
                      background: active ? "var(--fx-soft-blue)" : "var(--fx-surface)",
                      borderColor: active ? "var(--fx-royal)" : "var(--fx-border)",
                    }}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-[#2459D9]" />
                      <span className="truncate font-semibold" style={{ color: "var(--fx-heading)" }}>{it.title}</span>
                    </span>
                    <Badge tone="neutral">{it.phase}</Badge>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-7 space-y-4">
          {!selectedId ? (
            <div className="py-20 text-center text-sm" style={{ color: "var(--fx-muted)" }}>
              Select any Phase 1–30 report on the left to preview and export.
            </div>
          ) : contentQ.isLoading ? (
            <Skeleton className="h-80" />
          ) : contentQ.isError ? (
            <Callout tone="danger" title="Could not load report">{(contentQ.error as Error)?.message}</Callout>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--fx-border)" }}>
                <div>
                  <div className="text-sm font-bold" style={{ color: "var(--fx-heading)" }}>{contentQ.data?.title}</div>
                  <div className="font-mono text-[11px]" style={{ color: "var(--fx-muted)" }}>{contentQ.data?.id}</div>
                </div>
                <Button variant="secondary" size="sm" onClick={download}>
                  <Download className="h-3.5 w-3.5" /> Export
                </Button>
              </div>
              <pre
                className="max-h-[480px] overflow-auto whitespace-pre-wrap rounded-xl border p-4 font-mono text-xs leading-relaxed"
                style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)", color: "var(--fx-text)" }}
              >
                {contentQ.data?.content}
              </pre>
            </>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
