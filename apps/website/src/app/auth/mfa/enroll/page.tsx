"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, KeyRound, ShieldCheck } from "lucide-react";
import { Button, Callout, Input } from "@flowos/ui";
import { apiPost, setCsrfToken } from "@flowos/api-client";
import { useAuth } from "@flowos/auth";
import { AuthShell } from "@/components/AuthShell";

type EnrollData = {
  otpauth_uri: string;
  qr_svg_data_uri: string;
  manual_key: string;
  issuer: string;
};

export default function MfaEnrollPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [enroll, setEnroll] = useState<EnrollData | null>(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const startEnroll = async () => {
    setErr(null);
    setBusy(true);
    try {
      const data = await apiPost<EnrollData>("/api/enterprise/auth/mfa/totp/enroll");
      setEnroll(data);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not initialize MFA enrollment.");
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const res = await apiPost<{ recovery_codes: string[]; csrf_token?: string }>("/api/enterprise/auth/mfa/totp/confirm", { code: code.trim() });
      if (res.csrf_token) setCsrfToken(res.csrf_token);
      setRecoveryCodes(res.recovery_codes);
      await refresh();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Invalid authenticator code.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Enroll Authenticator MFA" subtitle="Scan the QR code in Google Authenticator, Authy, 1Password, or any RFC 6238 TOTP app." activeStep={3}>
      <div className="space-y-4">
        {err && <Callout tone="danger" title="MFA enrollment issue">{err}</Callout>}

        {recoveryCodes ? (
          <div className="space-y-4">
            <Callout tone="success" title="MFA Activated — Save Recovery Codes Now">
              These 10 single-use recovery codes are hashed with Argon2id server-side and will not be displayed again.
            </Callout>
            <div className="grid grid-cols-2 gap-2 rounded-2xl border p-4 font-mono text-xs font-semibold" style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)", color: "var(--fx-heading)" }}>
              {recoveryCodes.map((c) => (
                <div key={c} className="rounded-lg bg-white px-2.5 py-1.5 text-center border" style={{ borderColor: "var(--fx-border)" }}>
                  {c}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => void navigator.clipboard?.writeText(recoveryCodes.join("\n"))}>
                <Copy className="h-4 w-4" /> Copy codes
              </Button>
              <Button className="flex-1" onClick={() => router.push("/app")}>
                Continue
              </Button>
            </div>
          </div>
        ) : !enroll ? (
          <div className="space-y-4">
            <div className="rounded-2xl border p-4 text-sm space-y-1.5" style={{ background: "var(--fx-soft-blue)", borderColor: "var(--fx-border)", color: "var(--fx-text)" }}>
              <div className="flex items-center gap-2 font-semibold" style={{ color: "var(--fx-heading)" }}>
                <ShieldCheck className="h-4 w-4 text-[#2459D9]" /> Required before workspace access
              </div>
              <p className="text-xs leading-relaxed">
                TOTP secrets are encrypted with Fernet at rest. Once enrolled, you can also add optional WebAuthn passkeys from Account Security.
              </p>
            </div>
            <Button className="w-full" size="lg" onClick={() => void startEnroll()} disabled={busy}>
              {busy ? "Generating key…" : "Generate QR Code & Secret"}
            </Button>
          </div>
        ) : (
          <form onSubmit={confirm} className="space-y-4">
            <div className="flex justify-center rounded-2xl border bg-white p-4" style={{ borderColor: "var(--fx-border)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={enroll.qr_svg_data_uri} alt="TOTP authenticator QR code" className="h-44 w-44" />
            </div>
            <div className="rounded-xl border p-3" style={{ background: "var(--fx-surface-subtle)", borderColor: "var(--fx-border)" }}>
              <div className="flex items-center justify-between text-[11px] font-semibold" style={{ color: "var(--fx-muted)" }}>
                <span className="inline-flex items-center gap-1"><KeyRound className="h-3.5 w-3.5" /> Manual setup key</span>
                <button type="button" onClick={() => void navigator.clipboard?.writeText(enroll.manual_key)} className="text-[#2459D9] hover:underline cursor-pointer">
                  Copy
                </button>
              </div>
              <div className="mt-1 break-all font-mono text-xs font-bold tracking-wider" style={{ color: "var(--fx-heading)" }}>
                {enroll.manual_key}
              </div>
            </div>
            <Input
              label="Enter 6-digit code from your authenticator app"
              name="code"
              inputMode="numeric"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
            />
            <Button type="submit" className="w-full" size="lg" disabled={busy || code.length !== 6}>
              {busy ? "Confirming…" : "Verify & Activate MFA"}
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
