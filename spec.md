# SPEC.md — Stock Position Analyzer

## 1. Project Overview

Build a full-stack Stock Position Analyzer web application for personal investment analysis.

The application allows users to manually enter their stock cost basis and shares, retrieve stock prices and USD/THB exchange rates from free APIs, and calculate financial metrics, target prices, recovery percentages, and estimated profits.

The application must be fully functional, responsive, secure, and deployable using free-tier services.

### Primary Inputs

- Stock Symbol (default: NVDA)
- Average Cost (USD) — user input
- Shares — user input
- Current Price (USD) — free API
- USD / THB — free API

### Primary Outputs

- Total Cost (USD)
- Current Market Value (USD)
- Unrealized P/L (USD)
- Unrealized P/L (THB)
- ROI (%)
- Break-even Price
- Required Recovery (%)
- Target Price
- Required Upside (%)
- Profit at Target (USD)
- Profit at Target (THB)

---

# 2. Technology Stack

## Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- Lucide React
- React Hook Form
- Zod
- TanStack Query

## API

- TypeScript
- Vercel Serverless Functions
- Node.js runtime
- Zod request validation

## Database

- MongoDB Atlas M0 Free Tier
- MongoDB Node.js Driver
- Database access through server-side API only

## Hosting

- Vercel Hobby (Free Tier)
- GitHub repository
- Automatic deployment from GitHub

## External APIs

### Stock Price API

Provider: Finnhub

https://finnhub.io/

Endpoint:

GET /api/v1/quote?symbol=NVDA

Backend requirements:
- API key stored in server environment variables.
- Never expose the Finnhub API key in frontend code.
- Create a TypeScript provider abstraction.
- Support configurable ticker symbols.
- Validate API response.
- Handle API rate limits.
- Cache responses when appropriate.
- Display quote source and timestamp.
- Do not fabricate market data.

### Historical / Chart Data API

Provider: Polygon (Massive)

https://polygon.io/

Backend requirements:
- API key in server environment variables (`POLYGON_API_KEY`).
- Aggregates for dashboard price chart (`GET /api/market-data/candles`).
- Free tier may limit intraday resolution; fall back to daily bars when needed.
- Chart data is reference-only; primary live quote remains Finnhub unless user overrides.

### Exchange Rate API

Provider: Frankfurter

https://frankfurter.dev/

Endpoint:

GET https://api.frankfurter.dev/v2/rates?base=USD&quotes=THB

Requirements:
- No API key required.
- Retrieve USD/THB reference exchange rate.
- Cache results.
- Display exchange rate date.
- Handle unavailable API responses.
- Clearly distinguish reference FX rates from broker execution rates.

---

# 3. Architecture

Use a single repository.

```text
stock-position-analyzer/
│
├── src/
│   ├── components/
│   │   ├── ui/
│   │   ├── dashboard/
│   │   ├── calculator/
│   │   └── charts/
│   │
│   ├── features/
│   │   ├── position/
│   │   ├── targets/
│   │   ├── dca/
│   │   ├── risk/
│   │   └── portfolio/
│   │
│   ├── hooks/
│   ├── services/
│   ├── lib/
│   ├── schemas/
│   ├── types/
│   ├── calculations/
│   ├── pages/
│   └── App.tsx
│
├── api/
│   ├── auth/
│   │   ├── google.ts
│   │   ├── callback.ts
│   │   ├── me.ts
│   │   └── logout.ts
│   ├── market-data/
│   │   ├── quote.ts
│   │   ├── fx.ts
│   │   ├── candles.ts
│   │   ├── symbol-search.ts
│   │   └── logo.ts
│   ├── positions/
│   │   ├── index.ts
│   │   └── [id].ts
│   ├── calculations/
│   │   ├── targets.ts
│   │   ├── dca.ts
│   │   ├── position-size.ts
│   │   └── risk-reward.ts
│   └── lib/
│       ├── mongodb.ts
│       ├── market-provider.ts
│       ├── polygon-provider.ts
│       ├── auth.ts
│       ├── position-scope.ts
│       ├── snapshot-persist.ts
│       ├── validation.ts
│       └── security.ts
│
├── scripts/
│   └── local-api-server.ts
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── .github/
│   └── workflows/
│       └── security-review.yml
│
├── .env.example
├── SPEC.md
├── README.md
├── package.json
├── tsconfig.json
└── vite.config.ts
```

Keep calculation logic pure and independent of React components and API providers.

---

# 4. UX/UI Requirements

## Design Philosophy

Create an impactful, premium, data-centric fintech dashboard.

Design characteristics:
- Dark mode by default.
- Minimalist layout.
- Clear financial hierarchy.
- High information density without clutter.
- Responsive desktop and mobile.
- Subtle animations only when useful.
- Accessible contrast.
- Green for positive performance.
- Red for negative performance.
- Neutral styling for labels and metadata.

