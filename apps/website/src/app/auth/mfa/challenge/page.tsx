"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { Button, Callout, Input } from "@flowos/ui";
import { apiPost, setCsrfToken } from "@flowos/api-client";
import { useAuth } from "@flowos/auth";
import { AuthShell } from "@/components/AuthShell";

export default function MfaChallengePage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const goNext = async () => {
    const sess = await refresh();
    if (sess.required_step === "access_pending") router.push("/auth/access-pending");
    else if (sess.required_step === "access_denied") router.push("/auth/access-denied");
    else router.push("/app");
  };

  const verifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const res = await apiPost<{ csrf_token?: string }>("/api/enterprise/auth/mfa/totp/verify", { code: code.trim() });
      if (res.csrf_token) setCsrfToken(res.csrf_token);
      await goNext();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const verifyPasskey = async () => {
    setErr(null);
    if (typeof window === "undefined" || !("PublicKeyCredential" in window)) {
      setErr("Passkeys/WebAuthn are not supported in this browser.");
      return;
    }
    setBusy(true);
    try {
      const opts = await apiPost<Record<string, unknown>>("/api/enterprise/auth/webauthn/login/options");
      const rawCh = Uint8Array.from(atob(String(opts.challenge).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
      const allow = Array.isArray(opts.allowCredentials)
        ? opts.allowCredentials.map((d: Record<string, unknown>) => ({
            type: "public-key" as const,
            id: Uint8Array.from(atob(String(d.id).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)),
          }))
        : undefined;
      const cred = (await navigator.credentials.get({ publicKey: { challenge: rawCh, allowCredentials: allow, rpId: String(opts.rpId || "localhost") } })) as PublicKeyCredential | null;
      if (!cred) throw new Error("Passkey prompt dismissed.");
      const resp = cred.response as AuthenticatorAssertionResponse;
      const toB64u = (buf: ArrayBuffer) =>
        btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      const payload = {
        credential: {
          id: cred.id,
          rawId: toB64u(cred.rawId),
          type: cred.type,
          response: {
            authenticatorData: toB64u(resp.authenticatorData),
            clientDataJSON: toB64u(resp.clientDataJSON),
            signature: toB64u(resp.signature),
            userHandle: resp.userHandle ? toB64u(resp.userHandle) : null,
          },
        },
      };
      const res = await apiPost<{ csrf_token?: string }>("/api/enterprise/auth/webauthn/login/verify", payload);
      if (res.csrf_token) setCsrfToken(res.csrf_token);
      await goNext();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Passkey verification failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Verify MFA challenge" subtitle="Enter the current 6-digit code from your authenticator app to unlock your session." activeStep={4}>
      <form onSubmit={verifyTotp} className="space-y-4">
        {err && <Callout tone="danger" title="MFA check failed">{err}</Callout>}
        <Input
          label="6-digit authenticator code"
          name="code"
          inputMode="numeric"
          maxLength={6}
          required
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          placeholder="000000"
        />
        <Button type="submit" className="w-full" size="lg" disabled={busy || code.length !== 6}>
          {busy ? "Verifying…" : "Verify & Continue"}
        </Button>
        <Button type="button" variant="secondary" className="w-full" onClick={() => void verifyPasskey()} disabled={busy}>
          <KeyRound className="h-4 w-4" /> Use registered passkey
        </Button>
        <div className="flex items-center justify-between text-xs pt-1" style={{ color: "var(--fx-muted)" }}>
          <Link href="/auth/mfa/recovery" className="font-semibold hover:underline" style={{ color: "var(--fx-royal)" }}>
            Use a recovery code
          </Link>
          <Link href="/auth/signin" className="hover:underline">
            Switch account
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
