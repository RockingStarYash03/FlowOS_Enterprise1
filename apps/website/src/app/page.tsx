"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  Database,
  FileCheck2,
  FlaskConical,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge, Button, Card } from "@flowos/ui";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroIllustration } from "@/components/HeroIllustration";

const CAPABILITIES = [
  { icon: FlaskConical, title: "ML Studio & Registry", desc: "Searchable registry, version lineage, SHA-256 artifact checks, and bounded research inference.", href: "/ml-intelligence", tone: "#2459D9", bg: "var(--fx-soft-blue)" },
  { icon: BarChart3, title: "Quantitative Research", desc: "Separate Growth, Value, and Russell 2000 workspaces with honest baseline comparisons.", href: "/quantitative-research", tone: "#8266ED", bg: "var(--fx-soft-violet)" },
  { icon: Database, title: "Data Intelligence", desc: "Read-only warehouse lineage, freshness checks, and open ACQ-01..04 PIT blocker tracking.", href: "/data-intelligence", tone: "#0AB7BA", bg: "var(--fx-soft-mint)" },
  { icon: ShieldCheck, title: "Model Governance", desc: "Immutable SHADOW_ONLY locks enforced server-side across all 8 enterprise RBAC roles.", href: "/model-governance", tone: "#2459D9", bg: "var(--fx-soft-blue)" },
  { icon: Activity, title: "MLOps & Resilience", desc: "Feature drift, incident tracking, backup checks, and verified pipeline recovery status.", href: "/mlops-monitoring", tone: "#8266ED", bg: "var(--fx-soft-violet)" },
  { icon: FileCheck2, title: "Prospective Validation", desc: "Track immutable shadow captures toward the 120 mature untouched-session requirement.", href: "/research/russell-2000", tone: "#0AB7BA", bg: "var(--fx-soft-mint)" },
];

const WORKFLOW_STEPS = [
  { step: "01", title: "Verify Identity & MFA", desc: "Create an account, confirm email, enroll TOTP MFA (or passkey), and await organization approval." },
  { step: "02", title: "Inspect Data & Lineage", desc: "Confirm warehouse freshness, feature schemas, and unresolved external PIT acquisition status." },
  { step: "03", title: "Evaluate With Discipline", desc: "Compare model families against fixed baselines on purged folds with multiple-testing controls." },
  { step: "04", title: "Monitor & Govern", desc: "Audit immutable shadow captures, drift telemetry, and security logs without exposing sealed outcomes." },
];

