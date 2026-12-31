"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { BrandLogo, Button } from "@flowos/ui";
import { useAuth } from "@flowos/auth";
import { MEGA_MENUS } from "@/lib/site-pages";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  const pathname = usePathname();
  const { session } = useAuth();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header
      className="sp-site-header sticky top-0 z-40 border-b backdrop-blur-md"
      style={{ background: "var(--fx-surface-glass)", borderColor: "var(--fx-border)" }}
      onMouseLeave={() => setOpenMenu(null)}
    >
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="fx-focus-ring rounded-lg" aria-label="FlowOS Enterprise home">
          <BrandLogo />
        </Link>

        {/* Desktop Mega Navigation */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {MEGA_MENUS.map((menu) => {
            const isOpen = openMenu === menu.id;
            return (
              <div key={menu.id} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(isOpen ? null : menu.id)}
                  onMouseEnter={() => setOpenMenu(menu.id)}
                  aria-expanded={isOpen}
                  className="fx-focus-ring inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-sm font-semibold transition hover:bg-[#E8EFFF]/70 cursor-pointer"
                  style={{ color: isOpen ? "var(--fx-royal)" : "var(--fx-heading)" }}
                >
                  {menu.label}
                  <ChevronDown className={`h-4 w-4 transition ${isOpen ? "rotate-180" : ""}`} />
                </button>
              </div>
            );
          })}
          <Link href="/pricing" className="fx-focus-ring rounded-xl px-3.5 py-2 text-sm font-semibold transition hover:bg-[#E8EFFF]/70" style={{ color: pathname === "/pricing" ? "var(--fx-royal)" : "var(--fx-heading)" }}>Pricing</Link>
          <Link
            href="/docs"
            className="fx-focus-ring rounded-xl px-3.5 py-2 text-sm font-semibold transition hover:bg-[#E8EFFF]/70"
            style={{ color: pathname === "/docs" ? "var(--fx-royal)" : "var(--fx-heading)" }}
          >
            Docs
          </Link>
          <Link
            href="/status"
            className="fx-focus-ring rounded-xl px-3.5 py-2 text-sm font-semibold transition hover:bg-[#E8EFFF]/70"
            style={{ color: pathname === "/status" ? "var(--fx-royal)" : "var(--fx-heading)" }}
          >
            Status
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <ThemeToggle />
          {session.authenticated && session.required_step === "ready" ? (
            <Link href="/app">
              <Button size="sm">Open Workspace</Button>
            </Link>
          ) : (
            <>
              <Link href="/auth/signin">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link href="/request-demo">
                <Button variant="secondary" size="sm">
                  Request Demo
                </Button>
              </Link>
              <Link href="/auth/signup">
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="fx-focus-ring inline-flex h-9 w-9 items-center justify-center rounded-xl border"
            style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-heading)" }}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Desktop Mega Menu Panel */}
      {openMenu && (
        <div
          className="hidden border-t shadow-xl lg:block max-h-[calc(100vh-76px)] overflow-y-auto"
          style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)" }}
        >
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 px-8 py-6">
            {MEGA_MENUS.find((m) => m.id === openMenu)?.columns.map((col) => (
              <div key={col.heading}>
                <div className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--fx-muted)" }}>
                  {col.heading}
                </div>
                <div className="space-y-1.5">
                  {col.links.map((lk) => (
                    <Link
                      key={lk.href}
                      href={lk.href}
                      onClick={() => setOpenMenu(null)}
                      className="block rounded-xl px-3 py-2.5 transition hover:bg-[#E8EFFF]/65"
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--fx-heading)" }}>
                        <span>{lk.title}</span>
                        {lk.tag && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                            style={{ background: "var(--fx-soft-mint)", color: "#067B7E" }}
                          >
                            {lk.tag}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs" style={{ color: "var(--fx-muted)" }}>
                        {lk.description}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="max-h-[80vh] overflow-y-auto border-t px-4 py-5 lg:hidden"
          style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)" }}
        >
          <div className="space-y-5">
            {MEGA_MENUS.map((m) => (
              <div key={m.id}>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--fx-muted)" }}>
                  {m.label}
                </div>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {m.columns.flatMap((c) => c.links).map((lk) => (
                    <Link
                      key={lk.href}
                      href={lk.href}
                      className="rounded-lg px-2.5 py-2 text-sm font-medium hover:bg-[#E8EFFF]/60"
                      style={{ color: "var(--fx-heading)" }}
                    >
                      {lk.title}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <Link href="/pricing" className="block rounded-lg px-2.5 py-2 text-sm font-semibold" style={{color:"var(--fx-royal)"}}>Membership plans</Link>
            <div className="flex flex-wrap gap-2 border-t pt-4" style={{ borderColor: "var(--fx-border)" }}>
              <Link href="/auth/signin" className="flex-1">
                <Button variant="secondary" className="w-full">
                  Sign in
                </Button>
              </Link>
              <Link href="/auth/signup" className="flex-1">
                <Button className="w-full">Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
