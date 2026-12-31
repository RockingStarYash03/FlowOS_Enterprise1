/**
 * FlowOS Spectrum Interactive SVG Data Visualization Primitives
 * Clean, responsive, zero-bloat, accessible charts with interactive tooltips.
 */
"use client";

import React, { useState } from "react";

export type BarDatum = {
  label: string;
  value: number;
  color?: string;
  hint?: string;
};

const PALETTE = ["#2459D9", "#8266ED", "#0AB7BA", "#4E7FF0", "#A08AF5", "#29CBCF"];

export function ProgressRing({
  value,
  max,
  size = 112,
  strokeWidth = 10,
  label,
  sublabel,
}: {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}) {
  const safeMax = Math.max(1, max);
  const pct = Math.max(0, Math.min(1, value / safeMax));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const dash = circ * (1 - pct);
  const gradId = `fx-ring-${size}-${Math.round(pct * 100)}`;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `${value} of ${max}`}>
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2459D9" />
            <stop offset="55%" stopColor="#8266ED" />
            <stop offset="100%" stopColor="#0AB7BA" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--fx-soft-blue)" strokeWidth={strokeWidth} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={dash}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 450ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-bold tracking-tight" style={{ color: "var(--fx-heading)" }}>
          {label ?? `${value}/${max}`}
        </span>
        {sublabel && <span className="text-[11px]" style={{ color: "var(--fx-muted)" }}>{sublabel}</span>}
      </div>
    </div>
  );
}

export function BarMetricChart({
  data,
  height = 220,
  unit = "",
  ariaLabel = "Comparison bar chart",
}: {
  data: BarDatum[];
  height?: number;
  unit?: string;
  ariaLabel?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  if (!data.length) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-dashed py-10 text-sm" style={{ borderColor: "var(--fx-border)", color: "var(--fx-muted)" }}>
        No chart observations available.
      </div>
    );
  }
  const maxVal = Math.max(...data.map((d) => Math.abs(d.value)), 1e-6);

  return (
    <div className="w-full" role="img" aria-label={ariaLabel}>
      <div className="relative flex items-end gap-3 rounded-xl p-4" style={{ height, background: "var(--fx-surface-subtle)", border: "1px solid var(--fx-border)" }}>
        {data.map((d, idx) => {
          const pct = Math.max(4, (Math.abs(d.value) / maxVal) * 100);
          const color = d.color ?? PALETTE[idx % PALETTE.length];
          const isH = hovered === idx;
          return (
            <button
              key={d.label}
              type="button"
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(idx)}
              onBlur={() => setHovered(null)}
              className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5 bg-transparent p-0 focus:outline-none"
              aria-label={`${d.label}: ${d.value}${unit}`}
            >
              {isH && (
                <div
                  className="pointer-events-none absolute -top-2 z-20 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium shadow-lg"
                  style={{ background: "#173B81", color: "#FFFFFF" }}
                >
                  {d.label}: {d.value.toLocaleString()}{unit}
                  {d.hint ? ` · ${d.hint}` : ""}
                </div>
              )}
              <div className="flex w-full flex-1 items-end justify-center">
                <div
                  className="w-full max-w-[44px] rounded-t-lg transition-all duration-200"
                  style={{
                    height: `${pct}%`,
                    background: `linear-gradient(180deg, ${color} 0%, ${color}BB 100%)`,
                    opacity: hovered === null || isH ? 1 : 0.55,
                    transform: isH ? "scaleY(1.03)" : "scaleY(1)",
                    transformOrigin: "bottom",
                  }}
                />
              </div>
              <span className="max-w-full truncate text-[11px] font-medium" style={{ color: "var(--fx-muted)" }}>
                {d.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AreaTrendChart({
  points,
  labels,
  color = "#2459D9",
  height = 170,
  ariaLabel = "Trend chart",
}: {
  points: number[];
  labels?: string[];
  color?: string;
  height?: number;
  ariaLabel?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (points.length < 2) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-dashed py-8 text-sm" style={{ borderColor: "var(--fx-border)", color: "var(--fx-muted)" }}>
        Insufficient points for trend visualization.
      </div>
    );
  }
  const w = 560;
  const pad = 16;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(max - min, 1e-6);
  const coords = points.map((v, i) => ({
    x: pad + (i / (points.length - 1)) * (w - pad * 2),
    y: height - pad - ((v - min) / span) * (height - pad * 2),
    v,
    lbl: labels?.[i] ?? `#${i + 1}`,
  }));
  const lineD = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const areaD = `${lineD} L${coords[coords.length - 1].x.toFixed(1)},${(height - pad).toFixed(1)} L${coords[0].x.toFixed(1)},${(height - pad).toFixed(1)} Z`;
  const gid = `fx-area-${color.replace("#", "")}`;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full overflow-visible" role="img" aria-label={ariaLabel}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.26" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaD} fill={`url(#${gid})`} />
        <path d={lineD} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((c, i) => (
          <g key={i}>
            <circle
              cx={c.x}
              cy={c.y}
              r={hoverIdx === i ? 5.5 : 3.2}
              fill={hoverIdx === i ? "#FFFFFF" : color}
              stroke={color}
              strokeWidth="2"
              style={{ cursor: "pointer" }}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          </g>
        ))}
      </svg>
      {hoverIdx !== null && coords[hoverIdx] && (
        <div
          className="mt-1 inline-flex items-center gap-2 rounded-lg px-2.5 py-1 text-xs font-medium"
          style={{ background: "var(--fx-soft-blue)", color: "var(--fx-heading)" }}
        >
          <span>{coords[hoverIdx].lbl}:</span>
          <strong>{coords[hoverIdx].v.toFixed(4)}</strong>
        </div>
      )}
    </div>
  );
}
