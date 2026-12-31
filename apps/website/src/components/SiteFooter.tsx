import React from "react";
import Link from "next/link";
import { BrandLogo } from "@flowos/ui";

const FOOTER_GROUPS = [
  {
    title: "Platform",
    links: [
      ["Home", "/"],
      ["Product films", "/films"],
      ["Platform Overview", "/platform"],
      ["System Architecture", "/architecture"],
      ["ML Intelligence", "/ml-intelligence"],
      ["Data Intelligence", "/data-intelligence"],
      ["MLOps & Monitoring", "/mlops-monitoring"],
      ["Model Governance", "/model-governance"],
      ["System Status", "/status"],
    ],
  },
  {
    title: "Research",
    links: [
      ["Quantitative Research", "/quantitative-research"],
      ["Growth Research", "/research/growth"],
      ["Value Research", "/research/value"],
      ["Russell 2000", "/research/russell-2000"],
      ["Methodology", "/methodology"],
      ["Research Insights", "/insights"],
    ],
  },
  {
    title: "Developers",
    links: [
      ["Product Docs", "/docs"],
      ["Developer API Docs", "/developers/api"],
      ["Resource Center", "/resources"],
      ["Release Notes", "/releases"],
      ["Enterprise Solutions", "/enterprise-solutions"],
      ["Research Teams", "/solutions/research-teams"],
      ["ML Engineering", "/solutions/ml-engineering"],
      ["Risk & Compliance", "/solutions/risk-compliance"],
      ["Membership Plans", "/pricing"],
      ["Security & Trust", "/security"],
    ],
  },
  {
    title: "Company & Legal",
    links: [
      ["About FlowOS", "/about"],
      ["Contact", "/contact"],
      ["Request a Demo", "/request-demo"],
      ["FAQ", "/faq"],
      ["Privacy Policy", "/privacy"],
      ["Terms of Use", "/terms"],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t" style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)" }}>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <BrandLogo />
            <p className="mt-3 max-w-xs text-sm leading-relaxed" style={{ color: "var(--fx-muted)" }}>
              A unified platform for machine learning research, data intelligence, model governance, and responsible quantitative analysis.
            </p>
            <div
              className="mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold"
              style={{ borderColor: "var(--fx-border)", background: "var(--fx-soft-mint)", color: "#067B7E" }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#0AB7BA]" />
              SHADOW_ONLY · Local Research Environment
            </div>
          </div>

          {FOOTER_GROUPS.map((g) => (
            <div key={g.title}>
              <h3 className="text-xs font-bold uppercase tracking-[0.1em]" style={{ color: "var(--fx-heading)" }}>
                {g.title}
              </h3>
              <ul className="mt-3 space-y-2">
                {g.links.map(([label, href]) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-sm transition hover:text-[#2459D9]"
                      style={{ color: "var(--fx-muted)" }}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div
          className="mt-10 flex flex-col items-start justify-between gap-3 border-t pt-6 text-xs sm:flex-row sm:items-center"
          style={{ borderColor: "var(--fx-border)", color: "var(--fx-muted)" }}
        >
          <p>
            FlowOS Enterprise 1.0.0-enterprise-local · Not investment advice · Trading execution disabled · Non-PIT certified research environment.
          </p>
          <p className="shrink-0">No external trackers · Loopback default</p>
        </div>
      </div>
    </footer>
  );
}
