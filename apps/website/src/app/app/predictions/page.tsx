"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  Download,
  FlaskConical,
  GitCompare,
  History,
  Layers,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge, Button, Callout, Card, EmptyState, Input, Skeleton } from "@flowos/ui";
import { BarMetricChart } from "@flowos/charts";
import { apiDelete, apiGet, apiPost } from "@flowos/api-client";
import { useAuth } from "@flowos/auth";
import { AppShell } from "@/components/AppShell";
import {
  CausalPriceChart,
  LocalContributionChart,
  type LocalContribItem,
  type OhlcvPoint,
  ProbabilityGauge,
} from "@/components/predictions/PredictionCharts";

type Book = "russell" | "growth" | "value";

type CompatibleModel = {
  model_id: string;
  version: string;
  book: Book;
  model_family: string;
  lifecycle_status: string;
  immutable_protected: boolean;
  verification_status: string;
  artifact_sha256: string;
  feature_schema_id: string;
  dataset_id: string;
  target_definition: string;
  horizon_sessions: number;
  eval_metrics: Record<string, unknown>;
  limitations: string[];
  auto_retrieval_supported: boolean;
  auto_retrieval_block_reason: string | null;
  local_contributions_method: string | null;
};

type Instrument = {
  ticker: string;
  company_name: string | null;
  book: Book;
  sector: string | null;
  anchor: string | null;
  confidence_tier: string | null;
  benchmark_etf: string | null;
  earliest_date: string;
  latest_date: string;
  sessions_count: number;
};

type FeaturePreview = {
  book: Book;
  ticker: string;
  session_date: string;
  benchmark_etf: string | null;
  sector: string | null;
  features: Record<string, number>;
  feature_order: string[];
  provenance: Record<string, unknown>;
  price_history: { available: boolean; series: OhlcvPoint[]; reason?: string };
};

type AnalyzeResult = {
  history_id?: string | null;
  request_id: string;
  mode: string;
  execution_latency_ms: number;
  ticker: string;
  company_name: string | null;
  sector: string | null;
  anchor: string | null;
  confidence_tier: string | null;
  book: Book;
  benchmark_etf: string | null;
  session_date: string;
  research_probability: number;
  raw_score: number;
  model_id: string;
  model_version: string;
  model_family: string;
  lifecycle_status: string;
  immutable_protected: boolean;
  verification_status: string;
  artifact_sha256: string;
  training_data_sha256: string | null;
  feature_schema_id: string;
  feature_schema_order: string[];
  features: Record<string, number>;
  target_definition: string;
  horizon_sessions: number;
  cache_hit: boolean;
  prediction_timestamp: string;
  retrospective_metrics: Record<string, unknown>;
  known_limitations: string[];
  local_contributions: {
    available: boolean;
    method: string | null;
    space?: string;
    base_value?: number;
    sum_check_margin?: number;
    booster_margin?: number;
    note?: string;
    reason?: string;
    items?: LocalContribItem[];
  };
  price_history: { available: boolean; source_file?: string; bounded_end_date?: string; lookback_bars?: number; series: OhlcvPoint[]; reason?: string };
  provenance: Record<string, unknown>;
  interpretation: string;
  governance_panel: Record<string, unknown>;
};

type CompareResult = {
  book: Book;
  ticker: string;
  session_date: string;
  benchmark_etf: string | null;
  comparisons: {
    model_id: string;
    version: string;
    model_family?: string;
    lifecycle_status?: string;
    immutable_protected?: boolean;
    ok: boolean;
    raw_score?: number;
    research_probability?: number;
    artifact_sha256?: string;
    eval_metrics?: Record<string, unknown>;
    error_code?: string;
    message?: string;
  }[];
};

type BatchResult = {
  book: Book;
  session_date: string;
  model_id: string;
  model_version: string;
  model_family: string;
  latency_ms: number;
  scored_count: number;
  rejected_count: number;
  predictions: { ticker: string; raw_score: number; research_probability: number; sector?: string | null; benchmark_etf?: string | null }[];
  rejected: { ticker: string; error_code: string; message: string }[];
};

type HistoryRow = {
  history_id: string;
  book: Book;
  ticker: string;
  session_date: string;
  model_id: string;
  model_version: string;
  model_family: string;
  benchmark_etf: string | null;
  research_probability: number;
  raw_score: number;
  created_at_utc: string;
  created_by_name?: string | null;
};

const FEATURE_GLOSSARY: Record<string, string> = {
  ret_1: "1-session trailing equity return",
  ret_5: "5-session trailing equity return",
  ret_20: "20-session trailing equity return",
  ret_60: "60-session trailing equity return",
  vol_ann_20: "20-session annualized return volatility",
  log_adv_20: "Log 20-session average dollar volume",
  excess_ret_5: "5-session return minus mapped benchmark ETF",
  excess_ret_20: "20-session return minus mapped benchmark ETF",
  excess_ret_60: "60-session return minus mapped benchmark ETF",
};

