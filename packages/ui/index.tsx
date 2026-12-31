/**
 * FlowOS Spectrum Accessible Reusable UI Component Primitives.
 */
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Info, Search, ShieldAlert, X } from "lucide-react";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm"
        style={{ background: "var(--fx-gradient-brand)" }}
        aria-hidden="true"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 15l4-5 4 3 5-7 5 5" />
          <circle cx="21" cy="11" r="1.5" fill="currentColor" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[17px] font-bold tracking-tight" style={{ color: "var(--fx-heading)" }}>
            Flow<span className="fx-spectrum-text">OS</span>
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--fx-muted)" }}>
            Enterprise
          </span>
        </span>
      )}
    </span>
  );
}

export function Badge({
  children,
  tone = "blue",
}: {
  children: React.ReactNode;
  tone?: "blue" | "violet" | "aqua" | "success" | "warning" | "danger" | "neutral";
}) {
  const styles: Record<string, React.CSSProperties> = {
    blue: { background: "var(--fx-soft-blue)", color: "var(--fx-royal)" },
    violet: { background: "var(--fx-soft-violet)", color: "#6043D6" },
    aqua: { background: "var(--fx-soft-mint)", color: "#067B7E" },
    success: { background: "var(--fx-success-bg)", color: "var(--fx-success)" },
    warning: { background: "var(--fx-warning-bg)", color: "var(--fx-warning)" },
    danger: { background: "var(--fx-danger-bg)", color: "var(--fx-danger)" },
    neutral: { background: "var(--fx-surface-subtle)", color: "var(--fx-muted)", border: "1px solid var(--fx-border)" },
  };
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide"
      style={styles[tone]}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const sizeCls =
    size === "sm" ? "px-3 py-1.5 text-xs" : size === "lg" ? "px-6 py-3 text-sm" : "px-4 py-2 text-sm";
  const variantCls =
    variant === "primary"
      ? "fx-btn-primary border border-transparent"
      : variant === "danger"
      ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
      : variant === "ghost"
      ? "border border-transparent hover:bg-slate-100/70"
      : "border hover:border-[#C3D2F0]";
  const variantStyle: React.CSSProperties =
    variant === "secondary"
      ? { background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-heading)" }
      : variant === "ghost"
      ? { color: "var(--fx-text)" }
      : {};
  return (
    <button
      {...rest}
      style={{ ...variantStyle, ...rest.style }}
      className={`fx-focus-ring inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition cursor-pointer disabled:cursor-not-allowed ${sizeCls} ${variantCls} ${className}`}
    >
      {children}
    </button>
  );
}

export function Card({
  children,
  className = "",
  padding = "p-5",
}: {
  children: React.ReactNode;
  className?: string;
  padding?: string;
}) {
  return <div className={`fx-card ${padding} ${className}`}>{children}</div>;
}

export function Input({
  label,
  error,
  id,
  className = "",
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  const inputId = id ?? rest.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-semibold" style={{ color: "var(--fx-heading)" }}>
          {label}
        </label>
      )}
      <input
        id={inputId}
        {...rest}
        className={`fx-focus-ring w-full rounded-xl border px-3.5 py-2.5 text-sm transition ${className}`}
        style={{
          background: "var(--fx-surface)",
          borderColor: error ? "#DC2626" : "var(--fx-border)",
          color: "var(--fx-text)",
        }}
      />
      {error && (
        <span role="alert" className="text-xs font-medium text-red-600">
          {error}
        </span>
      )}
    </div>
  );
}

export function Callout({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "success" | "warning" | "danger";
  title: string;
  children: React.ReactNode;
}) {
  const map = {
    info: { bg: "var(--fx-soft-blue)", color: "var(--fx-royal)", border: "#C8DAFF", Icon: Info },
    success: { bg: "var(--fx-success-bg)", color: "var(--fx-success)", border: "#A7F3D0", Icon: CheckCircle2 },
    warning: { bg: "var(--fx-warning-bg)", color: "var(--fx-warning)", border: "#FDE68A", Icon: ShieldAlert },
    danger: { bg: "var(--fx-danger-bg)", color: "var(--fx-danger)", border: "#FECACA", Icon: AlertCircle },
  }[tone];
  const Icon = map.Icon;
  return (
    <div
      className="flex items-start gap-3 rounded-2xl border p-4 text-sm"
      style={{ background: map.bg, borderColor: map.border, color: "var(--fx-text)" }}
      role={tone === "danger" ? "alert" : "note"}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" style={{ color: map.color }} />
      <div className="space-y-0.5">
        <div className="font-semibold" style={{ color: "var(--fx-heading)" }}>
          {title}
        </div>
        <div className="text-[13px] leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

export function Skeleton({ className = "h-5 w-full" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg ${className}`}
      style={{ background: "var(--fx-soft-blue)" }}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-10 text-center"
      style={{ borderColor: "var(--fx-border-strong)", background: "var(--fx-surface-subtle)" }}
    >
      <div className="text-base font-semibold" style={{ color: "var(--fx-heading)" }}>
        {title}
      </div>
      <p className="max-w-md text-sm" style={{ color: "var(--fx-muted)" }}>
        {description}
      </p>
      {action}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fx-card w-full max-w-lg p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold" style={{ color: "var(--fx-heading)" }}>
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="fx-focus-ring rounded-lg p-1.5 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export type CommandItem = {
  id: string;
  label: string;
  group: string;
  href: string;
  keywords?: string;
};

export function CommandPalette({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
}) {
  const [q, setQ] = useState("");
  useEffect(() => {
    if (open) setQ("");
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const norm = q.trim().toLowerCase();
  const filtered = norm
    ? items.filter(
        (it) =>
          it.label.toLowerCase().includes(norm) ||
          it.group.toLowerCase().includes(norm) ||
          (it.keywords ?? "").toLowerCase().includes(norm)
      )
    : items.slice(0, 14);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/35 px-4 pt-20 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Command palette">
      <div className="fx-card w-full max-w-xl overflow-hidden shadow-2xl">
        <div className="flex items-center gap-2 border-b px-4 py-3" style={{ borderColor: "var(--fx-border)" }}>
          <Search className="h-4 w-4" style={{ color: "var(--fx-muted)" }} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to workspace, website page, or action…"
            className="w-full bg-transparent text-sm focus:outline-none"
            style={{ color: "var(--fx-text)" }}
          />
          <kbd className="rounded border px-1.5 py-0.5 text-[10px]" style={{ borderColor: "var(--fx-border)", color: "var(--fx-muted)" }}>
            Esc
          </kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 && (
            <div className="py-8 text-center text-sm" style={{ color: "var(--fx-muted)" }}>
              No matching command found.
            </div>
          )}
          {filtered.map((it) => (
            <Link
              key={it.id}
              href={it.href}
              onClick={onClose}
              className="flex items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-[#E8EFFF]/70"
              style={{ color: "var(--fx-text)" }}
            >
              <span className="font-medium">{it.label}</span>
              <span className="text-xs" style={{ color: "var(--fx-muted)" }}>
                {it.group}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
