"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Database,
  CreditCard,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from "lucide-react";
import { Badge, BrandLogo, CommandPalette, type CommandItem, Skeleton } from "@flowos/ui";
import { apiGet, apiPatch, apiPost } from "@flowos/api-client";
import { useAuth } from "@flowos/auth";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { href: "/app", permission: "workspace:read", label: "Executive Overview", short: "Overview", icon: LayoutDashboard },
  { href: "/app/predictions", permission: "research:read", label: "Prediction Intelligence", short: "Predictions", icon: Sparkles },
  { href: "/app/quant", permission: "research:read", label: "Quantitative Intelligence", short: "Quant", icon: TrendingUp },
  { href: "/app/studio", permission: "models:read", label: "Machine Learning Studio", short: "ML Studio", icon: FlaskConical },
  { href: "/app/experiments", permission: "experiments:read", label: "Experiment Intelligence", short: "Experiments", icon: BarChart3 },
  { href: "/app/data", permission: "data:read", label: "Data Intelligence", short: "Data", icon: Database },
  { href: "/app/risk", permission: "risk:read", label: "Risk & Governance", short: "Governance", icon: ShieldCheck },
  { href: "/app/mlops", permission: "mlops:read", label: "MLOps Command Center", short: "MLOps", icon: Activity },
  { href: "/app/validation", permission: "validation:read", label: "Independent Validation", short: "Validation", icon: Target },
  { href: "/app/reports", permission: "reports:read", label: "Research Reports Center", short: "Reports", icon: FileText },
  { href: "/app/membership", permission: "org:manage", label: "Membership & access", short: "Membership", icon: CreditCard },
  { href: "/app/admin", permission: "", label: "Enterprise Admin", short: "Admin", icon: Settings },
];

const COMMAND_ITEMS: CommandItem[] = [
  ...NAV_ITEMS.map((n) => ({ id: n.href, label: n.label, group: "Workspace", href: n.href })),
  { id: "web-home", label: "Corporate Homepage", group: "Website", href: "/" },
  { id: "web-docs", label: "Product Documentation", group: "Website", href: "/docs" },
  { id: "web-api", label: "Developer API Docs", group: "Website", href: "/developers/api" },
  { id: "web-status", label: "System Status", group: "Website", href: "/status" },
  { id: "web-gov", label: "Model Governance", group: "Website", href: "/model-governance" },
  { id: "auth-sec", label: "Account Security & MFA", group: "Account", href: "/app/admin?tab=security" },
  { id: "auth-ses", label: "Active Sessions", group: "Account", href: "/app/admin?tab=sessions" },
];

function gateRoute(step: string): string {
  if (step === "verify_email") return "/auth/verify-email";
  if (step === "enroll_mfa") return "/auth/mfa/enroll";
  if (step === "verify_mfa") return "/auth/mfa/challenge";
  if (step === "access_pending") return "/auth/access-pending";
  if (step === "access_denied") return "/auth/access-denied";
  return "/auth/signin";
}

