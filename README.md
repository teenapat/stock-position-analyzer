# Stock Position Analyzer

Full-stack personal stock position analyzer: Finnhub quotes, Polygon OHLC charts, Frankfurter USD/THB reference rates, pure financial calculations, optional MongoDB persistence.

## Requirements

- Node.js 20+
- [Finnhub](https://finnhub.io/) API key for quotes (server-side only)
- [Polygon](https://polygon.io/) API key for chart aggregates (server-side only)
- MongoDB Atlas (optional; required for saved portfolio per Google account)
- Google OAuth env vars (optional; when set, portfolio is private per user)

## Setup

```bash
npm install
cp .env.example .env
# Edit .env — FINNHUB_API_KEY, POLYGON_API_KEY, MONGODB_URI (for save)
# Optional portfolio auth — GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, AUTH_SECRET, AUTH_BASE_URL
```

## Development

**Frontend only** (market API calls need a backend):

```bash
npm run dev
```

**Frontend + API (recommended on Windows):**

Terminal 1:

```bash
npm run dev:api
```

Terminal 2:

```bash
npm run dev
```

Open http://localhost:5173 — Vite proxies `/api` to port 3000.

`npm run dev:api` uses `scripts/local-api-server.ts` (no Vercel CLI). On Windows, `vercel dev` may fail with `EPERM` symlink errors unless [Developer Mode](https://learn.microsoft.com/en-us/windows/apps/get-started/enable-your-device-for-development) is enabled. Use `npm run dev:api:vercel` instead if you prefer the Vercel CLI.

After changing API code, restart `npm run dev:api` so handlers reload (the local server does not hot-reload TypeScript routes).

Use manual price/FX override in the UI when API is offline.

## Scripts

| Command        | Description        |
|----------------|--------------------|
| `npm run dev`  | Vite dev server    |
| `npm run dev:api` | Local API on port 3000 (Windows-friendly) |
| `npm run build`| Production build   |
| `npm test`     | Vitest unit/integration |
| `npm run lint` | ESLint             |
| `npm run typecheck` | TypeScript check |

## Environment variables

See `.env.example`. Never expose `FINNHUB_API_KEY`, `POLYGON_API_KEY`, or `MONGODB_URI` to the client.

Market/FX responses still use in-memory cache (`CACHE_TTL_*`). MongoDB `marketDataSnapshots` / `exchangeRateSnapshots` are written only on fresh provider fetches and at most once per `SNAPSHOT_MARKET_MIN_SECONDS` (default 15m) or `SNAPSHOT_FX_MIN_SECONDS` (default 6h) per symbol or pair.

## Deploy (Vercel)

1. Push to GitHub.
2. [Vercel](https://vercel.com/) → **Add New Project** → import the repo (framework: Vite).
3. **Environment variables** (Production): `FINNHUB_API_KEY`, `POLYGON_API_KEY`, `MONGODB_URI`, and for private portfolio:
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AUTH_SECRET` (16+ random chars)
   - `AUTH_BASE_URL=https://<your-project>.vercel.app`
   - `AUTH_ALLOWED_EMAILS=your@gmail.com` (recommended)
4. Deploy. API routes are under `/api/*` (single `api/gateway.ts` on Vercel Hobby — 12-function limit); the SPA is served from `dist`.
5. **Project Settings → Build & Development** (must match `vercel.json` or leave blank to inherit from repo):
   - **Framework Preset:** `Other` (not “Vite only”) — avoids deploys that ship `/api` lambdas but skip `dist`
   - **Build Command:** empty, or `npm run build`
   - **Output Directory:** empty, or `dist`
   - **Root Directory:** empty (repo root)

### Troubleshooting 404 on production

Vercel’s **NOT_FOUND** with a green “Ready” deploy usually means **no static files in the deployment** (only Serverless Functions under `/api`).

1. Open deployment → **Output** (or **Resources**) → you should see `index.html` and `assets/*`. If you only see `api/*.func`, fix Framework Preset (**Other** + `dist`) and redeploy.
2. Try `https://<your-app>.vercel.app/index.html` — if 404, static was not uploaded.
3. Use the **Production** domain (e.g. `stock-position-analyzer-*.vercel.app` without the long preview hash) for OAuth and daily use.
4. SPA fallback is in `vercel.json` (`/(.*)` → `/index.html`); `/api/*` is still handled by functions first.

### Google OAuth (portfolio only)

1. [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → **Credentials** → OAuth client → **Web application**.
2. **Authorized JavaScript origins:** `https://<your-project>.vercel.app` (and `http://localhost:5173` for local).
3. **Authorized redirect URIs:** `https://<your-project>.vercel.app/api/auth/callback` (and `http://localhost:5173/api/auth/callback`).
4. Copy Client ID / Secret into Vercel env. Without `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `AUTH_SECRET`, portfolio APIs stay in **legacy** mode (shared list, no `userId` on documents).

Quotes, charts, logo search, and calculators stay public. When auth is configured, `GET/POST/PUT/DELETE /api/positions*` require a signed-in Google session (`spa_session` cookie). Saved rows in MongoDB include `userId` = Google `sub` (one portfolio per account).

## Architecture

- `src/calculations` — pure financial logic (shared with API calculation routes)
- `api/` — Vercel serverless handlers (+ `api/auth/*`, `api/lib/auth.ts`, `api/lib/position-scope.ts`)
- `scripts/local-api-server.ts` — dev API router mirroring `/api/*`
- `src/` — React dashboard (Impeccable Soft Split layout)

See [spec.md](./spec.md) for full specification.

## Design (Impeccable)

UI follows [Impeccable](https://impeccable.style/) **operate** patterns — see [DESIGN.md](./DESIGN.md) and [PRODUCT.md](./PRODUCT.md).

Optional: install Impeccable checks in your agent:

```bash
npx impeccable install
```