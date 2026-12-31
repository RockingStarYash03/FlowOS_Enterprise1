"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowUpDown, Play } from "lucide-react";
import { Badge, Button, Callout, Card, Input, Modal, Skeleton } from "@flowos/ui";
import { apiGet, apiPost } from "@flowos/api-client";
import { AppShell } from "@/components/AppShell";
import { JsonInspector } from "@/components/JsonInspector";

type ModelRow = {
  model_id: string;
  book?: string;
  model_family?: string;
  status?: string;
  artifact_available?: boolean;
  artifact_persisted?: boolean;
  version?: string;
  [key: string]: unknown;
};

const colHelper = createColumnHelper<ModelRow>();

export default function MlStudioPage() {
  const [globalFilter, setGlobalFilter] = useState("");
  const [selected, setSelected] = useState<ModelRow | null>(null);
  const [inferModelId, setInferModelId] = useState("");
  const [inferFeatures, setInferFeatures] = useState("{}");
  const [inferResult, setInferResult] = useState<unknown>(null);
  const [inferErr, setInferErr] = useState<string | null>(null);
  const [inferBusy, setInferBusy] = useState(false);

  const modelsQ = useQuery({
    queryKey: ["v4-models"],
    queryFn: () => apiGet<{ models?: ModelRow[]; items?: ModelRow[] }>("/api/enterprise/v4/models"),
  });
  const schemasQ = useQuery({
    queryKey: ["v4-feature-schemas"],
    queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/feature-schemas"),
  });

  const rows = useMemo<ModelRow[]>(() => modelsQ.data?.models ?? modelsQ.data?.items ?? [], [modelsQ.data]);

  const columns = useMemo(
    () => [
      colHelper.accessor("model_id", {
        header: "Model ID",
        cell: (info) => <span className="font-mono text-xs font-semibold" style={{ color: "var(--fx-heading)" }}>{info.getValue()}</span>,
      }),
      colHelper.accessor((r) => String(r.book ?? r.target_book ?? "—"), {
        id: "book",
        header: "Book",
        cell: (info) => <Badge tone="blue">{info.getValue()}</Badge>,
      }),
      colHelper.accessor((r) => String(r.model_family ?? r.family ?? "—"), {
        id: "family",
        header: "Family",
      }),
      colHelper.accessor((r) => (r.artifact_available || r.artifact_persisted ? "Persisted" : "Unavailable"), {
        id: "artifact",
        header: "Artifact",
        cell: (info) => <Badge tone={info.getValue() === "Persisted" ? "success" : "neutral"}>{info.getValue()}</Badge>,
      }),
      colHelper.display({
        id: "actions",
        header: "Details",
        cell: ({ row }) => (
          <Button variant="secondary" size="sm" onClick={() => setSelected(row.original)}>
            Inspect
          </Button>
        ),
      }),
    ],
    []
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const runInference = async (e: React.FormEvent) => {
    e.preventDefault();
    setInferErr(null);
    setInferResult(null);
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(inferFeatures) as Record<string, unknown>;
    } catch {
      setInferErr("Features must be valid JSON.");
      return;
    }
    setInferBusy(true);
    try {
      const res = await apiPost("/api/enterprise/v4/research/predict", { model_id: inferModelId.trim(), features: parsed });
      setInferResult(res);
    } catch (err) {
      setInferErr(err instanceof Error ? err.message : "Inference failed or unauthorized.");
    } finally {
      setInferBusy(false);
    }
  };

  return (
    <AppShell title="Machine Learning Studio" subtitle="Searchable TanStack Table registry, model inspection, feature schemas, and bounded SHADOW_ONLY inference.">
      {modelsQ.isError && (
        <Callout tone="warning" title="Model registry unavailable">
          {(modelsQ.error as Error)?.message ?? "V4 research backend offline."}
        </Callout>
      )}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>
            Registered Models ({rows.length})
          </div>
          <div className="w-full sm:w-72">
            <Input aria-label="Search models" placeholder="Filter by ID, book, family…" value={globalFilter} onChange={(e) => setGlobalFilter(e.target.value)} />
          </div>
        </div>

        {modelsQ.isLoading ? (
          <Skeleton className="h-56" />
        ) : (
          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--fx-border)" }}>
            <table className="w-full text-left text-xs">
              <thead style={{ background: "var(--fx-surface-subtle)", color: "var(--fx-heading)" }}>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((h) => (
                      <th key={h.id} className="px-3.5 py-2.5 font-bold whitespace-nowrap">
                        <button
                          type="button"
                          onClick={h.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 cursor-pointer"
                        >
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          {h.column.getCanSort() && <ArrowUpDown className="h-3 w-3 opacity-60" />}
                        </button>
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--fx-border)" }}>
                {table.getRowModel().rows.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length} className="px-4 py-8 text-center" style={{ color: "var(--fx-muted)" }}>
                      No models match your filter.
                    </td>
                  </tr>
                ) : (
                  table.getRowModel().rows.map((r) => (
                    <tr key={r.id} className="hover:bg-[#E8EFFF]/35">
                      {r.getVisibleCells().map((c) => (
                        <td key={c.id} className="px-3.5 py-2.5 whitespace-nowrap">
                          {flexRender(c.column.columnDef.cell, c.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between text-xs" style={{ color: "var(--fx-muted)" }}>
          <span>Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}</span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Prev</Button>
            <Button variant="secondary" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Next</Button>
          </div>
        </div>
      </Card>

      {/* Research Inference Form */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>Bounded Research Inference (SHADOW_ONLY)</h2>
            <p className="text-xs" style={{ color: "var(--fx-muted)" }}>
              Requires `models:infer` RBAC permission and CSRF header. Unpersisted or tampered artifacts fail closed.
            </p>
          </div>
          <Badge tone="warning">No Trading Advice</Badge>
        </div>
        <form onSubmit={runInference} className="space-y-3">
          <Input label="Model ID (persisted artifact)" value={inferModelId} onChange={(e) => setInferModelId(e.target.value)} placeholder="Select a persisted model ID from table above" required />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="features-json" className="text-xs font-semibold" style={{ color: "var(--fx-heading)" }}>Feature payload JSON</label>
            <textarea
              id="features-json"
              rows={4}
              value={inferFeatures}
              onChange={(e) => setInferFeatures(e.target.value)}
              className="fx-focus-ring rounded-xl border p-3 font-mono text-xs"
              style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-text)" }}
            />
          </div>
          <Button type="submit" disabled={inferBusy}>
            <Play className="h-4 w-4" /> {inferBusy ? "Scoring…" : "Run Research Inference"}
          </Button>
        </form>
        {inferErr && <Callout tone="danger" title="Inference error">{inferErr}</Callout>}
        {inferResult !== null && <JsonInspector title="Inference Result" data={inferResult} />}
      </Card>

      <JsonInspector title="Registered Feature Schemas (/api/enterprise/v4/feature-schemas)" data={schemasQ.data ?? {}} />

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.model_id ?? "Model Card"}>
        <pre className="max-h-96 overflow-auto rounded-xl border p-3 font-mono text-[11px]" style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)" }}>
          {JSON.stringify(selected, null, 2)}
        </pre>
      </Modal>
    </AppShell>
  );
}
