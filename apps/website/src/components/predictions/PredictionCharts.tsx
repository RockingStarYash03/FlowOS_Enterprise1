"use client";

import React, { useState } from "react";

export type OhlcvPoint = {
  date: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
};

export type LocalContribItem = {
  feature: string;
  value: number;
  contribution: number;
};

export function ProbabilityGauge({ probability, size = 168 }: { probability: number; size?: number }) {
  const pct = Math.max(0, Math.min(1, probability));
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const arc = circ * 0.75;
  const offset = arc * (1 - pct);
  const cx = size / 2;
  const cy = size / 2;
  const pctText = (pct * 100).toFixed(2);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Estimated research probability ${pctText} percent`}>
        <defs>
          <linearGradient id="piGaugeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2459D9" />
            <stop offset="52%" stopColor="#8266ED" />
            <stop offset="100%" stopColor="#0AB7BA" />
          </linearGradient>
        </defs>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="var(--fx-soft-blue)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${arc} ${circ}`}
          transform={`rotate(135 ${cx} ${cy})`}
        />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="url(#piGaugeGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${arc} ${circ}`}
          strokeDashoffset={offset}
          transform={`rotate(135 ${cx} ${cy})`}
          style={{ transition: "stroke-dashoffset 550ms cubic-bezier(.22,1,.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pt-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--fx-muted)" }}>
          Probability
        </span>
        <span className="text-3xl font-extrabold tracking-tight" style={{ color: "var(--fx-heading)" }}>
          {pctText}%
        </span>
        <span className="mt-0.5 text-[10px] font-semibold" style={{ color: "var(--fx-aqua)" }}>
          Research score
        </span>
      </div>
    </div>
  );
}

export function CausalPriceChart({
  series,
  endDate,
  ticker,
}: {
  series: OhlcvPoint[];
  endDate: string;
  ticker: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const valid = series.filter((p) => typeof p.close === "number" && Number.isFinite(p.close));
  if (valid.length < 2) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center text-xs" style={{ borderColor: "var(--fx-border)", color: "var(--fx-muted)" }}>
        Insufficient causal OHLCV bars on or before {endDate} to plot price history.
      </div>
    );
  }

  const w = 680;
  const hPrice = 195;
  const hVol = 52;
  const padX = 14;
  const padY = 16;
  const closes = valid.map((p) => p.close as number);
  const minC = Math.min(...closes);
  const maxC = Math.max(...closes);
  const spanC = Math.max(maxC - minC, 1e-6);
  const vols = valid.map((p) => (typeof p.volume === "number" && Number.isFinite(p.volume) ? p.volume : 0));
  const maxV = Math.max(...vols, 1);

  const pts = valid.map((p, i) => ({
    x: padX + (i / (valid.length - 1)) * (w - padX * 2),
    y: hPrice - padY - (((p.close as number) - minC) / spanC) * (hPrice - padY * 2),
    vH: (vols[i] / maxV) * (hVol - 6),
    p,
  }));

  const lineD = pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
  const areaD = `${lineD} L${pts[pts.length - 1].x.toFixed(1)},${(hPrice - padY).toFixed(1)} L${pts[0].x.toFixed(1)},${(hPrice - padY).toFixed(1)} Z`;
  const active = hoverIdx !== null ? pts[hoverIdx] : pts[pts.length - 1];
  const barW = Math.max(2, (w - padX * 2) / valid.length - 2);
  const firstClose = closes[0];
  const lastClose = closes[closes.length - 1];
  const periodRet = firstClose > 0 ? ((lastClose - firstClose) / firstClose) * 100 : 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold" style={{ color: "var(--fx-heading)" }}>
            {active.p.date}
          </span>
          <span style={{ color: "var(--fx-text)" }}>
            Close: <strong>${active.p.close?.toFixed(2)}</strong>
          </span>
          {active.p.open !== null && <span style={{ color: "var(--fx-muted)" }}>O: ${active.p.open.toFixed(2)}</span>}
          {active.p.high !== null && <span style={{ color: "var(--fx-muted)" }}>H: ${active.p.high.toFixed(2)}</span>}
          {active.p.low !== null && <span style={{ color: "var(--fx-muted)" }}>L: ${active.p.low.toFixed(2)}</span>}
          {active.p.volume !== null && (
            <span style={{ color: "var(--fx-muted)" }}>Vol: {Math.round(active.p.volume).toLocaleString()}</span>
          )}
        </div>
        <span
          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
          style={{
            background: periodRet >= 0 ? "var(--fx-success-bg)" : "var(--fx-danger-bg)",
            color: periodRet >= 0 ? "var(--fx-success)" : "var(--fx-danger)",
          }}
        >
          {valid.length}d trailing: {periodRet >= 0 ? "+" : ""}
          {periodRet.toFixed(2)}%
        </span>
      </div>

      <div className="rounded-2xl border p-3" style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)" }}>
        <svg viewBox={`0 0 ${w} ${hPrice + hVol + 10}`} className="w-full" role="img" aria-label={`Causal price and volume chart for ${ticker} ending ${endDate}`}>
          <defs>
            <linearGradient id="piPriceFill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2459D9" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#0AB7BA" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="piPriceLine" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2459D9" />
              <stop offset="55%" stopColor="#8266ED" />
              <stop offset="100%" stopColor="#0AB7BA" />
            </linearGradient>
          </defs>
          {[0.2, 0.5, 0.8].map((f) => {
            const gy = padY + f * (hPrice - padY * 2);
            return <line key={f} x1={padX} y1={gy} x2={w - padX} y2={gy} stroke="var(--fx-border)" strokeDasharray="4 4" strokeWidth="1" />;
          })}
          <path d={areaD} fill="url(#piPriceFill)" />
          <path d={lineD} fill="none" stroke="url(#piPriceLine)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          {/* Volume strip */}
          {pts.map((pt, i) => (
            <rect
              key={`v-${pt.p.date}`}
              x={pt.x - barW / 2}
              y={hPrice + hVol - pt.vH}
              width={barW}
              height={Math.max(1.5, pt.vH)}
              rx={1.5}
              fill={hoverIdx === i ? "#2459D9" : "#9DB6EE"}
              opacity={hoverIdx === i ? 0.95 : 0.55}
            />
          ))}
          {/* Interactive hit targets */}
          {pts.map((pt, i) => (
            <rect
              key={`h-${pt.p.date}`}
              x={pt.x - Math.max(4, barW / 2 + 2)}
              y={0}
              width={Math.max(8, barW + 4)}
              height={hPrice + hVol}
              fill="transparent"
              style={{ cursor: "crosshair" }}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          ))}
          <circle cx={active.x} cy={active.y} r="5.5" fill="#FFFFFF" stroke="#2459D9" strokeWidth="2.5" />
          <line x1={active.x} y1={padY} x2={active.x} y2={hPrice + hVol} stroke="#8266ED" strokeDasharray="3 3" strokeWidth="1" opacity="0.5" />
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ color: "var(--fx-muted)" }}>
        <span>
          Window: {valid[0].date} → {valid[valid.length - 1].date}
        </span>
        <span>Strictly causal: zero bars after {endDate}</span>
      </div>
    </div>
  );
}

