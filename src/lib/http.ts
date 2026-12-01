import type { ZodType } from "zod";
import { logger } from "./logger";

const log = logger.child("http");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly retryAt?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const RETRYABLE_STATUSES = new Set([403, 408, 429, 500, 502, 503, 504]);
const MAX_RETRY_DELAY_MS = 3_000;
const MAX_JSON_BYTES = 1_048_576;
export const BROWSER_PROXY_OPTIONS = { timeoutMs: 35_000, retries: 0, maxBytes: 4 * MAX_JSON_BYTES };

export function isUpstreamCoolingDown(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 429 || (error.retryAt ?? 0) > Date.now());
}

export interface FetchJsonOptions {
  timeoutMs: number;
  /** additional attempts after the first failure */
  retries: number;
  signal?: AbortSignal;
  maxBytes?: number;
  /** injectable for tests; defaults to real setTimeout */
  delayFn?: (ms: number) => Promise<void>;
}

function backoffMs(attempt: number): number {
  return Math.min(300 * 2 ** attempt + Math.floor(Math.random() * 150), MAX_RETRY_DELAY_MS);
}

const defaultDelay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function retryAtFromHeader(value: string | null): number | undefined {
  if (!value) return undefined;
  const retryAt = /^\d+$/.test(value) ? Date.now() + Number(value) * 1_000 : Date.parse(value);
  return Number.isFinite(retryAt) ? retryAt : undefined;
}

async function readJson(response: Response, endpoint: string, maxBytes: number): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new ApiError(`empty response for ${endpoint}`);

  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => {});
        throw new ApiError(`response too large for ${endpoint}`);
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }

  try {
    return JSON.parse(text + decoder.decode());
  } catch {
    throw new ApiError(`non-JSON response for ${endpoint}`);
  }
}

export async function fetchJson<T>(
  url: string,
  schema: ZodType<T>,
  options: FetchJsonOptions,
): Promise<T> {
  const endpoint = new URL(url, "http://localhost").pathname;
  log.debug(`GET ${endpoint}`);
  const delay = options.delayFn ?? defaultDelay;

  for (let attempt = 0; ; attempt += 1) {
    options.signal?.throwIfAborted();
    const timeout = AbortSignal.timeout(options.timeoutMs);
    const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
    try {
      const response = await fetch(url, {
        signal,
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => {});
        const retryAt = RETRYABLE_STATUSES.has(response.status)
          ? retryAtFromHeader(response.headers.get("retry-after"))
          : undefined;
        throw new ApiError(`HTTP ${response.status} for ${endpoint}`, response.status, retryAt);
      }

      const result = schema.safeParse(await readJson(response, endpoint, options.maxBytes ?? MAX_JSON_BYTES));
      if (!result.success) throw new ApiError(`invalid JSON payload for ${endpoint}`);
      return result.data;
    } catch (error) {
      options.signal?.throwIfAborted();
      const isHttpError = error instanceof ApiError;
      const failure = isHttpError ? error : new ApiError(`network error for ${endpoint}`);
      const wait = Math.max(backoffMs(attempt), (failure.retryAt ?? 0) - Date.now());
      if (
        attempt >= options.retries || wait > MAX_RETRY_DELAY_MS ||
        (isHttpError && !RETRYABLE_STATUSES.has(failure.status ?? 0))
      ) {
        throw failure;
      }
      log.warn(`${failure.message}; retrying in ${wait} ms (attempt ${attempt + 1})`);
      await delay(wait);
    }
  }
}
