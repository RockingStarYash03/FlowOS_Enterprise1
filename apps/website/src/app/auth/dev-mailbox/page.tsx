"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Mail, RefreshCw } from "lucide-react";
import { Badge, Button, Callout, Card, Skeleton } from "@flowos/ui";
import { apiGet } from "@flowos/api-client";
import { AuthShell } from "@/components/AuthShell";

type MailItem = {
  mail_id: string;
  recipient: string;
  subject: string;
  purpose: string;
  body_text: string;
  action_url: string;
  created_at_utc: string;
};

export default function DevMailboxPage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["dev-mailbox"],
    queryFn: () => apiGet<{ delivery_mode: string; warning: string; items: MailItem[] }>("/api/enterprise/auth/dev-mailbox"),
    refetchInterval: 10_000,
  });

  return (
    <AuthShell title="Local testing mail sink" subtitle="Transparent local inbox for email verification, password reset, and invitation links.">
      <div className="space-y-4">
        <Callout tone="warning" title="LOCAL_TESTING_MAIL_SINK — Not Real SMTP">
          No external emails are sent. Disable LOCAL_DEV_MAILBOX when an authorized production mail provider is connected.
        </Callout>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold" style={{ color: "var(--fx-muted)" }}>
            Recent messages ({data?.items.length ?? 0})
          </span>
          <Button variant="secondary" size="sm" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>

        {isLoading ? (
          <Skeleton className="h-28" />
        ) : isError ? (
          <Callout tone="danger" title="Mailbox unavailable">{(error as Error)?.message ?? "Disabled or API offline."}</Callout>
        ) : !data?.items.length ? (
          <Card className="text-center text-xs" padding="p-6">
            <Mail className="mx-auto mb-2 h-5 w-5" style={{ color: "var(--fx-muted)" }} />
            No local test messages recorded yet. Sign up or request a password reset to see links here.
          </Card>
        ) : (
          <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
            {data.items.map((m) => {
              let localHref = "";
              try {
                const u = new URL(m.action_url);
                localHref = u.pathname + u.search;
              } catch {
                localHref = "";
              }
              return (
                <div key={m.mail_id} className="rounded-xl border p-3.5 space-y-1.5" style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)" }}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold" style={{ color: "var(--fx-heading)" }}>{m.subject}</span>
                    <Badge tone="blue">{m.purpose}</Badge>
                  </div>
                  <div className="text-[11px]" style={{ color: "var(--fx-muted)" }}>To: {m.recipient}</div>
                  {localHref && (
                    <Link href={localHref} className="inline-block text-xs font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
                      Open single-use link →
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AuthShell>
  );
}
