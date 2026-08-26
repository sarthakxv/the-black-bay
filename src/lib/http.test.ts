import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, fetchJson } from "./http";

const schema = z.object({ ok: z.boolean() });

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const instantDelay = () => Promise.resolve();
const options = { timeoutMs: 8000, retries: 2, delayFn: instantDelay };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchJson", () => {
  it("parses and validates a successful JSON response", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ ok: true })));
    await expect(fetchJson("https://x.test/", schema, options)).resolves.toEqual({ ok: true });
  });

  it("does not retry on non-retryable statuses", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({}, 404));
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchJson("https://x.test/", schema, options)).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries on 503 and succeeds afterwards", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchJson("https://x.test/", schema, options)).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("retries on network errors and surfaces ApiError after exhausting retries", async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchJson("https://x.test/", schema, options)).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(3); // initial + 2 retries
  });

  it("surfaces ApiError with status after exhausting retries on retryable statuses", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({}, 503));
    vi.stubGlobal("fetch", fetchMock);
    const error = await fetchJson("https://x.test/", schema, options).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(503);
    expect(fetchMock).toHaveBeenCalledTimes(3); // initial + 2 retries
  });

  it("rejects HTML bodies without retrying", async () => {
    const fetchMock = vi.fn(async () =>
      new Response("<html>challenge page</html>", { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchJson("https://x.test/", schema, options)).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("propagates Zod validation failures", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ nope: 1 })));
    await expect(fetchJson("https://x.test/", schema, options)).rejects.toThrow();
  });

  it("passes the caller's timeout signal to fetch", async () => {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(
      async () => jsonResponse({ ok: true }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await fetchJson("https://x.test/", schema, options);
    const init = fetchMock.mock.calls[0][1];
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(init?.cache).toBe("no-store");
  });
});
