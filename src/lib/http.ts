import type { ZodType } from "zod";
import { logger } from "./logger";

const log = logger.child("http");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    options?: { cause?: unknown },
  ) {
    super(message);
    this.name = "ApiError";
    if (options?.cause !== undefined) this.cause = options.cause;
  }
}

const RETRYABLE_STATUSES = new Set([403, 408, 429, 500, 502, 503, 504]);

export interface FetchJsonOptions {
  timeoutMs: number;
  /** additional attempts after the first failure */
  retries: number;
  /** injectable for tests; defaults to real setTimeout */
  delayFn?: (ms: number) => Promise<void>;
}

function backoffMs(attempt: number): number {
  return 300 * 2 ** attempt + Math.floor(Math.random() * 150);
}

const defaultDelay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function fetchJson<T>(
  url: string,
  schema: ZodType<T>,
  options: FetchJsonOptions,
): Promise<T> {
  log.debug(`GET ${url}`);
  const delay = options.delayFn ?? defaultDelay;
  let lastError: Error = new ApiError(`request to ${url} never completed`);

  for (let attempt = 0; attempt <= options.retries; attempt += 1) {
    if (attempt > 0) await delay(backoffMs(attempt - 1));

    let response: Response;
    try {
      response = await fetch(url, {
        signal: AbortSignal.timeout(options.timeoutMs),
        headers: { accept: "application/json" },
        cache: "no-store",
      });
    } catch (cause) {
      lastError = new ApiError(`network error for ${url}`, undefined, { cause });
      log.warn(`network error for ${url} (attempt ${attempt + 1})`, cause);
      continue;
    }

    if (!response.ok) {
      lastError = new ApiError(`HTTP ${response.status} for ${url}`, response.status);
      if (!RETRYABLE_STATUSES.has(response.status)) {
        // Boundary callers log the terminal failure; keep this as a trace detail.
        log.debug(`request failed: HTTP ${response.status} for ${url}`);
        throw lastError;
      }
      log.warn(`retryable HTTP ${response.status} for ${url} (attempt ${attempt + 1})`);
      await response.body?.cancel();
      continue;
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ApiError(`non-JSON response for ${url}`);
    }

    return schema.parse(payload);
  }

  throw lastError;
}
