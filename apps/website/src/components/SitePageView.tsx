import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronRight } from "lucide-react";
import { Badge, Button, Callout, Card } from "@flowos/ui";
import type { SitePageSpec } from "@/lib/site-pages";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function SitePageView({ spec }: { spec: SitePageSpec }) {
  const accentColor =
    spec.accent === "violet" ? "#8266ED" : spec.accent === "aqua" ? "#0AB7BA" : "#2459D9";
  const badgeTone = spec.accent === "violet" ? "violet" : spec.accent === "aqua" ? "aqua" : "blue";

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <section className="fx-hero-bg border-b" style={{ borderColor: "var(--fx-border)" }}>
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <nav className="mb-5 flex items-center gap-1.5 text-xs font-medium" aria-label="Breadcrumb" style={{ color: "var(--fx-muted)" }}>
              <Link href="/" className="hover:text-[#2459D9]">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span>{spec.category}</span>
            </nav>
            <Badge tone={badgeTone}>{spec.badge}</Badge>
            <h1 className="mt-4 max-w-4xl text-3xl font-extrabold tracking-tight sm:text-5xl" style={{ color: "var(--fx-heading)", lineHeight: 1.12 }}>
              {spec.title}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-relaxed sm:text-lg" style={{ color: "var(--fx-muted)" }}>
              {spec.subtitle}
            </p>
            {(spec.primaryCta || spec.secondaryCta) && (
              <div className="mt-7 flex flex-wrap items-center gap-3">
                {spec.primaryCta && (
                  <Link href={spec.primaryCta.href}>
                    <Button size="lg">
                      {spec.primaryCta.label}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
                {spec.secondaryCta && (
                  <Link href={spec.secondaryCta.href}>
                    <Button variant="secondary" size="lg">
                      {spec.secondaryCta.label}
                    </Button>
                  </Link>
                )}
              </div>
            )}

            {spec.facts && (
              <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {spec.facts.map((f) => (
                  <Card key={f.label} className="relative overflow-hidden">
                    <div className="absolute inset-x-0 top-0 h-1" style={{ background: accentColor }} />
                    <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--fx-muted)" }}>
                      {f.label}
                    </div>
                    <div className="mt-1.5 text-2xl font-extrabold tracking-tight" style={{ color: "var(--fx-heading)" }}>
                      {f.value}
                    </div>
                    <div className="mt-1 text-xs" style={{ color: "var(--fx-muted)" }}>
                      {f.note}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
          {spec.callout && (
            <Callout tone={spec.callout.tone ?? "info"} title={spec.callout.title}>
              {spec.callout.text}
            </Callout>
          )}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {spec.sections.map((sec, i) => {
              const barColor =
                sec.accent === "violet" ? "#8266ED" : sec.accent === "aqua" ? "#0AB7BA" : "#2459D9";
              return (
                <Card key={sec.heading} className={spec.sections.length === 1 || (spec.sections.length === 3 && i === 0) ? "lg:col-span-2" : ""}>
                  <div className="mb-3 h-1 w-12 rounded-full" style={{ background: barColor }} />
                  <h2 className="text-xl font-bold" style={{ color: "var(--fx-heading)" }}>
                    {sec.heading}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--fx-text)" }}>
                    {sec.body}
                  </p>
                  {sec.bullets && (
                    <ul className="mt-4 space-y-2.5">
                      {sec.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2.5 text-sm leading-relaxed" style={{ color: "var(--fx-text)" }}>
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: barColor }} />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              );
            })}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
