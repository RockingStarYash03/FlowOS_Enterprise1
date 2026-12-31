/**
 * CSRF-aware, auth-epoch isolated typed API client for FlowOS Enterprise BFF.
 * ZERO backend ML tokens ever touch the browser.
 */
"use client";

export class ApiError extends Error {
  status: number;
  errorCode: string;
  requestId?: string;
  constructor(status: number, message: string, errorCode = "API_ERROR", requestId?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errorCode = errorCode;
    this.requestId = requestId;
  }
}

let authEpoch = 0;
let csrfTokenMemory: string | null = null;
const getCache = new Map<string, { epoch: number; data: unknown; ts: number }>();

export function setCsrfToken(token: string | null): void {
  csrfTokenMemory = token;
}

export function getCsrfToken(): string | null {
  return csrfTokenMemory;
}

export function bumpAuthEpoch(): void {
  authEpoch += 1;
  getCache.clear();
}

export function getAuthEpoch(): number {
  return authEpoch;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipCache?: boolean; cacheTtlMs?: number } = {}
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const isGet = method === "GET";
  const myEpoch = authEpoch;
  const ttl = options.cacheTtlMs ?? 0;

  if (isGet && !options.skipCache && ttl > 0) {
    const cached = getCache.get(path);
    if (cached && cached.epoch === myEpoch && Date.now() - cached.ts < ttl) {
      return cached.data as T;
    }
  }

  const headers = new Headers(options.headers ?? {});
  headers.set("Accept", "application/json");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!isGet && csrfTokenMemory) {
    headers.set("X-FlowOS-CSRF", csrfTokenMemory);
  }

  const res = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });

  if (myEpoch !== authEpoch) {
    throw new ApiError(499, "Session changed while request was in flight.", "STALE_AUTH_EPOCH");
  }

  let body: Record<string, unknown> = {};
  const text = await res.text();
  if (text) {
    try {
      body = JSON.parse(text) as Record<string, unknown>;
    } catch {
      body = { message: text.slice(0, 300) };
    }
  }

  if (!res.ok) {
    const msg =
      (typeof body.message === "string" && body.message) ||
      (typeof body.detail === "string" && body.detail) ||
      (typeof body.error === "string" && body.error) ||
      `Request failed (${res.status})`;
    throw new ApiError(
      res.status,
      msg,
      typeof body.error_code === "string" ? body.error_code : `HTTP_${res.status}`,
      typeof body.request_id === "string" ? body.request_id : undefined
    );
  }

  if (isGet && ttl > 0 && myEpoch === authEpoch) {
    getCache.set(path, { epoch: myEpoch, data: body, ts: Date.now() });
  }
  return body as T;
}

export const apiGet = <T>(path: string, cacheTtlMs = 0) =>
  apiRequest<T>(path, { method: "GET", cacheTtlMs });

export const apiPost = <T>(path: string, payload?: unknown) =>
  apiRequest<T>(path, {
    method: "POST",
    body: payload !== undefined ? JSON.stringify(payload) : undefined,
  });

export const apiPatch = <T>(path: string, payload?: unknown) =>
  apiRequest<T>(path, {
    method: "PATCH",
    body: payload !== undefined ? JSON.stringify(payload) : undefined,
  });

export const apiDelete = <T>(path: string) =>
  apiRequest<T>(path, { method: "DELETE" });
