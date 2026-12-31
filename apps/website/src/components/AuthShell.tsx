"use client";

import React from "react";
import Link from "next/link";
import { Check, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { Badge, BrandLogo } from "@flowos/ui";
import { ThemeToggle } from "./ThemeToggle";

const STEPS = [
  { id: 1, label: "Account" },
  { id: 2, label: "Verify Email" },
  { id: 3, label: "Enroll MFA" },
  { id: 4, label: "Verify MFA" },
  { id: 5, label: "Access Approval" },
];

export function AuthShell({
  title,
  subtitle,
  activeStep,
  children,
}: {
  title: string;
  subtitle: string;
  activeStep?: number;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      {/* Left Spectrum Brand Column */}
      <aside
        className="hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between p-10 border-r"
        style={{ background: "var(--fx-gradient-soft)", borderColor: "var(--fx-border)" }}
      >
        <div className="flex items-center justify-between">
          <Link href="/" className="fx-focus-ring rounded-lg">
            <BrandLogo />
          </Link>
          <Badge tone="aqua">SHADOW_ONLY</Badge>
        </div>

        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "var(--fx-surface)", color: "var(--fx-royal)" }}>
            <Sparkles className="h-3.5 w-3.5" />
            Mandatory Defense-in-Depth Onboarding
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight" style={{ color: "var(--fx-heading)", lineHeight: 1.15 }}>
            Verified identity before any research data is unlocked.
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: "var(--fx-text)" }}>
            Every protected FlowOS Enterprise endpoint independently checks session cookie integrity, verified email status, authenticator MFA evidence, active organization membership, and least-privilege RBAC.
          </p>

          <div className="space-y-2.5 pt-2">
            {STEPS.map((st) => {
              const done = activeStep !== undefined && st.id < activeStep;
              const current = activeStep === st.id;
              return (
                <div
                  key={st.id}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium border"
                  style={{
                    background: current ? "var(--fx-surface)" : "rgba(255,255,255,0.48)",
                    borderColor: current ? "var(--fx-royal)" : "var(--fx-border)",
                    color: done || current ? "var(--fx-heading)" : "var(--fx-muted)",
                  }}
                >
                  <span
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold"
                    style={{
                      background: done ? "#059669" : current ? "var(--fx-royal)" : "var(--fx-soft-blue)",
                      color: done || current ? "#FFFFFF" : "var(--fx-heading)",
                    }}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : st.id}
                  </span>
                  <span>{st.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium" style={{ color: "var(--fx-muted)" }}>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-[#2459D9]" /> Argon2id + HttpOnly Cookie
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0AB7BA]" /> Loopback Only
          </span>
        </div>
      </aside>

      {/* Right Interactive Form Column */}
      <main id="main-content" className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-10" style={{ background: "var(--fx-surface-subtle)" }}>
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Link href="/">
              <BrandLogo />
            </Link>
          </div>
          <div className="ml-auto flex items-center gap-2.5">
            <Link href="/auth/dev-mailbox" className="text-xs font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
              Local Mail Sink
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto my-8 w-full max-w-md">
          <div className="fx-card p-6 sm:p-8">
            <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: "var(--fx-heading)" }}>
              {title}
            </h1>
            <p className="mt-1.5 text-sm" style={{ color: "var(--fx-muted)" }}>
              {subtitle}
            </p>
            <div className="mt-6">{children}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: "var(--fx-muted)" }}>
          <span>FlowOS Enterprise · Research Only (No Live Trading)</span>
          <Link href="/" className="font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
            Return to website
          </Link>
        </div>
      </main>
    </div>
  );
}