const PREVIEW_TABS = [
  {
    id: "overview",
    label: "Executive Overview",
    headline: "Unified operational, model, and validation health",
    points: [
      "Research Target: 4.0.0-rc.2-research (PASS_LOCAL_RESEARCH_ACCEPTANCE)",
      "Governance: SHADOW_ONLY · live_weight = 0.0 · trading disabled",
      "Prospective Progress: 1 official capture (2026-12-29), 0 / 120 mature untouched",
    ],
  },
  {
    id: "security",
    label: "Identity & RBAC",
    headline: "Mandatory server-side MFA and tenant separation",
    points: [
      "8 role profiles with explicit cross-organization access denial",
      "Argon2id passwords, encrypted TOTP secrets, 10 single-use recovery codes",
      "Zero V4 backend tokens ever sent to client JavaScript",
    ],
  },
  {
    id: "science",
    label: "Scientific Honesty",
    headline: "Transparent findings including null results",
    points: [
      "Phase 26 evaluated 21 configurations across 11 model families",
      "Growth, Value & Russell all returned RETAIN_FIXED_BASELINE",
      "PIT certification remains false pending ACQ-01 through ACQ-04",
    ],
  },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("overview");
  const currentTab = PREVIEW_TABS.find((t) => t.id === activeTab) ?? PREVIEW_TABS[0];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1">
        {/* Hero */}
        <section className="fx-hero-bg border-b" style={{ borderColor: "var(--fx-border)" }}>
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
            <div className="lg:col-span-6">
              <div className="mb-4 inline-flex flex-wrap items-center gap-2">
                <Badge tone="aqua">
                  <Sparkles className="h-3 w-3" />
                  FlowOS Spectrum · Enterprise 1.0
                </Badge>
                <Badge tone="blue">SHADOW_ONLY</Badge>
              </div>
              <h1
                className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[54px]"
                style={{ color: "var(--fx-heading)", lineHeight: 1.08 }}
              >
                Intelligence, research and trust.{" "}
                <span className="fx-spectrum-text">In one system.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: "var(--fx-muted)" }}>
                A unified platform for machine learning research, data intelligence, model governance, and responsible quantitative analysis.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/auth/signup">
                  <Button size="lg">
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/request-demo">
                  <Button variant="secondary" size="lg">
                    Request a Demo
                  </Button>
                </Link>
                <Link href="/platform" className="px-2 py-2 text-sm font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
                  Explore architecture
                </Link>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium" style={{ color: "var(--fx-muted)" }}>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#2459D9]" />
                  Mandatory TOTP MFA
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-[#8266ED]" />
                  8-Role Tenant RBAC
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0AB7BA]" />
                  Read-Only ML Warehouse
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <HeroIllustration />
            </div>
          </div>
        </section>

        {/* Interactive Preview Section */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge tone="violet">Interactive Product Preview</Badge>
              <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: "var(--fx-heading)" }}>
                Designed for clarity across research, engineering, and risk.
              </h2>
            </div>
            <p className="max-w-xs text-xs" style={{ color: "var(--fx-muted)" }}>
              Summary snapshot of verified Phase 30 state. Live workspace endpoints require an MFA-verified session.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {PREVIEW_TABS.map((t) => {
              const active = t.id === activeTab;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className="fx-focus-ring rounded-xl border px-4 py-2 text-sm font-semibold transition cursor-pointer"
                  style={{
                    background: active ? "var(--fx-royal)" : "var(--fx-surface)",
                    borderColor: active ? "var(--fx-royal)" : "var(--fx-border)",
                    color: active ? "#FFFFFF" : "var(--fx-heading)",
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <Card className="mt-4 p-6 sm:p-8" padding="p-0">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h3 className="text-xl font-bold" style={{ color: "var(--fx-heading)" }}>
                  {currentTab.headline}
                </h3>
                <ul className="mt-4 space-y-3">
                  {currentTab.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-sm" style={{ color: "var(--fx-text)" }}>
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0AB7BA]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                {[
                  { k: "Registered Models", v: "32", c: "#2459D9", bg: "var(--fx-soft-blue)" },
                  { k: "Persisted Binaries", v: "23", c: "#6043D6", bg: "var(--fx-soft-violet)" },
                  { k: "RBAC Roles", v: "8", c: "#067B7E", bg: "var(--fx-soft-mint)" },
                  { k: "Live Weight", v: "0.0", c: "#173B81", bg: "var(--fx-surface-subtle)" },
                ].map((m) => (
                  <div key={m.k} className="rounded-2xl border p-4" style={{ background: m.bg, borderColor: "var(--fx-border)" }}>
                    <div className="text-[11px] font-semibold" style={{ color: "var(--fx-muted)" }}>
                      {m.k}
                    </div>
                    <div className="mt-1 text-2xl font-extrabold" style={{ color: m.c }}>
                      {m.v}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </section>

        {/* Capabilities Grid */}
        <section className="border-y py-14" style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)" }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <Badge tone="blue">Platform Capabilities</Badge>
              <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: "var(--fx-heading)" }}>
                Every layer built for auditability and repeatable research.
              </h2>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map(({ icon: Icon, title, desc, href, tone, bg }) => (
                <Link key={title} href={href} className="group block">
                  <Card className="h-full transition group-hover:-translate-y-0.5 group-hover:shadow-md">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl" style={{ background: bg, color: tone }}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-lg font-bold" style={{ color: "var(--fx-heading)" }}>
                      {title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--fx-muted)" }}>
                      {desc}
                    </p>
                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold" style={{ color: tone }}>
                      Learn more <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <Badge tone="aqua">Research & Access Workflow</Badge>
          <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: "var(--fx-heading)" }}>
            From verified sign-in to governed insight.
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((w) => (
              <Card key={w.step}>
                <div className="fx-spectrum-text text-3xl font-black">{w.step}</div>
                <h3 className="mt-2 text-base font-bold" style={{ color: "var(--fx-heading)" }}>
                  {w.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--fx-muted)" }}>
                  {w.desc}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Documentation + CTA Band */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div
            className="overflow-hidden rounded-[28px] border p-8 sm:p-12"
            style={{ background: "var(--fx-gradient-soft)", borderColor: "var(--fx-border)" }}
          >
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--fx-royal)" }}>
                  <BookOpen className="h-4 w-4" />
                  Transparent Local Research Platform
                </div>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: "var(--fx-heading)" }}>
                  Inspect the architecture, test mandatory MFA, or schedule a stakeholder walkthrough.
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed" style={{ color: "var(--fx-text)" }}>
                  Zero fabricated testimonials. Zero live trading claims. Full access to product documentation, API specs, and governance boundaries.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
                <Link href="/docs">
                  <Button variant="secondary" size="lg">
                    Read Docs
                  </Button>
                </Link>
                <Link href="/auth/signup">
                  <Button size="lg">
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
