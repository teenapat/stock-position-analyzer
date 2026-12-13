# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Individual investors tracking a single stock position on phone or desktop. Primary job: check unrealized P/L, quote freshness, and exit targets during or after market hours. Secondary: plan DCA adds and rough risk sizing without opening a spreadsheet.

## Product Purpose

Help users see cost basis, live quote, THB estimate (reference FX), recovery metrics, profit targets, and what-if moves in one calm dashboard. Success means answering “where am I on this position?” in seconds with trustworthy numbers and clear market status.

## Positioning

Transparent personal math on top of public quote and FX feeds—not a broker, not trading advice. Differentiator: optional manual price/FX override when the API is offline, pure calculation modules tested in-repo, and operate-mode UI that avoids promotional patterns.

## Operating Context

- **Local:** `npm run dev` (Vite) plus `npm run dev:api` (`scripts/local-api-server.ts` on port 3000; restart after API changes).
- **Deploy:** Vercel with server-side `FINNHUB_API_KEY`, `POLYGON_API_KEY`; MongoDB for saved positions; Google OAuth env for per-user portfolio.
- **Surfaces:** Single dashboard route; hero + chart + position; DCA, risk, targets, what-if, and portfolio as in-page sections.

## Capabilities and Constraints

- Position inputs: symbol, average cost (USD), share count.
- Market data: Finnhub quote, Polygon OHLC for `StockChart` (reference bars; session labels in UI), Frankfurter USD/THB (reference FX), optional symbol search and logos.
- Features: overview metrics, profit targets, what-if grid, DCA calculator, risk panel, portfolio load/save to MongoDB.
- Auth: optional Google sign-in; JWT session cookie; positions scoped by `userId` when auth is enabled; legacy shared portfolio when auth env is unset.
- Constraints: API keys never exposed to the client; THB is not an execution rate; stale quote threshold ~5 minutes; user profile is not stored in Mongo (session cookie only).

## Brand Commitments

- **Name:** Stock Position Analyzer.
- **Voice:** Operational, concise, no hype or gradient marketing hero patterns.
- **Theme:** Dark dashboard by default (`class="dark"` on root).

## Evidence on Hand

- `spec.md` — product and technical requirements.
- Working UI in `src/pages/Dashboard.tsx` and related components.
- No external testimonials, pricing pages, or production usage metrics in-repo (do not fabricate).

## Product Principles

1. **Operate, not persuade** — clarity over conversion copy.
2. **One primary action per view** — refresh markets or edit position, not both competing visually.
3. **Status at a glance** — labeled chips (Live / Stale / Offline), not color-only dots.
4. **Mobile-first** — thumb reach, ~44px controls, card lists instead of horizontal tables on small screens.
5. **Numbers you can trust** — tabular figures, disclosed FX role, override when feeds fail.

## Accessibility & Inclusion

- Contrast-first profit/loss colors (loss token tuned for ≥4.5:1 on dark panels).
- Visible `<h1>` on mobile and desktop.
- `prefers-reduced-motion` disables refresh spinner animation.
- Tabular numerals for financial amounts; status text not conveyed by color alone.