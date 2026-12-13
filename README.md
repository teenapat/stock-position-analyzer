# Stock Position Analyzer

Full-stack personal stock position analyzer: Finnhub quotes, Frankfurter USD/THB reference rates, pure financial calculations, optional MongoDB persistence.

## Requirements

- Node.js 20+
- [Finnhub](https://finnhub.io/) API key (server-side only)
- MongoDB Atlas (optional for saved positions)

## Setup

```bash
npm install
cp .env.example .env
# Edit .env — FINNHUB_API_KEY, MONGODB_URI (optional)
```

## Development

**Frontend only** (market API calls need a backend):

```bash
npm run dev
```

**Frontend + serverless API** (recommended):

```bash
npx vercel dev
```

Vite proxies `/api` to port 3000 when using `npm run dev` with `vercel dev` listening on 3000, or use `vercel dev` alone (serves both).

Use manual price/FX override in the UI when API is offline.

## Scripts

| Command        | Description        |
|----------------|--------------------|
| `npm run dev`  | Vite dev server    |
| `npm run build`| Production build   |
| `npm test`     | Vitest unit/integration |
| `npm run lint` | ESLint             |
| `npm run typecheck` | TypeScript check |

## Environment variables

See `.env.example`. Never expose `FINNHUB_API_KEY` or `MONGODB_URI` to the client.

## Deploy (Vercel)

1. Push to GitHub.
2. Import project in Vercel.
3. Set environment variables in Vercel project settings.
4. Deploy — API routes live under `/api/*`.

## Architecture

- `src/calculations` — pure financial logic (shared conceptually with API routes)
- `api/` — Vercel serverless handlers
- `src/` — React dashboard

See [spec.md](./spec.md) for full specification.