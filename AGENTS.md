# AGENTS.md

## What this is

LAN-only torrent listing site (search, Top 100 browse, detail pages) — a stateless pass-through over apibay.org (The Pirate Bay's JSON API) with an in-memory TTL cache. No database, no background jobs. Read `docs/superpowers/specs/2026-08-26-theblackbay-design.md` first; upstream API quirks are documented in `docs/api-smoke-test.md`.

## Commands

```bash
npm run dev        # next dev --turbopack
npm run build      # next build --turbopack
npm run lint       # eslint
npx tsc --noEmit   # typecheck
npm test           # vitest run
npx vitest run src/lib/apibay.test.ts   # single file
```

Test convention: unit tests live next to source as `*.test.ts` (`src/**/*.test.ts`), node environment. The `lib/` layer is pure and covered by tests; UI is verified by build + manual dev-server smoke checks, not tests.

## Setup

- Copy `.env.example` → `.env` (defaults and var meanings live in `src/lib/config.ts` and `.env.example`).

## Architecture rules

- **All upstream access goes through `src/lib/apibay.ts`** on the server. It sits on `lib/http.ts` (timeout + retry + JSON enforcement, `cache: "no-store"`) and `lib/cache.ts` (TTL map with stale-serve on failure). Schemas, normalization, and magnet building live in `src/lib/torrent-model.ts` — shared by server and client fallback code.
- Every route/page that fetches apibay runs `export const runtime = "edge"`. Keep it (see gotcha 5); don't add node-runtime fetches.
- On upstream failure, server pages render `BrowserListingFallback` / `BrowserDetailFallback`, which retry from the browser: precompiled top100 JSON fetched directly (CORS-open), then the same-origin proxy routes `src/app/api/apibay/{search,top,detail}`. Any new client-side fetching belongs in this fallback pattern.
- Category tree lives in `src/lib/categories.ts`, deliberately separate from `apibay.ts`.
- Torrent descriptions are sanitized with sanitize-html (`lib/sanitize.ts`) before rendering — never render `descr` raw.

## Upstream API gotchas (verified, will bite you)

1. `q.php` returns a fake row `[{"id":"0","name":"No results returned",...}]` instead of `[]`. Detect no-results via `id === "0"`, never by array length.
2. Field types differ per endpoint: `q.php` sends numbers as strings; `t.php`/precompiled top100 send real numbers. This is why the Zod schema uses `z.coerce.number()` throughout — do not "clean up" into plain `z.number()`.
3. Dead endpoints hang ~20s before 404ing; keep `API_TIMEOUT_MS` well below that (default 8000).
4. No pagination on search — one flat result set per query; paging is app-side (`lib/paginate.ts`).
5. Upstream fetches fail on Vercel's Node runtime — this is why every fetching page/route declares `runtime = "edge"` and why the browser fallback exists. Don't drop either when adding routes.
