# AGENTS.md

## What this is

LAN-only torrent listing site for search, Top 100, and detail pages. Knaben v2 supplies the data and an in-memory TTL cache stores responses. Read `docs/superpowers/specs/2026-08-26-theblackbay-design.md` first for the original design. Use the [Knaben v2 docs](https://knaben.org/api/v2/) for the current API.

## Commands

```bash
pnpm dev                # next dev --turbopack
pnpm build              # next build --turbopack
pnpm lint               # eslint
pnpm exec tsc --noEmit  # typecheck
pnpm test               # vitest run
pnpm exec vitest run src/lib/knaben.test.ts   # single file
```

Test convention: unit tests live next to source as `*.test.ts` (`src/**/*.test.ts`), node environment. The `lib/` layer is pure and covered by tests; UI is verified by build + manual dev-server smoke checks, not tests.

## Setup

- Copy `.env.example` → `.env` (defaults and var meanings live in `src/lib/config.ts` and `.env.example`).

## Architecture rules

- Send all upstream requests through `src/lib/knaben.ts`. It uses `lib/http.ts` for timeouts, retries, and JSON validation and `lib/cache.ts` for caching and stale responses. `lib/torrent-model.ts` holds the shared response model and magnet builder.
- Keep `export const runtime = "edge"` on pages and routes that fetch torrent data.
- Use `BrowserListingFallback` and `BrowserDetailFallback` for browser retries through the same-origin `src/app/api/torrents/{search,top,detail}` routes.
- Keep the app's category tree in `src/lib/categories.ts` and map its IDs in `src/lib/knaben.ts`.
- Sanitize Knaben descriptions with `lib/sanitize.ts` before rendering.

## Knaben queries

- Search fetches a bounded result set and paginates locally with `lib/paginate.ts`. Top 100 browses by seeder count and keeps the first 100 unique hashes.
- Detail routes accept 40-character info hashes. Look up the hash with `sf=hash` and require an exact match in the results.
