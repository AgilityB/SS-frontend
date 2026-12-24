import { API_BASE, ApiError, authHeaders, readApiJson } from "./shared";

type RequestOptions = Omit<RequestInit, "body" | "signal"> & {
  body?: BodyInit;
  json?: unknown;
  token?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  errorMessage?: string;
  mapError?: (response: Response) => Error | Promise<Error>;
};

const DEFAULT_TIMEOUT_MS = 12_000;
const RETRYABLE = new Set([408, 429, 502, 503, 504]);

function backoff(signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) { reject(signal.reason); return; }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", cancel);
      resolve();
    }, 200);
    function cancel() {
      clearTimeout(timer);
      reject(signal?.reason);
    }
    signal?.addEventListener("abort", cancel, { once: true });
  });
}

export async function requestJson<T>(path: `/${string}`, init: RequestOptions = {}): Promise<T> {
  // Ensure credentials cannot be sent to a caller-selected foreign origin.
  if (path.startsWith("//") || path.includes("\\")) {
    throw new ApiError(0, "API path must be relative to the configured base");
  }
  const {
    body, json, token, signal, timeoutMs = DEFAULT_TIMEOUT_MS,
    errorMessage = "API request failed", mapError, ...rest
  } = init;
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new ApiError(0, "API timeout must be a positive duration");
  }
  const headers = new Headers(rest.headers);
  for (const [name, value] of Object.entries(authHeaders(token))) headers.set(name, value);
  if (json !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const payload = json !== undefined ? JSON.stringify(json) : body;
  const safeRead = /^(GET|HEAD)$/i.test(rest.method ?? "GET");
  // At most one retry for read-only methods; no mutation is retried.
  for (let attempt = 0; ; attempt++) {
    signal?.throwIfAborted();
    const deadline = new AbortController();
    const timeout = setTimeout(() => deadline.abort(), timeoutMs);
    const combined = signal ? AbortSignal.any([signal, deadline.signal]) : deadline.signal;
    try {
      const response = await fetch(`${API_BASE}${path}`, {
        ...rest, headers, body: payload, signal: combined,
      });
      if (!response.ok) {
        if (safeRead && attempt === 0 && RETRYABLE.has(response.status)) {
          void response.body?.cancel().catch(() => {});
        } else {
          throw mapError ? await mapError(response) : new ApiError(response.status, errorMessage);
        }
      } else {
        return await readApiJson<T>(response);
      }
    } catch (error) {
      if (signal?.aborted) throw signal.reason;
      if (!deadline.signal.aborted && !(error instanceof TypeError)) throw error;
      if (!safeRead || attempt > 0) {
        throw new ApiError(deadline.signal.aborted ? 408 : 0, deadline.signal.aborted ? "API request timed out" : errorMessage);
      }
    } finally {
      clearTimeout(timeout);
    }
    await backoff(signal);
  }
}
