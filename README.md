# theblackbay

LAN-only torrent listing site — search, Top 100 browse, and detail pages. A stateless pass-through over popular indexers with an in-memory TTL cache. No database, no background jobs.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` | Production build |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint |
