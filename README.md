# theblackbay

LAN-only torrent listing site for search, Top 100 browse, and detail pages. The app uses Knaben v2 and an in-memory cache. Torrent detail links use a 40-character BitTorrent info hash.

## Setup

Use Node.js 22 LTS (22.12 or newer) and pnpm 10.33.2.

```bash
pnpm install
cp .env.example .env
pnpm dev
```

Open http://localhost:3000.

## Production on a LAN

Run `pnpm install --frozen-lockfile`, copy `.env.example` to `.env`, and set `SITE_URL` to the origin clients will use, such as `http://192.168.1.25:3000`. Build after configuring the environment.

```bash
pnpm build
pnpm start --hostname 192.168.1.25
```

Replace the example address with the server's LAN address. Limit port 3000 to trusted subnets with the host firewall. For a LAN reverse proxy, bind Next.js to `127.0.0.1` and set `SITE_URL` to the proxy's HTTPS origin. HTTPS lets clients use the browser's clipboard API.

From a second device, open the configured origin and check search, Top 100, a detail page, and copying a magnet. Verify the app is unreachable from outside the trusted LAN.

## Browser streaming

Run [self-hosted Webtor](https://github.com/webtor-io/self-hosted#quick-setup) and set `WEBTOR_URL` in `.env` to its browser-accessible origin. For development on one machine, use `http://localhost:8080` and open theblackbay at `http://localhost:3000`. On a LAN, use the actual hostname on both devices. Set Webtor's `DOMAIN` to its browser-accessible address, and allow the hostname of theblackbay in Webtor's profile under embed domains. See [Webtor's embed setup](https://github.com/webtor-io/embed-sdk-js#setting-up-your-instance) for HTTPS requirements when the apps are on different sites.

Generate an API credential in your Webtor profile and set `WEBTOR_API_KEY` in `.env`. Restart the dev server or rebuild the production app after setting the variables. On a detail page, open **Torrent contents** to resolve the magnet and list the files. The panel keeps the file list when collapsed. Video files have a **Play** button, and torrents containing an `.exe` show a warning.

For local HTTP playback, use the same hostname for both apps. For example, with `WEBTOR_URL=http://127.0.0.1:8080`, open theblackbay at `http://127.0.0.1:3000`. Mixing `localhost` and `127.0.0.1` makes the Webtor frame cross-site and can cause a CSRF token mismatch.

## Commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Dev server (Turbopack) |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm lint` | ESLint |
