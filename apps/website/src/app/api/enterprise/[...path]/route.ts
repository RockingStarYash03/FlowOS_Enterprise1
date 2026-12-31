/**
 * First-Party BFF Proxy: /api/enterprise/* -> loopback Enterprise API (default http://127.0.0.1:8144).
 * Keeps session cookies strictly first-party on the website origin, blocks path traversal / SSRF,
 * enforces bounded payload/response sizes & timeouts, and never exposes internal backend tokens.
 */
import { NextRequest, NextResponse } from "next/server";

const MAX_REQ_BYTES = 2 * 1024 * 1024;
const MAX_RES_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MS = 15_000;

function isLoopbackUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    if (u.username || u.password) return false;
    const h = u.hostname.toLowerCase();
    return h === "127.0.0.1" || h === "::1" || h === "localhost" || h === "enterprise-api";
  } catch {
    return false;
  }
}

function resolveUpstreamBase(): string {
  const configured = (process.env.ENTERPRISE_API_URL ?? "http://127.0.0.1:8144").trim().replace(/\/+$/, "");
  if (!isLoopbackUrl(configured)) {
    throw new Error("ENTERPRISE_API_URL must point to loopback or private compose bridge.");
  }
  return configured;
}

async function handleProxy(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (!path?.length) {
    return NextResponse.json({ error_code: "BAD_PATH", message: "Missing API path." }, { status: 400 });
  }
  for (const seg of path) {
    if (!seg || seg === "." || seg === ".." || seg.includes("\\") || seg.includes("\0") || seg.includes("%")) {
      return NextResponse.json({ error_code: "INVALID_PATH", message: "Invalid path segment." }, { status: 400 });
    }
  }

  let base: string;
  try {
    base = resolveUpstreamBase();
  } catch {
    return NextResponse.json(
      { error_code: "PROXY_MISCONFIGURED", message: "Enterprise API upstream configuration rejected." },
      { status: 500 }
    );
  }

  const target = new URL(`${base}/api/enterprise/${path.map(encodeURIComponent).join("/")}`);
  req.nextUrl.searchParams.forEach((v, k) => {
    target.searchParams.append(k, v);
  });

  const method = req.method.toUpperCase();
  const forwardHeaders = new Headers();
  const passThrough = ["accept", "content-type", "cookie", "x-flowos-csrf", "x-request-id", "user-agent"];
  for (const h of passThrough) {
    const val = req.headers.get(h);
    if (val) forwardHeaders.set(h, val);
  }

  let bodyBuf: ArrayBuffer | undefined;
  if (method !== "GET" && method !== "HEAD") {
    const raw = await req.arrayBuffer();
    if (raw.byteLength > MAX_REQ_BYTES) {
      return NextResponse.json(
        { error_code: "PAYLOAD_TOO_LARGE", message: "Request body exceeds 2 MiB limit." },
        { status: 413 }
      );
    }
    if (raw.byteLength > 0) bodyBuf = raw;
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const upstream = await fetch(target.toString(), {
      method,
      headers: forwardHeaders,
      body: bodyBuf,
      redirect: "manual",
      cache: "no-store",
      signal: ctrl.signal,
    });

    const outBuf = await upstream.arrayBuffer();
    if (outBuf.byteLength > MAX_RES_BYTES) {
      return NextResponse.json(
        { error_code: "UPSTREAM_RESPONSE_TOO_LARGE", message: "Response exceeds safety limit." },
        { status: 502 }
      );
    }

    const resHeaders = new Headers();
    const ct = upstream.headers.get("content-type");
    if (ct) resHeaders.set("Content-Type", ct);
    const reqId = upstream.headers.get("x-request-id");
    if (reqId) resHeaders.set("X-Request-ID", reqId);
    resHeaders.set("Cache-Control", "no-store");
    resHeaders.set("X-Content-Type-Options", "nosniff");
    resHeaders.set("X-FlowOS-Policy", "SHADOW_ONLY");

    const cookies =
      typeof upstream.headers.getSetCookie === "function"
        ? upstream.headers.getSetCookie()
        : upstream.headers.get("set-cookie")
        ? [upstream.headers.get("set-cookie") as string]
        : [];
    for (const c of cookies) {
      resHeaders.append("Set-Cookie", c);
    }

    return new NextResponse(outBuf, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error_code: aborted ? "UPSTREAM_TIMEOUT" : "ENTERPRISE_API_OFFLINE",
        message: aborted
          ? "Enterprise API request timed out."
          : "Enterprise API is unreachable on loopback. Start scripts/start_enterprise.ps1.",
      },
      { status: aborted ? 504 : 502 }
    );
  } finally {
    clearTimeout(timer);
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PATCH = handleProxy;
export const PUT = handleProxy;
export const DELETE = handleProxy;
