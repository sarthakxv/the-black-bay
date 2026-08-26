# AGENTS.md

## What this is

LAN-only torrent listing site (search, Top 100 browse, detail pages) — a stateless pass-through over apibay.org (The Pirate Bay's JSON API) with an in-memory TTL cache. No database, no background jobs. Read `docs/superpowers/specs/2026-08-26-torrentz-design.md` first; upstream API quirks are documented in `docs/api-smoke-test.md`.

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

- Copy `.env.example` → `.env`. Vars: `APIBAY_BASE_URL`, `API_TIMEOUT_MS` / `API_RETRIES`, `CACHE_TTL_LISTINGS_MS` / `CACHE_TTL_DETAILS_MS`, `MAGNET_TRACKERS` (appended to generated magnet links).

## Architecture rules

- **All upstream access goes through `src/lib/apibay.ts`** only. It sits on `lib/http.ts` (timeout + retry + JSON enforcement) and `lib/cache.ts` (TTL map with stale-serve on failure). Don't fetch apibay from pages/components directly.
- All data fetching is server-side. Only `copy-magnet-button.tsx` is a client component.
- Category tree lives in `src/lib/categories.ts`, deliberately separate from `apibay.ts`.
- Torrent descriptions are sanitized with sanitize-html (`lib/sanitize.ts`) before rendering — never render `descr` raw.

## Upstream API gotchas (verified, will bite you)

1. `q.php` returns a fake row `[{"id":"0","name":"No results returned",...}]` instead of `[]`. Detect no-results via `id === "0"`, never by array length.
2. Field types differ per endpoint: `q.php` sends numbers as strings; `t.php`/precompiled top100 send real numbers. This is why the Zod schema uses `z.coerce.number()` throughout — do not "clean up" into plain `z.number()`.
3. Dead endpoints hang ~20s before 404ing; keep `API_TIMEOUT_MS` well below that (default 8000).
4. No pagination on search — one flat result set per query; paging is app-side (`lib/paginate.ts`).
