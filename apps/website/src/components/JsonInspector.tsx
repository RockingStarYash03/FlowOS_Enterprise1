"use client";

import React from "react";
import { Card } from "@flowos/ui";

export function JsonInspector({ title, data }: { title: string; data: unknown }) {
  return (
    <Card>
      <div className="mb-2 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--fx-muted)" }}>
        {title}
      </div>
      <pre
        className="max-h-72 overflow-auto rounded-xl border p-3 font-mono text-[11px] leading-relaxed"
        style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)", color: "var(--fx-text)" }}
      >
        {JSON.stringify(data, null, 2)}
      </pre>
    </Card>
  );
}