Use shadcn/ui components.

## Dashboard

### Position Input

Fields:

| Field | Input |
|---|---|
| Symbol | Editable ticker |
| Average Cost (USD) | Decimal |
| Shares | Decimal |
| Current Price (USD) | API value |
| USD / THB | API value |

Include:
- Refresh market data button.
- API data status.
- Last updated timestamp.
- Manual override option.
- Visible stale-data indicator.

### Position Overview

Display:

- Total Cost
- Market Value
- Unrealized P/L USD
- Unrealized P/L THB
- ROI
- Required Recovery

### Target Price Simulator

Support predefined target percentages:

0%, 5%, 10%, 15%, 20%, 30%

Support custom percentages.

Display each scenario in this format:

```text
Profit Target: 10%
| Target Price: $156.8301
| Required Upside: +24.18%
| Profit: +$51.79 (+฿1,683)
```

Keep the target price and required upside visually prominent.

Allow copying scenario output to clipboard.

### What-if Simulator

Allow user to simulate:

- -50%
- -30%
- -20%
- -10%
- 0%
- +10%
- +20%
- +30%
- +50%
- Custom percentage

Show:
- Future Price
- Future Market Value
- Hypothetical P/L USD
- Hypothetical P/L THB
- ROI

---

# 5. Fundamental Financial Formulas

Create a dedicated calculation module.

Use decimal-safe arithmetic. Avoid binary floating-point precision issues for financial values.

## 5.1 Total Cost

```text
Total Cost = Average Cost × Shares
```

## 5.2 Current Market Value

```text
Current Market Value = Current Price × Shares
```

## 5.3 Unrealized Profit / Loss

```text
Unrealized P/L USD = Current Market Value - Total Cost
```

## 5.4 Unrealized P/L Percentage

```text
Unrealized P/L % = (Unrealized P/L USD / Total Cost) × 100
```

## 5.5 ROI

```text
ROI % = (Current Market Value - Total Cost) / Total Cost × 100
```

## 5.6 Break-even Price

```text
Break-even Price = Average Cost
```

This excludes transaction fees and taxes.

## 5.7 Target Price

```text
Target Price = Average Cost × (1 + Profit Target % / 100)
```

## 5.8 Required Upside

```text
Required Upside % = (Target Price / Current Price - 1) × 100
```

## 5.9 Profit at Target

```text
Profit USD = (Target Price - Average Cost) × Shares
```

## 5.10 Profit at Target in THB

```text
Profit THB = Profit USD × USD / THB
```

## 5.11 Required Recovery

```text
Required Recovery % = (Average Cost / Current Price - 1) × 100
```

## 5.12 Current P/L in THB

```text
Unrealized P/L THB = Unrealized P/L USD × USD / THB
```

## 5.13 DCA Average Cost

```text
New Average Cost =
((Old Average Cost × Old Shares) +
 (New Purchase Price × New Shares))
/
(Old Shares + New Shares)
```

## 5.14 Position Sizing

```text
Risk Budget = Investment Capital × Risk Percentage
```

```text
Position Shares = Risk Budget / (Entry Price - Stop Loss)
```

Require Entry Price > Stop Loss.

## 5.15 Risk / Reward Ratio

```text
Risk = Entry Price - Stop Loss
```

```text
Reward = Target Price - Entry Price
```

```text
Risk / Reward Ratio = Reward / Risk
```

## 5.16 What-if Future Price

```text
Future Price = Current Price × (1 + Price Change % / 100)
```

## 5.17 What-if Future Value

```text
Future Value = Future Price × Shares
```

## 5.18 Hypothetical P/L

```text
Hypothetical P/L = Future Value - Total Cost
```

## 5.19 Maximum Drawdown

```text
Drawdown % = ((Peak Price - Current Price) / Peak Price) × 100
```

## 5.20 Partial Sell

```text
Sell Value = Sell Price × Sold Shares
```

```text
Realized P/L = (Sell Price - Average Cost) × Sold Shares
```

```text
Remaining Shares = Original Shares - Sold Shares
```

Validate all inputs and handle edge cases.

---

# 6. API Endpoints

## GET /api/market-data/quote?symbol=NVDA

Fetch stock price from Finnhub.

## GET /api/market-data/fx

Fetch USD/THB exchange rate.

## GET /api/market-data/candles?symbol=&range=

Fetch OHLC aggregates (Polygon) for dashboard chart.

## GET /api/market-data/symbol-search?q=

Symbol lookup for position picker.

## GET /api/market-data/logo?symbol=

Issuer logo URL proxy/cache helper.

## GET /api/auth/google

Redirect to Google OAuth.

## GET /api/auth/callback

OAuth callback; set `spa_session` HttpOnly cookie (JWT signed with `AUTH_SECRET`).

## GET /api/auth/me

Current session user (email, name) or 401.

## POST /api/auth/logout

Clear session cookie.

## GET /api/positions

Retrieve saved positions for the authenticated user (or all positions in legacy mode when Google auth env is unset).

## POST /api/positions

Upsert position by symbol for the authenticated user (`userId` = Google `sub` on insert).

## PUT /api/positions/:id

Update a position owned by the user.

## DELETE /api/positions/:id

Delete a position owned by the user.

When `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `AUTH_SECRET` are configured, all position routes require a valid session. Optional `AUTH_ALLOWED_EMAILS` restricts sign-in. `AUTH_BASE_URL` must match the browser origin for OAuth redirect (use `http://localhost:5173` behind Vite proxy locally).

## POST /api/calculations/targets

Calculate target price scenarios.

## POST /api/calculations/dca

Calculate new average cost after additional purchases.

## POST /api/calculations/position-size

Calculate position size from risk budget.

## POST /api/calculations/risk-reward

Calculate risk/reward ratio.

## POST /api/calculations/what-if

Calculate hypothetical stock scenarios.

## POST /api/calculations/partial-sell

Calculate partial sale outcomes.

All endpoints must use Zod validation.

All API responses must use a consistent response structure.

---

# 7. MongoDB Database Design

Use MongoDB Atlas M0 Free Tier.

## Collection: positions

```typescript
interface Position {
  _id: ObjectId;
  symbol: string;
  averageCost: number;
  shares: number;
  createdAt: Date;
  updatedAt: Date;
  /** Present when Google auth is enabled; Google `sub` */
  userId?: string;
}
```

Indexes:
- `symbol` (non-unique; legacy)
- `{ userId: 1, symbol: 1 }` unique partial filter where `userId` is a string

Upsert rule: on `POST /api/positions`, `userId` must appear only in `$setOnInsert`, not in `$set`, to avoid MongoDB update conflicts.

## Collection: marketDataSnapshots

```typescript
interface MarketDataSnapshot {
  _id: ObjectId;
  symbol: string;
  price: number;
  currency: "USD";
  source: string;
  dataTimestamp: Date;
  retrievedAt: Date;
}
```

## Collection: exchangeRateSnapshots

```typescript
interface ExchangeRateSnapshot {
  _id: ObjectId;
  baseCurrency: "USD";
  quoteCurrency: "THB";
  rate: number;
  source: string;
  dataTimestamp: Date;
  retrievedAt: Date;
}
```

## Collection: calculationHistory

```typescript
interface CalculationHistory {
  _id: ObjectId;
  symbol: string;
  averageCost: number;
  shares: number;
  currentPrice: number;
  usdThb: number;
  profitTargetPercent: number;
  targetPrice: number;
  requiredUpsidePercent: number;
  profitUsd: number;
  profitThb: number;
  createdAt: Date;
}
```

Database requirements:
- Create indexes.
- Validate document structures.
- Use server-side database access only.
- Never expose MongoDB connection strings.
- Avoid storing unnecessary personal information.
- Use environment variables for secrets.
- Calculation history must be optional.

For MVP, allow the calculator to work without a database connection.

---

# 8. Free-Tier Deployment Requirements

## Vercel

Deploy:
- React frontend
- TypeScript serverless API

Requirements:
- Single repository.
- Automatic GitHub deployment.
- Environment variable configuration.
- HTTPS.
- Production and preview environments.
- API rate limiting.
- Monitor usage against the current free-tier limits.

## MongoDB Atlas

Use M0 Free Cluster.

Requirements:
- Configure database user with least privilege.
- Restrict network access.
- Store MongoDB URI in Vercel environment variables.
- Do not expose the URI to React.
- Avoid unnecessary database polling.

## Free API Constraints

The application must:
- Respect Finnhub free-tier limitations.
- Respect Frankfurter availability and update schedule.
- Avoid excessive API calls.
- Use caching.
- Show last updated timestamp.
- Handle rate limiting and provider outages.

Do not assume free-tier limits are unlimited.

---

# 9. Code Review — Matt Pocock-Inspired

Use a high-signal TypeScript code review style inspired by Matt Pocock.

Principles:
- Strong TypeScript inference.
- Avoid `any`.
- Prefer simple functions.
- Avoid unnecessary abstractions.
- Use discriminated unions for state.
- Use `satisfies` where appropriate.
- Strict TypeScript mode.
- Keep calculation functions pure.
- Avoid duplicated business logic.
- Review correctness before style.
- Avoid unnecessary return type annotations where inference is sufficient.
- Do not suppress TypeScript errors without justification.

Review:
- Correctness
- Type safety
- Readability
- Maintainability
- Performance
- Scope control
- Test coverage

---

# 10. Claude Code Security Review

Integrate:

https://github.com/anthropics/claude-code-security-review

Requirements:
- Run `/security-review` before significant commits.
- Configure GitHub Actions security review.
- Review changed code.
- Identify confirmed security vulnerabilities.
- Fix confirmed findings.
- Document unresolved findings.
- Use least-privilege GitHub Actions permissions.
- Do not expose secrets to untrusted fork PRs.

Security review must not replace conventional testing or manual security review.

---

# 11. Security Requirements

## Frontend

- Never expose Finnhub API keys.
- Never expose MongoDB connection strings.
- Avoid unsafe HTML rendering.
- Validate user inputs.
- Use React safely.
- Do not store sensitive credentials in localStorage.

## API

- Validate all incoming requests.
- Use Zod.
- Restrict outbound API requests to configured providers.
- Prevent SSRF.
- Implement rate limiting.
- Do not expose stack traces.
- Do not log secrets.
- Use safe error messages.
- Validate ticker symbols.
- Restrict input sizes.

## Database

- Use least-privilege access.
- Use environment variables.
- Do not expose MongoDB to unrestricted public access.
- Never commit `.env` files.
- Validate all documents.

---

# 12. Testing

## Unit Tests

Use Vitest.

Test:
- Total Cost
- Market Value
- Unrealized P/L
- ROI
- Break-even
- Required Upside
- Required Recovery
- Target Price
- Profit USD
- Profit THB
- DCA
- Position sizing
- Risk/reward
- What-if scenarios
- Partial sell
- Invalid inputs
- Zero shares
- Negative values
- Decimal precision

## Integration Tests

Test:
- Finnhub integration
- Frankfurter integration
- MongoDB repository
- API validation
- API caching
- Rate-limit handling
- Provider failure behavior

## Frontend Tests

Use React Testing Library.

Test:
- Input validation
- Loading states
- Error states
- Target scenarios
- Calculated values
- Copy-to-clipboard
- Responsive behavior

---

# 13. Acceptance Criteria

The project is complete only when:

- React frontend runs.
- TypeScript API runs.
- MongoDB connection works.
- Vercel deployment succeeds.
- Finnhub quote integration works.
- Frankfurter FX integration works.
- API keys remain server-side.
- User can enter Average Cost and Shares.
- Current Price and USD/THB are retrieved from APIs.
- All fundamental financial formulas are implemented.
- Target scenarios work dynamically.
- USD and THB profit outputs are correct.
- API failures are handled safely.
- Tests pass.
- Security review is configured.
- README documents setup and deployment.
- No required feature remains a placeholder.

---

# 14. Claude Code Workflow

## Phase 1 — Planning

- Read SPEC.md.
- Review project structure.
- Propose implementation tasks.
- Identify architectural trade-offs.
- Confirm free-tier compatibility.

## Phase 2 — Foundation

- Initialize React + TypeScript + Vite.
- Configure Tailwind and shadcn/ui.
- Configure Vercel API.
- Configure MongoDB.
- Configure environment variables.
- Configure linting and testing.

## Phase 3 — Financial Calculation Engine

- Implement all formulas.
- Add unit tests.
- Validate edge cases.
- Ensure calculation correctness.

## Phase 4 — API

- Implement Finnhub provider.
- Implement Frankfurter integration.
- Implement API endpoints.
- Implement MongoDB repositories.
- Implement caching and rate limiting.

## Phase 5 — Frontend

- Implement dashboard.
- Implement position inputs.
- Implement target simulator.
- Implement What-if simulator.
- Implement DCA simulator.
- Implement risk/reward.
- Implement portfolio overview.
- Implement responsive UI.

## Phase 6 — Integration

- Connect frontend to APIs.
- Verify calculations.
- Verify loading and error states.
- Verify free-tier constraints.

## Phase 7 — Review

- Run unit tests.
- Run integration tests.
- Run frontend tests.
- Run TypeScript checks.
- Run lint.
- Run Matt Pocock-inspired code review.
- Run Claude Code Security Review.
- Fix confirmed issues.
- Re-run tests.

## Phase 8 — Deployment

- Configure Vercel.
- Configure environment variables.
- Configure MongoDB Atlas.
- Deploy.
- Verify production.
- Document deployment steps.

---

# Final Instruction

Build a complete, functional, secure, and maintainable Stock Position Analyzer.

Prioritize:
1. Financial calculation correctness.
2. Security.
3. Free-tier deployability.
4. Type safety.
5. Maintainability.
6. Impactful UX/UI.

Do not fabricate stock prices or exchange rates.

Do not expose secrets.

Do not skip tests.

Do not declare the project complete until all acceptance criteria have been met.
