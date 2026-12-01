# theblackbay

LAN-only torrent listing site for search, Top 100 browse, and detail pages. The app uses Knaben v2 and an in-memory cache. Torrent detail links use a 40-character BitTorrent info hash.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000.

## Production on a LAN

Use Node.js 22 LTS (22.12 or newer). Run `npm ci`, copy `.env.example` to `.env`, and set `SITE_URL` to the origin clients will use, such as `http://192.168.1.25:3000`. Build after configuring the environment.

```bash
npm run build
npm start -- --hostname 192.168.1.25
```

Replace the example address with the server's LAN address. Limit port 3000 to trusted subnets with the host firewall. For a LAN reverse proxy, bind Next.js to `127.0.0.1` and set `SITE_URL` to the proxy's HTTPS origin. HTTPS lets clients use the browser's clipboard API.

From a second device, open the configured origin and check search, Top 100, a detail page, and copying a magnet. Verify the app is unreachable from outside the trusted LAN.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint |
