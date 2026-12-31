"use client";

import React from "react";

/**
 * Original FlowOS Spectrum geometric intelligence artwork (no copied proprietary visuals, zero fake live numbers).
 */
export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-[540px]" aria-hidden="true">
      <div
        className="absolute -inset-4 rounded-[32px] opacity-60 blur-2xl"
        style={{ background: "linear-gradient(135deg, rgba(36,89,217,0.22), rgba(130,102,237,0.20), rgba(10,183,186,0.20))" }}
      />
      <div className="fx-glass relative overflow-hidden rounded-[26px] p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b pb-3" style={{ borderColor: "var(--fx-border)" }}>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2459D9]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#8266ED]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#0AB7BA]" />
            <span className="ml-2 text-xs font-semibold" style={{ color: "var(--fx-heading)" }}>
              Research Workspace Preview
            </span>
          </div>
          <span
            className="rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide"
            style={{ background: "var(--fx-soft-mint)", color: "#067B7E" }}
          >
            SHADOW_ONLY
          </span>
        </div>

        {/* Abstract Architecture Graph */}
        <svg viewBox="0 0 460 220" className="w-full" fill="none">
          <defs>
            <linearGradient id="fxHeroLine" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2459D9" />
              <stop offset="50%" stopColor="#8266ED" />
              <stop offset="100%" stopColor="#0AB7BA" />
            </linearGradient>
            <linearGradient id="fxHeroFill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2459D9" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0AB7BA" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {[40, 85, 130, 175].map((y) => (
            <line key={y} x1="16" y1={y} x2="444" y2={y} stroke="#DCE5F7" strokeDasharray="4 4" strokeWidth="1" />
          ))}
          <path d="M24,168 C74,158 104,116 154,122 C204,128 232,74 282,82 C332,90 368,48 436,56 L436,192 L24,192 Z" fill="url(#fxHeroFill)" />
          <path d="M24,168 C74,158 104,116 154,122 C204,128 232,74 282,82 C332,90 368,48 436,56" stroke="url(#fxHeroLine)" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M24,176 C84,166 132,148 184,142 C244,136 284,118 338,108 C384,98 410,94 436,88" stroke="#8266ED" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />
          {[
            { cx: 154, cy: 122, fill: "#2459D9" },
            { cx: 282, cy: 82, fill: "#8266ED" },
            { cx: 436, cy: 56, fill: "#0AB7BA" },
          ].map((pt, i) => (
            <g key={i}>
              <circle cx={pt.cx} cy={pt.cy} r="9" fill={pt.fill} fillOpacity="0.16" />
              <circle cx={pt.cx} cy={pt.cy} r="4.5" fill="#FFFFFF" stroke={pt.fill} strokeWidth="2.5" />
            </g>
          ))}
          <rect x="24" y="14" width="128" height="24" rx="12" fill="#E8EFFF" />
          <text x="88" y="30" textAnchor="middle" fontSize="10" fontWeight="600" fill="#173B81">
            Illustrative Layout
          </text>
        </svg>

        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {[
            { label: "Governance", value: "Fail-Closed", bg: "var(--fx-soft-blue)", color: "#2459D9" },
            { label: "Research Books", value: "3 Books", bg: "var(--fx-soft-violet)", color: "#6043D6" },
            { label: "Identity Gate", value: "MFA Enforced", bg: "var(--fx-soft-mint)", color: "#067B7E" },
          ].map((card) => (
            <div key={card.label} className="rounded-xl p-2.5" style={{ background: card.bg }}>
              <div className="text-[10px] font-medium" style={{ color: "var(--fx-muted)" }}>
                {card.label}
              </div>
              <div className="mt-0.5 text-xs font-bold" style={{ color: card.color }}>
                {card.value}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px]" style={{ color: "var(--fx-muted)" }}>
          Illustrative product preview — live research records require an email-verified, MFA-authenticated workspace session.
        </p>
      </div>
    </div>
  );
}