function fmtNum(v: unknown, digits = 4): string {
  return typeof v === "number" && Number.isFinite(v) ? v.toFixed(digits) : "—";
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function PredictionIntelligencePage() {
  const { session } = useAuth();
  const org = session.active_org_id;
  const canRead = session.required_step === "ready" && session.permissions.includes("research:read");
  const canModels = session.permissions.includes("models:read");
  const canInfer = session.permissions.includes("models:infer");
  const canWatchlist = session.permissions.includes("watchlists:write");

  const [book, setBook] = useState<Book>("russell");
  const [search, setSearch] = useState("");
  const [ticker, setTicker] = useState("");
  const [sessionDate, setSessionDate] = useState("");
  const [modelKey, setModelKey] = useState("");
  const [activeTab, setActiveTab] = useState<"single" | "compare" | "batch" | "history">("single");
  const [compareKeys, setCompareKeys] = useState<string[]>([]);
  const [batchInput, setBatchInput] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [compareRes, setCompareRes] = useState<CompareResult | null>(null);
  const [batchRes, setBatchRes] = useState<BatchResult | null>(null);

  const modelsQ = useQuery({
    queryKey: ["pi-models", org, book],
    enabled: canRead && canModels,
    queryFn: () => apiGet<{ items: CompatibleModel[]; total: number }>(`/api/enterprise/predictions/models?book=${book}`),
  });

  const instrumentsQ = useQuery({
    queryKey: ["pi-instruments", org, book],
    enabled: canRead,
    queryFn: () =>
      apiGet<{ items: Instrument[]; total: number; membership_disclosure: string; company_names_note: string }>(
        `/api/enterprise/predictions/instruments?book=${book}&limit=500`
      ),
  });

  const historyQ = useQuery({
    queryKey: ["pi-history", org],
    enabled: canRead,
    queryFn: () => apiGet<{ items: HistoryRow[] }>("/api/enterprise/predictions/history?limit=40"),
  });

  const models = useMemo(() => modelsQ.data?.items ?? [], [modelsQ.data]);
  const eligibleModels = useMemo(() => models.filter((m) => m.auto_retrieval_supported), [models]);
  const blockedModels = useMemo(() => models.filter((m) => !m.auto_retrieval_supported), [models]);

  const instruments = useMemo(() => instrumentsQ.data?.items ?? [], [instrumentsQ.data]);
  const filteredInstruments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return instruments;
    return instruments.filter(
      (it) =>
        it.ticker.toLowerCase().includes(q) ||
        (it.sector ?? "").toLowerCase().includes(q) ||
        (it.benchmark_etf ?? "").toLowerCase().includes(q)
    );
  }, [instruments, search]);

  // Auto-select best default model (frozen Russell XGBoost first)
  useEffect(() => {
    if (!eligibleModels.length) {
      setModelKey("");
      return;
    }
    if (!eligibleModels.some((m) => `${m.model_id}@${m.version}` === modelKey)) {
      const first = eligibleModels[0];
      setModelKey(`${first.model_id}@${first.version}`);
      setCompareKeys(eligibleModels.slice(0, Math.min(3, eligibleModels.length)).map((m) => `${m.model_id}@${m.version}`));
    }
  }, [eligibleModels, modelKey]);

  // Auto-select first genuine ticker when book loads
  useEffect(() => {
    if (!instruments.length) {
      setTicker("");
      return;
    }
    if (!instruments.some((i) => i.ticker === ticker)) {
      const preferred = book === "russell" ? instruments.find((i) => i.ticker === "CDP") : instruments[0];
      setTicker((preferred ?? instruments[0]).ticker);
      setSessionDate("");
      setResult(null);
      setCompareRes(null);
    }
  }, [instruments, ticker, book]);

  // Prefill batch input with 5 real instruments from selected book
  useEffect(() => {
    if (instruments.length && !batchInput) {
      setBatchInput(instruments.slice(0, 5).map((i) => i.ticker).join(", "));
    }
  }, [instruments, batchInput]);

  const selectedModel = useMemo(
    () => models.find((m) => `${m.model_id}@${m.version}` === modelKey) ?? null,
    [models, modelKey]
  );

  const datesQ = useQuery({
    queryKey: ["pi-dates", org, book, ticker],
    enabled: canRead && Boolean(ticker),
    queryFn: () =>
      apiGet<{ dates: string[]; total_sessions: number; valid_finite_sessions: number; unavailable_or_nonfinite_sessions: number; earliest_valid_date: string | null; latest_valid_date: string | null }>(
        `/api/enterprise/predictions/dates?book=${book}&ticker=${encodeURIComponent(ticker)}&limit=300`
      ),
  });

  useEffect(() => {
    const valid = datesQ.data?.dates ?? [];
    if (valid.length && !valid.includes(sessionDate)) {
      setSessionDate(valid[0]);
    }
  }, [datesQ.data, sessionDate]);

  const previewQ = useQuery({
    queryKey: ["pi-features", org, book, ticker, sessionDate, modelKey],
    enabled: canRead && Boolean(ticker && sessionDate && selectedModel?.auto_retrieval_supported),
    retry: false,
    queryFn: () =>
      apiGet<FeaturePreview>(
        `/api/enterprise/predictions/features?book=${book}&ticker=${encodeURIComponent(ticker)}&session_date=${encodeURIComponent(sessionDate)}&model_id=${encodeURIComponent(selectedModel!.model_id)}&version=${encodeURIComponent(selectedModel!.version)}`
      ),
  });

  const analyzeMut = useMutation({
    mutationFn: () =>
      apiPost<AnalyzeResult>("/api/enterprise/predictions/analyze", {
        book,
        ticker,
        session_date: sessionDate,
        model_id: selectedModel!.model_id,
        version: selectedModel!.version,
        lookback_sessions: 60,
        include_local_contributions: true,
        save_to_history: true,
      }),
    onSuccess: (data) => {
      setResult(data);
      setActionErr(null);
      setActionMsg(`Verified replay executed (${data.execution_latency_ms} ms) using SHA-256 checked artifact.`);
      void historyQ.refetch();
    },
    onError: (e) => setActionErr(e instanceof Error ? e.message : "Historical replay failed."),
  });

  const compareMut = useMutation({
    mutationFn: () =>
      apiPost<CompareResult>("/api/enterprise/predictions/compare", {
        book,
        ticker,
        session_date: sessionDate,
        models: compareKeys.map((k) => {
          const [model_id, version] = k.split("@");
          return { model_id, version };
        }),
      }),
    onSuccess: (data) => {
      setCompareRes(data);
      setActionErr(null);
    },
    onError: (e) => setActionErr(e instanceof Error ? e.message : "Model comparison failed."),
  });

  const batchMut = useMutation({
    mutationFn: () => {
      const list = batchInput
        .split(/[,\s]+/)
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
        .slice(0, 20);
      return apiPost<BatchResult>("/api/enterprise/predictions/batch", {
        book,
        session_date: sessionDate,
        model_id: selectedModel!.model_id,
        version: selectedModel!.version,
        tickers: list,
      });
    },
    onSuccess: (data) => {
      setBatchRes(data);
      setActionErr(null);
    },
    onError: (e) => setActionErr(e instanceof Error ? e.message : "Batch replay failed."),
  });

  const watchlistMut = useMutation({
    mutationFn: (sym: string) =>
      apiPost("/api/enterprise/watchlists", {
        name: `${sym} (${book})`,
        book,
        tickers: [sym],
      }),
    onSuccess: () => {
      setActionMsg(`Added ${ticker} to your organization watchlist.`);
      setActionErr(null);
    },
    onError: (e) => setActionErr(e instanceof Error ? e.message : "Could not save watchlist."),
  });

  const delHistMut = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/enterprise/predictions/history/${id}`),
    onSuccess: () => void historyQ.refetch(),
  });

  const exportJson = () => {
    if (!result) return;
    downloadFile(`flowos-${result.ticker}-${result.session_date}.json`, JSON.stringify(result, null, 2), "application/json");
  };

  const exportCsv = () => {
    if (!result) return;
    const headers = ["ticker", "book", "session_date", "model_id", "model_version", "research_probability", "raw_score", "benchmark_etf", "horizon_sessions", "artifact_sha256", "policy"];
    const row = [
      result.ticker,
      result.book,
      result.session_date,
      result.model_id,
      result.model_version,
      result.research_probability,
      result.raw_score,
      result.benchmark_etf ?? "",
      result.horizon_sessions,
      result.artifact_sha256,
      "SHADOW_ONLY",
    ];
    downloadFile(`flowos-${result.ticker}-${result.session_date}.csv`, `${headers.join(",")}\n${row.join(",")}\n`, "text/csv;charset=utf-8");
  };

  const selectedInst = instruments.find((i) => i.ticker === ticker) ?? null;

  return (
    <AppShell
      title="Prediction Intelligence"
      subtitle="Select a verified historical stock, session date, and trained FlowOS V4 model for automatic feature retrieval and SHADOW_ONLY research replay."
    >
      {/* Hero Banner */}
      <section className="sp-workspace-hero">
        <div>
          <span className="sp-kicker">Stock Research & Replay Center</span>
          <h2>One-click verified model intelligence.</h2>
          <p>
            Automatically resolves the exact registered feature schema, retrieves genuine finite observations, verifies artifact SHA-256 integrity, and visualizes calibrated research scores with zero lookahead.
          </p>
          <div className="sp-workspace-badges">
            <Badge tone="aqua">SHADOW_ONLY</Badge>
            <Badge tone="blue">Automatic Feature Retrieval</Badge>
            <Badge tone="violet">Historical Replay Only</Badge>
            <Badge tone="warning">PIT Certified: false</Badge>
          </div>
        </div>
        <div className="flex flex-col gap-2 shrink-0">
          <Link href="/app/studio">
            <Button variant="secondary" size="sm" className="w-full">
              <FlaskConical className="h-4 w-4" /> Technical ML Studio
            </Button>
          </Link>
          <Link href="/app/validation">
            <Button variant="ghost" size="sm" className="w-full">
              Validation 0/120 <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </section>

      {!canRead && (
        <Callout tone="warning" title="Restricted Workspace">
          Your role does not include `research:read` access.
        </Callout>
      )}
      {modelsQ.isError && (
        <Callout tone="danger" title="V4 Prediction Intelligence Backend Unavailable">
          {(modelsQ.error as Error)?.message ?? "Could not reach FlowOS V4 backend."} No mock predictions are substituted.
        </Callout>
      )}
      {actionErr && <Callout tone="danger" title="Request Rejected">{actionErr}</Callout>}
      {actionMsg && <Callout tone="success" title="Replay Status">{actionMsg}</Callout>}

      {/* Section A — Instrument & Model Selector */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="sp-workspace-title">A. Research Instrument & Model Selector</h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--fx-muted)" }}>
              Populated directly from verified Phase 8/9 research panels (`ds_phase8_book_research_panel`, 2016-02-01 → 2023-12-29).
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Research book selector">
            {(["russell", "growth", "value"] as Book[]).map((b) => (
              <Button
                key={b}
                size="sm"
                variant={book === b ? "primary" : "secondary"}
                onClick={() => {
                  setBook(b);
                  setTicker("");
                  setSessionDate("");
                  setBatchInput("");
                  setResult(null);
                  setCompareRes(null);
                  setBatchRes(null);
                  setActionMsg(null);
                  setActionErr(null);
                }}
              >
                {b === "russell" ? "Russell 2000" : b.charAt(0).toUpperCase() + b.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {/* Ticker search + selector */}
          <div className="space-y-1.5">
            <label htmlFor="pi-search" className="text-xs font-semibold flex items-center gap-1.5" style={{ color: "var(--fx-heading)" }}>
              <Search className="h-3.5 w-3.5" /> Search ticker / sector / ETF
            </label>
            <input
              id="pi-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g. CDP, XLRE, Health Care…"
              className="fx-focus-ring w-full rounded-xl border px-3 py-2 text-xs"
              style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-text)" }}
            />
            <select
              aria-label="Research instrument"
              value={ticker}
              onChange={(e) => {
                setTicker(e.target.value);
                setResult(null);
                setCompareRes(null);
                setActionMsg(null);
              }}
              className="fx-focus-ring w-full rounded-xl border px-3 py-2.5 text-sm font-semibold"
              style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-heading)" }}
            >
              {filteredInstruments.map((it) => (
                <option key={it.ticker} value={it.ticker}>
                  {it.ticker} · {it.sector ?? "Sector n/a"} {it.benchmark_etf ? `(${it.benchmark_etf})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Available Session Date */}
          <div className="space-y-1.5">
            <label htmlFor="pi-date" className="text-xs font-semibold" style={{ color: "var(--fx-heading)" }}>
              Historical Session Date
            </label>
            <select
              id="pi-date"
              value={sessionDate}
              onChange={(e) => {
                setSessionDate(e.target.value);
                setResult(null);
                setCompareRes(null);
              }}
              className="fx-focus-ring w-full rounded-xl border px-3 py-2.5 text-sm font-mono font-semibold"
              style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-heading)" }}
            >
              {(datesQ.data?.dates ?? []).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <div className="text-[11px]" style={{ color: "var(--fx-muted)" }}>
              {datesQ.isSuccess
                ? `${datesQ.data.valid_finite_sessions.toLocaleString()} complete finite sessions (${datesQ.data.unavailable_or_nonfinite_sessions} excluded)`
                : datesQ.isLoading
                ? "Checking valid sessions…"
                : "Select a stock to load valid dates"}
            </div>
          </div>

          {/* Compatible Model & Version */}
          <div className="space-y-1.5">
            <label htmlFor="pi-model" className="text-xs font-semibold" style={{ color: "var(--fx-heading)" }}>
              Compatible Model & Version
            </label>
            <select
              id="pi-model"
              value={modelKey}
              onChange={(e) => {
                setModelKey(e.target.value);
                setResult(null);
              }}
              className="fx-focus-ring w-full rounded-xl border px-3 py-2.5 text-sm font-semibold"
              style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-heading)" }}
            >
              {eligibleModels.map((m) => (
                <option key={`${m.model_id}@${m.version}`} value={`${m.model_id}@${m.version}`}>
                  {m.immutable_protected ? "★ " : ""}
                  {m.model_family} ({m.version}){m.immutable_protected ? " — Frozen Shadow" : ""}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {selectedModel?.immutable_protected && <Badge tone="aqua">Frozen Shadow Artifact</Badge>}
              {selectedModel?.local_contributions_method ? (
                <Badge tone="blue">Exact SHAP Ready</Badge>
              ) : (
                <Badge tone="neutral">No native SHAP</Badge>
              )}
              {blockedModels.length > 0 && (
                <span style={{ color: "var(--fx-muted)" }}>{blockedModels.length} quarantined/archived excluded</span>
              )}
            </div>
          </div>

          {/* Readiness & Analyze CTA */}
          <div className="flex flex-col justify-between gap-2.5 rounded-2xl border p-3.5" style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)" }}>
            <div className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span style={{ color: "var(--fx-muted)" }}>Feature Readiness</span>
                {previewQ.isSuccess ? (
                  <span className="inline-flex items-center gap-1 font-bold text-[#059669]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> 9/9 Ready
                  </span>
                ) : previewQ.isError ? (
                  <span className="inline-flex items-center gap-1 font-bold text-red-600">
                    <AlertTriangle className="h-3.5 w-3.5" /> Blocked
                  </span>
                ) : (
                  <span style={{ color: "var(--fx-muted)" }}>Validating…</span>
                )}
              </div>
              {selectedInst && (
                <div className="text-[11px]" style={{ color: "var(--fx-muted)" }}>
                  Sector: {selectedInst.sector ?? "n/a"} · Benchmark: {selectedInst.benchmark_etf ?? "n/a"} · Legal name: unavailable locally
                </div>
              )}
            </div>

            <Button
              size="lg"
              className="w-full"
              disabled={!canInfer || !selectedModel || !ticker || !sessionDate || !previewQ.isSuccess || analyzeMut.isPending}
              onClick={() => analyzeMut.mutate()}
            >
              <Sparkles className="h-4 w-4" />
              {analyzeMut.isPending ? "Running Model…" : "Analyze Stock"}
            </Button>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed" style={{ color: "var(--fx-muted)" }}>
          <strong>Universe Disclosure:</strong> {instrumentsQ.data?.membership_disclosure ?? "Historical index membership is not PIT certified (ACQ-01..04 open)."}
        </p>
      </Card>

      {/* Mode Switch Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Prediction intelligence views">
          {(
            [
              ["single", "Analysis & Explainability", Sparkles],
              ["compare", "Compare Models", GitCompare],
              ["batch", "Batch Replay (≤20)", Layers],
              ["history", `Org History (${historyQ.data?.items.length ?? 0})`, History],
            ] as const
          ).map(([id, label, Icon]) => (
            <Button key={id} variant={activeTab === id ? "primary" : "secondary"} size="sm" onClick={() => setActiveTab(id)}>
              <Icon className="h-3.5 w-3.5" /> {label}
            </Button>
          ))}
        </div>

        {result && activeTab === "single" && (
          <div className="flex flex-wrap gap-2">
            {canWatchlist && (
              <Button variant="secondary" size="sm" disabled={watchlistMut.isPending} onClick={() => watchlistMut.mutate(result.ticker)}>
                <BookmarkPlus className="h-3.5 w-3.5" /> Watchlist
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={exportJson}>
              <Download className="h-3.5 w-3.5" /> JSON
            </Button>
            <Button variant="secondary" size="sm" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
          </div>
        )}
      </div>

      {/* TAB 1: SINGLE ANALYSIS */}
      {activeTab === "single" && (
        <div className="space-y-6">
          {!result && !analyzeMut.isPending && (
            <Card>
              <EmptyState
                title={previewQ.isSuccess ? `${ticker} (${sessionDate}) is ready to analyze` : "Select an available historical stock and session"}
                description={
                  previewQ.isSuccess
                    ? "All 9 registered features passed finite checks against the verified Phase 8/9 shard. Click Analyze Stock to execute the actual persisted FlowOS V4 model."
                    : "Choose a stock, valid historical date, and compatible persisted model above to verify feature readiness."
                }
              />
            </Card>
          )}

          {analyzeMut.isPending && <Skeleton className="h-64 rounded-2xl" />}

          {result && (
            <>
              {/* Section B — Prediction Overview */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-5 flex flex-col sm:flex-row items-center gap-6">
                  <ProbabilityGauge probability={result.research_probability} size={172} />
                  <div className="space-y-2.5 min-w-0">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="aqua">{result.mode}</Badge>
                      {result.immutable_protected && <Badge tone="blue">Frozen Shadow</Badge>}
                    </div>
                    <h2 className="text-2xl font-extrabold tracking-tight" style={{ color: "var(--fx-heading)" }}>
                      {result.ticker} <span className="text-sm font-semibold" style={{ color: "var(--fx-muted)" }}>· {result.session_date}</span>
                    </h2>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                      <div>
                        <span style={{ color: "var(--fx-muted)" }}>Raw score: </span>
                        <strong className="font-mono">{fmtNum(result.raw_score, 5)}</strong>
                      </div>
                      <div>
                        <span style={{ color: "var(--fx-muted)" }}>Horizon: </span>
                        <strong>{result.horizon_sessions} sessions</strong>
                      </div>
                      <div>
                        <span style={{ color: "var(--fx-muted)" }}>Benchmark: </span>
                        <strong>{result.benchmark_etf ?? "—"}</strong>
                      </div>
                      <div>
                        <span style={{ color: "var(--fx-muted)" }}>Latency: </span>
                        <strong>{result.execution_latency_ms} ms {result.cache_hit ? "(cache)" : "(cold)"}</strong>
                      </div>
                    </div>
                    <p className="text-[11px] font-medium" style={{ color: "var(--fx-muted)" }}>
                      Target: {result.target_definition} · Not expected profit or a buy/sell signal.
                    </p>
                  </div>
                </Card>

                {/* Section F — Plain-Language Research Interpretation */}
                <Card className="lg:col-span-7 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h2 className="sp-workspace-title">F. Research Interpretation</h2>
                      <Badge tone="violet">Plain-Language Summary</Badge>
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--fx-text)" }}>
                      {result.interpretation}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                    {[
                      { k: "Model Family", v: result.model_family },
                      { k: "Version", v: result.model_version },
                      { k: "Lifecycle", v: result.lifecycle_status },
                      { k: "Sector", v: result.sector ?? "Unavailable" },
                    ].map((it) => (
                      <div key={it.k} className="rounded-xl border p-2.5" style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)" }}>
                        <div className="text-[10px] font-semibold uppercase" style={{ color: "var(--fx-muted)" }}>{it.k}</div>
                        <div className="mt-0.5 truncate font-bold" style={{ color: "var(--fx-heading)" }}>{it.v}</div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              {/* Section C — Causal Historical Price & Volume Context */}
              <Card className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="sp-workspace-title">C. Historical Price & Volume Context</h2>
                    <p className="text-xs" style={{ color: "var(--fx-muted)" }}>
                      Actual local OHLCV bars ending strictly on {result.session_date} (`{result.price_history.source_file ?? "local archive"}`).
                    </p>
                  </div>
                  <Badge tone="success">Zero Future Lookahead</Badge>
                </div>
                <CausalPriceChart series={result.price_history.series ?? []} endDate={result.session_date} ticker={result.ticker} />
              </Card>

              {/* Section E — Feature Analysis & Exact TreeSHAP Contributions */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="sp-workspace-title">E. Local Feature Contributions</h2>
                    {result.local_contributions.available ? (
                      <Badge tone="aqua">Exact Math Verified</Badge>
                    ) : (
                      <Badge tone="neutral">Unavailable</Badge>
                    )}
                  </div>
                  {result.local_contributions.available && result.local_contributions.items ? (
                    <>
                      <LocalContributionChart
                        items={result.local_contributions.items}
                        baseValue={result.local_contributions.base_value}
                        method={result.local_contributions.method ?? "LOCAL_CONTRIBS"}
                        note={result.local_contributions.note}
                      />
                      {typeof result.local_contributions.booster_margin === "number" && (
                        <div className="rounded-xl border px-3 py-2 text-[11px] font-mono" style={{ background: "var(--fx-soft-mint)", borderColor: "var(--fx-border)", color: "#067B7E" }}>
                          Additive check: base + Σ(contribs) = {result.local_contributions.sum_check_margin?.toFixed(6)} vs booster margin = {result.local_contributions.booster_margin.toFixed(6)}
                        </div>
                      )}
                    </>
                  ) : (
                    <Callout tone="info" title="No Local SHAP Returned">
                      {result.local_contributions.reason ?? "Local feature attribution is only displayed when genuinely computed for the selected model."}
                    </Callout>
                  )}
                </Card>

                <Card className="lg:col-span-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="sp-workspace-title">Exact Input Features ({result.feature_schema_order.length})</h2>
                    <Badge tone="blue">{result.feature_schema_id}</Badge>
                  </div>
                  <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--fx-border)" }}>
                    <table className="w-full text-left text-xs">
                      <thead style={{ background: "var(--fx-surface-subtle)", color: "var(--fx-heading)" }}>
                        <tr>
                          <th className="px-3 py-2 font-bold">Feature</th>
                          <th className="px-3 py-2 font-bold text-right">Value</th>
                          <th className="px-3 py-2 font-bold">Definition</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: "var(--fx-border)" }}>
                        {result.feature_schema_order.map((col) => (
                          <tr key={col}>
                            <td className="px-3 py-2 font-mono font-semibold" style={{ color: "var(--fx-heading)" }}>{col}</td>
                            <td className="px-3 py-2 text-right font-mono">{fmtNum(result.features[col], 6)}</td>
                            <td className="px-3 py-2 text-[11px]" style={{ color: "var(--fx-muted)" }}>{FEATURE_GLOSSARY[col] ?? "Registered schema feature"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <details className="sp-raw-evidence">
                    <summary>Inspect raw inference payload & provenance JSON</summary>
                    <pre>{JSON.stringify({ features: result.features, provenance: result.provenance }, null, 2)}</pre>
                  </details>
                </Card>
              </div>

              {/* Section D & G — Model Intelligence & Governance */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="sp-workspace-title">D. Model Intelligence & Provenance</h2>
                    <Badge tone="success">{result.verification_status}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                    {[
                      { k: "Mean Year AUC", v: fmtNum(result.retrospective_metrics?.mean_year_auc, 4) },
                      { k: "Mean Year Brier", v: fmtNum(result.retrospective_metrics?.mean_year_brier, 4) },
                      { k: "Mean Log Loss", v: fmtNum(result.retrospective_metrics?.mean_year_log_loss, 4) },
                      { k: "Mean Rank IC", v: fmtNum(result.retrospective_metrics?.mean_year_rank_ic, 4) },
                    ].map((m) => (
                      <div key={m.k} className="rounded-xl border p-3" style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)" }}>
                        <div className="text-[10px] font-semibold uppercase" style={{ color: "var(--fx-muted)" }}>{m.k}</div>
                        <div className="mt-1 text-lg font-extrabold" style={{ color: "var(--fx-royal)" }}>{m.v}</div>
                      </div>
                    ))}
                  </div>
                  <dl className="sp-inspector-grid">
                    <div>
                      <dt>Artifact SHA-256</dt>
                      <dd className="font-mono text-[11px]">{result.artifact_sha256}</dd>
                    </div>
                    <div>
                      <dt>Dataset & Shard</dt>
                      <dd className="font-mono text-[11px]">{String(result.provenance.dataset_id)} · {String(result.provenance.shard_file)}</dd>
                    </div>
                    <div>
                      <dt>Shard SHA-256</dt>
                      <dd className="font-mono text-[11px]">{String(result.provenance.shard_sha256)}</dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <Link href="/app/studio" className="font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
                      Open Model Card in ML Studio →
                    </Link>
                    <Link href="/app/experiments" className="font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
                      Inspect Retrospective Experiments →
                    </Link>
                  </div>
                </Card>

                <Card className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="sp-workspace-title">G. Governance Panel</h2>
                    <Lock className="h-4 w-4 text-[#0AB7BA]" />
                  </div>
                  <div className="space-y-2 text-xs">
                    {[
                      ["Classification", String(result.governance_panel.replay_classification)],
                      ["Evidence Type", String(result.governance_panel.evidence_classification)],
                      ["Independent Validation", `${String(result.governance_panel.mature_untouched_sessions)} / ${String(result.governance_panel.required_mature_sessions)} mature`],
                      ["PIT Certified", String(result.governance_panel.pit_certified)],
                      ["Policy Lock", "SHADOW_ONLY · live_weight = 0.0"],
                      ["Official Ledger Modified", "false"],
                    ].map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2" style={{ borderColor: "var(--fx-border)", background: "var(--fx-surface-subtle)" }}>
                        <span style={{ color: "var(--fx-muted)" }}>{k}</span>
                        <strong className="font-mono text-[11px]" style={{ color: "var(--fx-heading)" }}>{v}</strong>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: COMPARE COMPATIBLE MODELS */}
      {activeTab === "compare" && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="sp-workspace-title">Compare Compatible Models on {ticker || "—"} ({sessionDate || "—"})</h2>
              <p className="text-xs" style={{ color: "var(--fx-muted)" }}>
                Select 2 to 6 persisted models trained on the exact same feature schema to score side-by-side.
              </p>
            </div>
            <Button
              disabled={!canInfer || compareKeys.length < 2 || !ticker || !sessionDate || compareMut.isPending}
              onClick={() => compareMut.mutate()}
            >
              <GitCompare className="h-4 w-4" /> {compareMut.isPending ? "Comparing…" : `Compare (${compareKeys.length})`}
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {eligibleModels.map((m) => {
              const key = `${m.model_id}@${m.version}`;
              const checked = compareKeys.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setCompareKeys((prev) =>
                      prev.includes(key) ? prev.filter((x) => x !== key) : prev.length < 6 ? [...prev, key] : prev
                    )
                  }
                  className="fx-focus-ring rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{
                    background: checked ? "var(--fx-soft-blue)" : "var(--fx-surface)",
                    borderColor: checked ? "var(--fx-royal)" : "var(--fx-border)",
                    color: checked ? "var(--fx-royal)" : "var(--fx-text)",
                  }}
                >
                  {checked ? "✓ " : ""}
                  {m.model_family} ({m.version})
                </button>
              );
            })}
          </div>
          {compareRes && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 pt-2">
              <div className="lg:col-span-6 overflow-x-auto rounded-xl border" style={{ borderColor: "var(--fx-border)" }}>
                <table className="sp-data-table">
                  <thead>
                    <tr>
                      <th>Model Family</th>
                      <th>Probability</th>
                      <th>Raw Score</th>
                      <th>Mean AUC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compareRes.comparisons.map((c) => (
                      <tr key={`${c.model_id}@${c.version}`}>
                        <td className="font-semibold">
                          {c.model_family ?? c.model_id}
                          {c.immutable_protected && <span className="ml-1 text-[#067B7E]">★</span>}
                        </td>
                        <td className="font-mono font-bold">{c.ok ? `${((c.research_probability ?? 0) * 100).toFixed(2)}%` : "Blocked"}</td>
                        <td className="font-mono">{c.ok ? fmtNum(c.raw_score, 5) : c.error_code}</td>
                        <td className="font-mono">{c.ok ? fmtNum(c.eval_metrics?.mean_year_auc, 4) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="lg:col-span-6">
                <BarMetricChart
                  data={compareRes.comparisons
                    .filter((c) => c.ok && typeof c.research_probability === "number")
                    .map((c) => ({
                      label: c.model_family ?? c.model_id,
                      value: Number(((c.research_probability ?? 0) * 100).toFixed(2)),
                    }))}
                  unit="%"
                  height={190}
                  ariaLabel="Model probability comparison chart"
                />
              </div>
            </div>
          )}
        </Card>
      )}

      {/* TAB 3: BOUNDED BATCH REPLAY */}
      {activeTab === "batch" && (
        <Card className="space-y-4">
          <div>
            <h2 className="sp-workspace-title">Bounded Batch Historical Replay (Max 20 Tickers)</h2>
            <p className="text-xs" style={{ color: "var(--fx-muted)" }}>
              Scores multiple verified tickers on {sessionDate || "selected date"} using {selectedModel?.model_family ?? "selected model"} ({selectedModel?.version ?? ""}). Missing or non-finite tickers are explicitly listed as rejected.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <Input
                aria-label="Batch tickers"
                value={batchInput}
                onChange={(e) => setBatchInput(e.target.value)}
                placeholder="CDP, ACM, … (comma-separated, up to 20)"
              />
            </div>
            <Button
              disabled={!canInfer || !selectedModel || !sessionDate || batchMut.isPending}
              onClick={() => batchMut.mutate()}
            >
              <Layers className="h-4 w-4" /> {batchMut.isPending ? "Scoring…" : "Run Batch Replay"}
            </Button>
          </div>
          {batchRes && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge tone="success">{batchRes.scored_count} scored</Badge>
                <Badge tone={batchRes.rejected_count ? "warning" : "neutral"}>{batchRes.rejected_count} rejected</Badge>
                <Badge tone="blue">{batchRes.latency_ms} ms</Badge>
              </div>
              <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--fx-border)" }}>
                <table className="sp-data-table">
                  <thead>
                    <tr>
                      <th>Ticker</th>
                      <th>Sector</th>
                      <th>Benchmark</th>
                      <th>Probability</th>
                      <th>Raw Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchRes.predictions.map((p) => (
                      <tr key={p.ticker}>
                        <td className="font-mono font-bold">{p.ticker}</td>
                        <td>{p.sector ?? "—"}</td>
                        <td>{p.benchmark_etf ?? "—"}</td>
                        <td className="font-mono font-bold" style={{ color: "var(--fx-royal)" }}>{(p.research_probability * 100).toFixed(2)}%</td>
                        <td className="font-mono">{fmtNum(p.raw_score, 5)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {batchRes.rejected.length > 0 && (
                <Callout tone="warning" title="Rejected Tickers (Fail-Closed)">
                  {batchRes.rejected.map((r) => `${r.ticker}: ${r.error_code}`).join(" · ")}
                </Callout>
              )}
            </div>
          )}
        </Card>
      )}

      {/* TAB 4: ORG-SCOPED HISTORY */}
      {activeTab === "history" && (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="sp-workspace-title">Organization Research Replay History</h2>
              <p className="text-xs" style={{ color: "var(--fx-muted)" }}>
                Stored inside your isolated enterprise database — never writes to the official V4 prospective capture ledger.
              </p>
            </div>
            <Badge tone="aqua">Org-Scoped</Badge>
          </div>
          {!historyQ.data?.items.length ? (
            <EmptyState title="No replays recorded yet" description="Run Analyze Stock on any verified observation to save an auditable org-scoped summary." />
          ) : (
            <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--fx-border)" }}>
              <table className="sp-data-table">
                <thead>
                  <tr>
                    <th>Time (UTC)</th>
                    <th>Ticker</th>
                    <th>Book</th>
                    <th>Session</th>
                    <th>Model</th>
                    <th>Probability</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {historyQ.data.items.map((h) => (
                    <tr key={h.history_id}>
                      <td className="font-mono whitespace-nowrap">{h.created_at_utc.slice(0, 19)}</td>
                      <td className="font-mono font-bold">{h.ticker}</td>
                      <td><Badge tone="blue">{h.book}</Badge></td>
                      <td className="font-mono">{h.session_date}</td>
                      <td>{h.model_family} ({h.model_version})</td>
                      <td className="font-mono font-bold">{(h.research_probability * 100).toFixed(2)}%</td>
                      <td>
                        {canInfer && (
                          <Button variant="ghost" size="sm" aria-label={`Delete ${h.history_id}`} onClick={() => delHistMut.mutate(h.history_id)}>
                            <Trash2 className="h-3.5 w-3.5 text-red-600" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </AppShell>
  );
}
