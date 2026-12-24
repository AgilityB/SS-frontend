import { afterEach, describe, expect, it, vi } from "vitest";
import { requestJson } from "../request";

afterEach(() => vi.unstubAllGlobals());

describe("requestJson", () => {
  it("joins the configured path and encodes JSON and credentials", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{"saved":true}'));
    vi.stubGlobal("fetch", fetch);
    await expect(requestJson("/invoices/42/invest", {
      method: "POST", json: { amount: 2 }, token: "fixture-token",
    })).resolves.toEqual({ saved: true });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toMatch(/\/invoices\/42\/invest$/);
    expect(init.headers.get("Content-Type")).toBe("application/json");
    expect(init.headers.get("Authorization")).toBe("Bearer fixture-token");
    expect(init.body).toBe('{"amount":2}');
  });

  it("retries one transient read, and never retries a mutation", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response('{"ok":true}'))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetch);
    await expect(requestJson("/invoices")).resolves.toEqual({ ok: true });
    await expect(requestJson("/invoices", { method: "POST" })).rejects.toMatchObject({ name: "ApiError", status: 503 });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("propagates caller cancellation and aborts an in-flight timed-out mutation", async () => {
    const fetch = vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      const signal = init.signal!;
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    }));
    vi.stubGlobal("fetch", fetch);
    const controller = new AbortController();
    const request = requestJson("/invoices", { signal: controller.signal });
    controller.abort();
    await expect(request).rejects.toMatchObject({ name: "AbortError" });
    await expect(requestJson("/invoices", { method: "POST", timeoutMs: 10 }))
      .rejects.toMatchObject({ status: 408, message: "API request timed out" });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
