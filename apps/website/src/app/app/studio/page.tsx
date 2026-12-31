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
import { useAuth } from "@flowos/auth";
import { AppShell } from "@/components/AppShell";
import { JsonInspector } from "@/components/JsonInspector";

type ModelRow = {
  model_id: string;
  book?: string;
  model_family?: string;
  status?: string;
  artifact_available?: boolean;
  artifact_persisted?: boolean;
  has_persisted_artifact?: boolean;
  feature_schema_id?: string;
  version?: string;
  [key: string]: unknown;
};

const colHelper = createColumnHelper<ModelRow>();

export default function MlStudioPage() {
  const {session} = useAuth();
  const allowed = session.required_step === "ready" && session.permissions.includes("models:read");
  const canInfer = session.permissions.includes("models:infer");
  const [globalFilter, setGlobalFilter] = useState("");
  const [selected, setSelected] = useState<ModelRow | null>(null);
  const [inferModelId, setInferModelId] = useState("");
  const [inferVersion, setInferVersion] = useState("");
  const [ticker, setTicker] = useState("");
  const [sessionDate, setSessionDate] = useState("");
  const [mode, setMode] = useState<"single"|"batch">("single");
  const [batch, setBatch] = useState("[]");
  const [inferFeatures, setInferFeatures] = useState("{}");
  const [inferResult, setInferResult] = useState<unknown>(null);
  const [inferErr, setInferErr] = useState<string | null>(null);
  const [inferBusy, setInferBusy] = useState(false);

  const modelsQ = useQuery({
    queryKey: ["v4-models",session.active_org_id],
    enabled: allowed,
    queryFn: () => apiGet<{ models?: ModelRow[]; items?: ModelRow[] }>("/api/enterprise/v4/models"),
  });
  const schemasQ = useQuery({
    queryKey: ["v4-feature-schemas",session.active_org_id],
    enabled: allowed,
    queryFn: () => apiGet<Record<string, unknown>>("/api/enterprise/v4/feature-schemas"),
  });

  const rows = useMemo<ModelRow[]>(() => modelsQ.data?.models ?? modelsQ.data?.items ?? [], [modelsQ.data]);

  const persisted = rows.filter(r=>r.has_persisted_artifact===true || r.artifact_available===true || r.artifact_persisted===true);
  const inferModel=persisted.find(r=>r.model_id===inferModelId&&r.version===inferVersion);
  const schemas=(schemasQ.data?.items??schemasQ.data?.feature_schemas??[]) as Record<string,unknown>[];
  const schema=Array.isArray(schemas)?schemas.find(x=>x.feature_schema_id===inferModel?.feature_schema_id):undefined;
  const featureNames=Array.isArray(schema?.features)?schema.features.filter((s):s is string=>typeof s==="string"):[];
  const columns = useMemo(
    () => [
      colHelper.accessor("model_id", {
        header: "Model ID",
        cell: (info) => <span className="font-mono text-xs font-semibold" style={{ color: "var(--fx-heading)" }}>{info.getValue()}</span>,
      }),
      colHelper.accessor((r) => String(r.version ?? "—"), {id:"version",header:"Version"}),
      colHelper.accessor((r) => String(r.book ?? r.target_book ?? "—"), {
        id: "book",
        header: "Book",
        cell: (info) => <Badge tone="blue">{info.getValue()}</Badge>,
      }),
      colHelper.accessor((r) => String(r.model_family ?? r.family ?? "—"), {
        id: "family",
        header: "Family",
      }),
      colHelper.accessor((r) => (r.has_persisted_artifact || r.artifact_available || r.artifact_persisted ? "Persisted" : "Unavailable"), {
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
    if (!canInfer || !inferModel || !inferVersion || !sessionDate) {setInferErr("Choose an authorized persisted model, version and session date.");return;}
    function finiteFeatures(x:unknown): x is Record<string,number> {
      return typeof x==="object" && x!==null && !Array.isArray(x) && Object.keys(x).length>0 &&
        Object.values(x).every(v=>typeof v==="number"&&Number.isFinite(v)) &&
        (!featureNames.length || (Object.keys(x).length===featureNames.length&&featureNames.every(k=>Object.prototype.hasOwnProperty.call(x,k))));
    }
    let body:Record<string,unknown>;
    try {
      if (mode==="single") {
        const features:unknown=JSON.parse(inferFeatures);
        if(!ticker.trim()||!finiteFeatures(features)) throw Error("Enter a ticker and finite numeric features matching the registered schema.");
        body={model_id:inferModelId,version:inferVersion,ticker:ticker.trim().toUpperCase(),session_date:sessionDate,features};
      } else {
        const items:unknown=JSON.parse(batch);
        if(!Array.isArray(items)||items.length<1||items.length>256||!items.every(it=>it&&typeof it.ticker==="string"&&it.ticker.trim()&&finiteFeatures(it.features))) throw Error("Batch must contain 1–256 rows with ticker and finite numeric schema-matching features.");
        body={model_id:inferModelId,version:inferVersion,session_date:sessionDate,items};
      }
    } catch(err) {
      setInferErr(err instanceof Error?err.message:"Invalid JSON payload.");
      return;
    }
    setInferBusy(true);
    try {
      const res = await apiPost(mode==="single"?"/api/enterprise/v4/research/predict":"/api/enterprise/v4/research/predict-batch", body);
      setInferResult(res);
    } catch (err) {
      setInferErr(err instanceof Error ? err.message : "Inference failed or unauthorized.");
    } finally {
      setInferBusy(false);
    }
  };

  return (
    <AppShell title="Machine Learning Studio" subtitle="Searchable TanStack Table registry, model inspection, feature schemas, and bounded SHADOW_ONLY inference.">
      <div className="sp-workspace-hero"><div><span className="sp-kicker">Research models</span><h2>Explore the model lifecycle.</h2><p>Versioned artifacts, registered feature schemas and governed single or batch inference.</p></div><Badge tone="aqua">SHADOW_ONLY</Badge></div>
      {!allowed && <Callout tone="warning" title="Restricted workspace">Your organization role does not include model access.</Callout>}
      {modelsQ.isError && (
        <Callout tone="warning" title="Model registry unavailable">
          {(modelsQ.error as Error)?.message ?? "V4 research backend offline."}
        </Callout>
      )}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-base font-bold" style={{ color: "var(--fx-heading)" }}>
            Registered Models ({modelsQ.isSuccess?rows.length:"—"})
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
                      {modelsQ.isError?"Registry unavailable — connect the authorized V4 service.":"No models match your filter."}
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
          <div className="flex gap-2" role="group" aria-label="Inference mode">
            <Button type="button" variant={mode==="single"?"primary":"secondary"} onClick={()=>{setMode("single");setInferResult(null)}}>Single</Button>
            <Button type="button" variant={mode==="batch"?"primary":"secondary"} onClick={()=>{setMode("batch");setInferResult(null)}}>Batch</Button>
          </div>
          <label className="flex flex-col gap-2 text-sm font-semibold" style={{color:"var(--fx-heading)"}}>Model and version
            <select aria-label="Model and version" required value={inferModel?persisted.indexOf(inferModel)+1:""} onChange={e=>{const model=persisted[Number(e.target.value)-1];setInferModelId(model?.model_id??"");setInferVersion(model?.version??"");setInferResult(null);setInferFeatures("{}");setBatch("[]")}} className="fx-focus-ring rounded-xl border p-3 text-sm" style={{background:"var(--fx-surface)",borderColor:"var(--fx-border)"}}>
              <option value="">Select a persisted version</option>
              {persisted.filter(r=>r.version).map(r=><option key={r.model_id+"@"+r.version} value={persisted.indexOf(r)+1}>{r.model_id} · {r.version}</option>)}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            {mode==="single"&&<Input label="Ticker" value={ticker} onChange={e=>setTicker(e.target.value)} required placeholder="Ticker symbol"/>}
            <Input label="Session date" type="date" value={sessionDate} onChange={e=>setSessionDate(e.target.value)} required/>
          </div>
          {featureNames.length>0&&<div className="rounded-xl p-3" style={{background:"var(--fx-soft-blue)"}}><span className="text-xs font-semibold">{featureNames.length} registered features · enter actual finite numeric values.</span><Button type="button" variant="secondary" size="sm" className="ml-2" onClick={()=>{const template=Object.fromEntries(featureNames.map(k=>[k,null]));mode==="single"?setInferFeatures(JSON.stringify(template,null,2)):setBatch(JSON.stringify([{ticker:"",features:template}],null,2))}}>Use schema template</Button></div>}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="features-json" className="text-xs font-semibold" style={{color:"var(--fx-heading)"}}>{mode==="single"?"Feature payload JSON":"Batch JSON (1–256 items, each ticker + features)"}</label>
            <textarea id="features-json" rows={7} value={mode==="single"?inferFeatures:batch} onChange={e=>mode==="single"?setInferFeatures(e.target.value):setBatch(e.target.value)} className="fx-focus-ring rounded-xl border p-3 font-mono text-xs" style={{background:"var(--fx-surface-subtle)",borderColor:"var(--fx-border)",color:"var(--fx-text)"}}/>
          </div>
          <Button type="submit" disabled={inferBusy||!canInfer||!inferModel||!modelsQ.isSuccess}>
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
