"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./Providers";

export function ThemeToggle({ onPersist }: { onPersist?: (t: "light" | "dark") => void }) {
  const { theme, toggleTheme } = useTheme();
  const handle = () => {
    const next = theme === "light" ? "dark" : "light";
    toggleTheme();
    onPersist?.(next);
  };
  return (
    <button
      type="button"
      onClick={handle}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      className="fx-focus-ring inline-flex h-9 w-9 items-center justify-center rounded-xl border transition hover:border-[#C3D2F0] cursor-pointer"
      style={{ background: "var(--fx-surface)", borderColor: "var(--fx-border)", color: "var(--fx-heading)" }}
    >
      {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
    </button>
  );
}