export function LocalContributionChart({
  items,
  baseValue,
  method,
  note,
}: {
  items: LocalContribItem[];
  baseValue?: number;
  method: string;
  note?: string;
}) {
  const maxAbs = Math.max(...items.map((it) => Math.abs(it.contribution)), 1e-6);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono font-bold" style={{ color: "var(--fx-royal)" }}>
          {method}
        </span>
        {typeof baseValue === "number" && (
          <span style={{ color: "var(--fx-muted)" }}>
            Base log-odds margin: <strong style={{ color: "var(--fx-heading)" }}>{baseValue.toFixed(4)}</strong>
          </span>
        )}
      </div>

      <div className="space-y-2">
        {items.map((it) => {
          const pos = it.contribution >= 0;
          const widthPct = Math.max(2, (Math.abs(it.contribution) / maxAbs) * 100);
          return (
            <div key={it.feature} className="grid grid-cols-12 items-center gap-2 text-xs">
              <div className="col-span-4 sm:col-span-3 truncate font-mono font-semibold" style={{ color: "var(--fx-heading)" }}>
                {it.feature}
              </div>
              <div className="col-span-5 sm:col-span-6 flex items-center gap-2">
                <div className="relative h-5 w-full overflow-hidden rounded-lg" style={{ background: "var(--fx-surface-subtle)", border: "1px solid var(--fx-border)" }}>
                  <div className="absolute inset-y-0 left-1/2 w-px" style={{ background: "var(--fx-border-strong)" }} />
                  <div
                    className="absolute inset-y-0.5 rounded-md transition-all"
                    style={{
                      width: `${widthPct / 2}%`,
                      left: pos ? "50%" : `${50 - widthPct / 2}%`,
                      background: pos ? "linear-gradient(90deg,#2459D9,#0AB7BA)" : "linear-gradient(90deg,#8266ED,#D9468F)",
                    }}
                  />
                </div>
              </div>
              <div
                className="col-span-3 text-right font-mono font-bold"
                style={{ color: pos ? "#067B7E" : "#9D174D" }}
              >
                {pos ? "+" : ""}
                {it.contribution.toFixed(4)}
              </div>
            </div>
          );
        })}
      </div>
      {note && (
        <p className="text-[11px] leading-relaxed" style={{ color: "var(--fx-muted)" }}>
          {note}
        </p>
      )}
    </div>
  );
}