export function AppShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, loading, logout, switchOrg } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!loading && (!session.authenticated || session.required_step !== "ready")) {
      router.replace(gateRoute(session.required_step));
    }
  }, [loading, session, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const notifsQuery = useQuery({
    queryKey: ["enterprise-notifs", session.active_org_id],
    queryFn: () => apiGet<{ items: { notification_id: string; title: string; body: string; severity: string; is_read: number; created_at_utc: string }[] }>("/api/enterprise/notifications"),
    enabled: session.authenticated && session.required_step === "ready",
  });
  const unread = (notifsQuery.data?.items ?? []).filter((n) => !n.is_read).length;
  const allOrgs=useQuery({
    queryKey:["enterprise-admin-orgs",session.user?.user_id],
    queryFn:()=>apiGet<{items:{org_id:string;name:string}[]}>("/api/enterprise/orgs"),
    enabled:session.required_step==="ready"&&Boolean(session.user?.is_platform_admin),retry:false,
  });
  const orgOptions=session.user?.is_platform_admin&&allOrgs.isSuccess
    ?allOrgs.data.items.map(o=>({org_id:o.org_id,org_name:o.name}))
    :session.memberships.filter(m=>m.status==="active");


  const markRead = async (id: string) => {
    try {
      await apiPost(`/api/enterprise/notifications/${id}/read`);
      void notifsQuery.refetch();
    } catch {
      // ignore
    }
  };

  if (loading || !session.authenticated || session.required_step !== "ready") {
    return (
      <div className="min-h-screen flex items-center justify-center p-8" style={{ background: "var(--fx-surface-subtle)" }}>
        <div className="fx-card w-full max-w-md space-y-3 p-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <p className="text-xs pt-2" style={{ color: "var(--fx-muted)" }}>
            Verifying MFA session and organization authorization…
          </p>
        </div>
      </div>
    );
  }

  const activeNav = NAV_ITEMS.find((n) => n.href === pathname);
  const availableNav = NAV_ITEMS.filter(n => !n.permission || session.permissions.includes(n.permission));

  const SidebarBody = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b px-4" style={{ borderColor: "var(--fx-border)" }}>
        <Link href="/app" className="fx-focus-ring rounded-lg">
          <BrandLogo compact={!isMobile && collapsed} />
        </Link>
        {isMobile ? (
          <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close sidebar" className="rounded-lg p-1.5">
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="fx-focus-ring hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer"
            style={{ borderColor: "var(--fx-border)", color: "var(--fx-muted)" }}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      <nav className="sp-dashboard-nav flex-1 overflow-y-auto p-3 space-y-1" aria-label="Workspace navigation">
        {[
          {name:"Workspace",paths:["/app","/app/predictions","/app/quant","/app/studio","/app/experiments","/app/data"]},
          {name:"Trust & operations",paths:["/app/risk","/app/mlops","/app/validation","/app/reports"]},
          {name:"Organization",paths:["/app/membership","/app/admin"]},
        ].map(group=>{
          const items=availableNav.filter(item=>group.paths.includes(item.href));
          return items.length>0&&<section key={group.name} className="aurora-nav-group">
            {(isMobile || !collapsed) && <div className="sp-nav-label">{group.name}</div>}
            {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={!isMobile && collapsed ? item.label : undefined}
              aria-current={active?"page":undefined}
              className={`fx-focus-ring flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active ? "shadow-xs font-semibold" : "hover:bg-[#E8EFFF]/65"
              }`}
              style={{
                background: active ? "var(--fx-soft-blue)" : "transparent",
                color: active ? "var(--fx-royal)" : "var(--fx-text)",
              }}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {(isMobile || !collapsed) && <span className="truncate">{item.short === "Overview" ? "Executive Overview" : item.label}</span>}
            </Link>
          );
            })}
          </section>
        })}
      </nav>

      <div className="border-t p-3 space-y-2" style={{ borderColor: "var(--fx-border)" }}>
        {(isMobile || !collapsed) && (
          <div className="rounded-xl p-2.5 text-[11px]" style={{ background: "var(--fx-soft-mint)", color: "#067B7E" }}>
            <div className="font-bold">SHADOW_ONLY Enforced</div>
            <div className="opacity-90">No trading · No auto-promote</div>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            void logout();
            router.push("/");
          }}
          className="fx-focus-ring flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold hover:bg-red-50 hover:text-red-700 cursor-pointer"
          style={{ borderColor: "var(--fx-border)", color: "var(--fx-text)" }}
        >
          <LogOut className="h-3.5 w-3.5" />
          {(isMobile || !collapsed) && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="sp-app-shell min-h-screen flex" style={{ background: "var(--fx-surface-subtle)" }}>
      {/* Desktop Sidebar */}
      <aside
        className={`sp-app-sidebar hidden lg:flex flex-col shrink-0 border-r sticky top-0 h-screen transition-all ${collapsed ? "w-[74px]" : "w-64"}`}
        style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)" }}
      >
        <SidebarBody />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full border-r shadow-xl" style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)" }}>
            <SidebarBody isMobile />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sp-app-header sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b px-4 sm:px-6 backdrop-blur-md"
          style={{ background: "var(--fx-surface-glass)", borderColor: "var(--fx-border)" }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border"
              style={{ borderColor: "var(--fx-border)", color: "var(--fx-heading)" }}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs truncate" style={{ color: "var(--fx-muted)" }}>
              <Link href="/" className="hover:text-[#2459D9]">FlowOS</Link>
              <span>/</span>
              <span className="font-semibold truncate" style={{ color: "var(--fx-heading)" }}>
                {activeNav?.label ?? title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="fx-focus-ring hidden md:inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer"
              style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-muted)" }}
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search workspaces…</span>
              <kbd className="rounded border px-1 text-[10px]" style={{ borderColor: "var(--fx-border)" }}>Ctrl K</kbd>
            </button>

            {/* Organization Switcher */}
            {orgOptions.length > 0 && (
              <select
                aria-label="Switch active organization"
                value={session.active_org_id ?? ""}
                onChange={(e) => void switchOrg(e.target.value)}
                className="fx-focus-ring max-w-[160px] rounded-xl border px-2.5 py-1.5 text-xs font-semibold truncate"
                style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-heading)" }}
              >
                {orgOptions.map((m) => (
                  <option key={m.org_id} value={m.org_id}>
                    {m.org_name}
                  </option>
                ))}
              </select>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(!notifOpen)}
                aria-label="Notifications"
                className="fx-focus-ring relative inline-flex h-9 w-9 items-center justify-center rounded-xl border cursor-pointer"
                style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-heading)" }}
              >
                <Bell className="h-4 w-4" />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2459D9] px-1 text-[10px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="fx-card absolute right-0 top-11 z-40 w-80 max-w-[calc(100vw-1.5rem)] p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between text-xs font-bold" style={{ color: "var(--fx-heading)" }}>
                    <span>Notifications</span>
                    <button type="button" onClick={() => setNotifOpen(false)} className="text-[11px] font-medium" style={{ color: "var(--fx-muted)" }}>Close</button>
                  </div>
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {(notifsQuery.data?.items ?? []).length === 0 ? (
                      <div className="py-4 text-center text-xs" style={{ color: "var(--fx-muted)" }}>No notifications yet.</div>
                    ) : (
                      notifsQuery.data?.items.map((n) => (
                        <button
                          key={n.notification_id}
                          type="button"
                          onClick={() => void markRead(n.notification_id)}
                          className="block w-full rounded-lg border p-2.5 text-left text-xs hover:bg-[#E8EFFF]/40 cursor-pointer"
                          style={{ borderColor: "var(--fx-border)", opacity: n.is_read ? 0.65 : 1 }}
                        >
                          <div className="font-semibold" style={{ color: "var(--fx-heading)" }}>{n.title}</div>
                          <div className="mt-0.5" style={{ color: "var(--fx-muted)" }}>{n.body}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle onPersist={(t) => void apiPatch("/api/enterprise/auth/profile", { theme_preference: t }).catch(() => {})} />

            {/* Profile Badge */}
            <Link
              href="/app/admin?tab=profile"
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs"
              style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)" }}
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white" style={{ background: "var(--fx-gradient-brand)" }}>
                {(session.user?.full_name?.[0] ?? "U").toUpperCase()}
              </span>
              <span className="font-semibold truncate max-w-[110px]" style={{ color: "var(--fx-heading)" }}>
                {session.user?.full_name}
              </span>
            </Link>
          </div>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: "var(--fx-heading)" }}>
                {title}
              </h1>
              <p className="mt-1 text-sm" style={{ color: "var(--fx-muted)" }}>
                {subtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {session.active_membership && <Badge tone="blue">{session.active_membership.role.replace("_", " ")}</Badge>}
              {session.user?.is_platform_admin && <Badge tone="violet">platform admin</Badge>}
              <Badge tone="aqua">MFA: {session.mfa_method ?? "verified"}</Badge>
            </div>
          </div>

          {children}
        </main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} items={COMMAND_ITEMS.filter(item => !item.href?.startsWith("/app") || availableNav.some(n => item.href === n.href || item.href?.startsWith(n.href + "?")))} />
    </div>
  );
}
