# แผนพัฒนา Stock Position Analyzer

อิงจาก [SPEC.md](./spec.md) · สถานะ repo: ยังไม่มีโค้ด (เริ่มจากศูนย์)

---

## สรุปเป้าหมาย

| ลำดับ | เป้าหมาย |
|------|-----------|
| 1 | ความถูกต้องของสูตรการเงิน |
| 2 | ความปลอดภัย (ไม่รั่ว API key / MongoDB URI) |
| 3 | Deploy ได้บน free tier (Vercel + Atlas M0) |
| 4 | Type-safe + ทดสอบได้ |
| 5 | UX แบบ fintech dashboard (dark, responsive) |

**MVP ที่ใช้ได้ทันที:** เครื่องคำนวณ + ดึงราคา/FX ผ่าน API โดย **ไม่บังคับ** MongoDB (ตาม spec §7)

---

## Environment Variables ที่ต้องเตรียม

บอกคุณเมื่อถึง Phase ที่ต้องใช้จริง — รายการนี้สำหรับ local + Vercel:

| ตัวแปร | จำเป็นเมื่อไหร่ | ที่มา / หมายเหตุ |
|--------|----------------|------------------|
| `FINNHUB_API_KEY` | Phase 4 (market quote) | สมัครฟรีที่ [finnhub.io](https://finnhub.io/) |
| `MONGODB_URI` | Phase 4+ (บันทึก position / snapshot) | MongoDB Atlas M0 → Connection string |
| `MONGODB_DB_NAME` | แนะนำ | เช่น `stock-analyzer` (ถ้าไม่ตั้ง ใช้ default ในโค้ด) |
| `NODE_ENV` | auto | `development` / `production` |
| `VITE_*` | **ไม่ใส่ secret** | ห้ามใส่ Finnhub/MongoDB ใน frontend |

**Optional (แนะนำภายหลัง):**

| ตัวแปร | ใช้ทำอะไร |
|--------|-----------|
| `RATE_LIMIT_MAX_PER_WINDOW` | จำกัด request ต่อ IP ต่อ API (ค่า default ในโค้ดได้) |
| `CACHE_TTL_QUOTE_SECONDS` | cache quote Finnhub |
| `CACHE_TTL_FX_SECONDS` | cache FX Frankfurter |
| `ALLOWED_ORIGINS` | CORS บน production |

**ไฟล์ที่จะสร้าง:** `.env.example` (ไม่มีค่าจริง) · `.env` local (gitignore)

---

## Phase 1 — Planning & โครงสร้าง (ปัจจุบัน)

**เป้าหมาย:** ล็อก scope, โครงโฟลเดอร์, ลำดับงาน, และ trade-offs

| Step | งาน | ผลลัพธ์ |
|------|-----|---------|
| 1.1 | อ่าน SPEC ทั้งฉบับ + acceptance criteria (§13) | Checklist ฟีเจอร์ |
| 1.2 | ยืนยัน mono-repo: Vite frontend + `/api` Vercel functions | โครงตาม §3 |
| 1.3 | แยก **pure calculations** (`src/calculations`) ออกจาก UI/API | ไม่ duplicate สูตร |
| 1.4 | ตัดสcope MVP: Dashboard + Target + What-if ก่อน; DCA/Risk/Portfolio เป็น wave 2 ในหน้าเดียวกันหรือแท็บ | ลดความเสี่ยง delay |
| 1.5 | บันทึกแผนนี้ + อัปเดตเมื่อจบแต่ละ phase | PLAN.md |

**Trade-offs ที่ยืนยันแล้ว**

- คำนวณหลักทำได้ทั้ง **client (pure)** และ **server POST /calculations/\*** เพื่อ validation เดียวกัน — UI ใช้ client เป็นหลักเพื่อ latency; API สำหรับ integration test / อนาคต mobile
- MongoDB: graceful degrade ถ้าไม่มี `MONGODB_URI`
- Finnhub free tier: cache + ปุ่ม refresh แทน polling

---

## Phase 2 — Foundation

**เป้าหมาย:** repo รันได้ locally, lint/test pipeline พร้อม

| Step | งาน | รายละเอียด |
|------|-----|------------|
| 2.1 | `npm create vite@latest` React + TS, ตั้งชื่อโปรเจกต์ใน root | ไม่ nested folder เกินจำเป็น |
| 2.2 | Tailwind + `tailwind.config` dark-first | สี green/red ตาม spec §4 |
| 2.3 | shadcn/ui init + components พื้นฐาน (Button, Card, Input, Label, Tabs, Badge, Skeleton, Toast) | ใต้ `src/components/ui/` |
| 2.4 | โครงโฟลเดอร์ตาม §3 (`features/`, `hooks/`, `schemas/`, `types/`, `pages/`) | |
| 2.5 | Vercel: `vercel.json` หรือ convention `/api/**/*.ts` | Node runtime |
| 2.6 | TS strict ใน `tsconfig` (frontend + api) | |
| 2.7 | Vitest + RTL setup | `tests/unit`, `tests/integration` |
| 2.8 | ESLint (+ optional Prettier ตาม convention โปรเจกต์) | |
| 2.9 | `.env.example`, `.gitignore`, `README.md` skeleton | |
| 2.10 | TanStack Query provider ใน `App.tsx` | base URL `/api` |

**Exit criteria:** `npm run dev` เปิดหน้า placeholder · `npm test` รันได้ (แม้ยังไม่มีเทส)

---

## Phase 3 — Financial Calculation Engine

**เป้าหมาย:** โมดูลคำนวณ pure + unit tests ครบ §5

| Step | งาน | สูตร / หมายเหตุ |
|------|-----|----------------|
| 3.1 | เลือก decimal lib (เช่น `decimal.js` หรือ `big.js`) | ทุกสูตรเงิน |
| 3.2 | `position.ts` — total cost, market value, unrealized P/L, ROI, break-even, recovery, P/L THB | §5.1–5.6, 5.11–5.12 |
| 3.3 | `targets.ts` — target price, upside, profit USD/THB | §5.7–5.10 |
| 3.4 | `what-if.ts` — future price, value, hypothetical P/L, ROI | §5.16–5.18 |
| 3.5 | `dca.ts` | §5.13 |
| 3.6 | `position-size.ts` | §5.14 (validate entry > stop) |
| 3.7 | `risk-reward.ts` | §5.15 |
| 3.8 | `partial-sell.ts` | §5.20 |
| 3.9 | `drawdown.ts` (ถ้าใช้ใน risk feature) | §5.19 |
| 3.10 | Zod schemas ใน `src/schemas/` mirror inputs | แชร์กับ API ภายหลัง |
| 3.11 | Unit tests: happy path + edge (0 shares, negative, precision) | §12 |

**Exit criteria:** coverage สูตรหลัก · ไม่มี `any` ใน calculations

---

## Phase 4 — API (Serverless)

**เป้าหมาย:** endpoints §6 พร้อม validation, cache, rate limit, security

**ต้องมี env:** `FINNHUB_API_KEY` (quote) · `MONGODB_URI` (optional สำหรับ positions/history)

### 4.A Shared API lib (`api/lib/`)

| Step | งาน |
|------|-----|
| 4.1 | `validation.ts` — Zod + response envelope `{ success, data?, error? }` |
| 4.2 | `security.ts` — rate limit (in-memory หรือ Vercel KV ถ้าต้องการภายหลัง), symbol whitelist/regex, body size limit |
| 4.3 | `market-provider.ts` — abstraction Finnhub + validate response |
| 4.4 | `mongodb.ts` — connect singleton; ถ้าไม่มี URI return null และ endpoints positions ตอบ 503 พร้อมข้อความชัดเจน |
| 4.5 | Cache layer (memory TTL ต่อ serverless instance) สำหรับ quote + FX |

### 4.B Market data

| Step | Endpoint | งาน |
|------|----------|-----|
| 4.6 | `GET /api/market-data/quote?symbol=` | Finnhub, cache, source + timestamp |
| 4.7 | `GET /api/market-data/fx` | Frankfurter USD→THB, cache, rate date |

### 4.C Positions (MongoDB)

| Step | Endpoint |
|------|----------|
| 4.8 | `GET/POST /api/positions` |
| 4.9 | `PUT/DELETE /api/positions/[id]` |
| 4.10 | Indexes: `positions.symbol`, snapshot `retrievedAt` TTL optional |

### 4.D Calculations (POST + Zod body)

| Step | Endpoint | ใช้ pure functions จาก `src/calculations` (share ผ่าน import path) |
|------|----------|---------------------------------------------------------------------|
| 4.11 | `/api/calculations/targets` | |
| 4.12 | `/api/calculations/dca` | |
| 4.13 | `/api/calculations/position-size` | |
| 4.14 | `/api/calculations/risk-reward` | |
| 4.15 | `/api/calculations/what-if` | |
| 4.16 | `/api/calculations/partial-sell` | |

### 4.E Integration tests

| Step | งาน |
|------|-----|
| 4.17 | Mock Finnhub/Frankfurter · ทดสอบ validation, cache hit, rate limit, provider failure |

**Exit criteria:** เรียก quote/fx ด้วย key จริงใน local สำเร็จ · ไม่มี key ใน bundle frontend

---

## Phase 5 — Frontend

**เป้าหมาย:** dashboard ครบ UX §4 + features §3

| Step | งาน | Component / feature |
|------|-----|---------------------|
| 5.1 | Layout หลัก dark, header, responsive grid | `pages/Dashboard` |
| 5.2 | Position input form (RHF + Zod): symbol, avg cost, shares | `calculator/` |
| 5.3 | ดึง quote + FX ด้วย TanStack Query; ปุ่ม refresh; stale indicator | `hooks/useMarketData` |
| 5.4 | Manual override ราคา / FX (ชัดว่า override vs API) | |
| 5.5 | Position overview cards | metrics จาก calculations client-side |
| 5.6 | Target simulator: preset 0–30% + custom; copy clipboard | `features/targets/` |
| 5.7 | What-if simulator: preset % + custom | `features/position/` |
| 5.8 | DCA form + ผลลัพธ์ | `features/dca/` |
| 5.9 | Position size + Risk/Reward | `features/risk/` |
| 5.10 | Portfolio: list positions จาก API (ถ้ามี DB) + local-only fallback | `features/portfolio/` |
| 5.11 | Loading / error / empty states; แยก reference FX จาก broker rate (ข้อความ spec) | |
| 5.12 | Charts (ถ้ามีใน scope): minimal sparkline optional — ไม่บังคับใน MVP ถ้าไม่มี historical API | `charts/` |

**Exit criteria:** กรอก cost/shares แล้วเห็นค่าตรงกับ unit tests · mobile ใช้ได้

---

## Phase 6 — Integration

**เป้าหมาย:** end-to-end บน local + preview

| Step | งาน |
|------|-----|
| 6.1 | wire ทุกฟอร์มกับ calculations + API market data |
| 6.2 | ทดสอบสถานการณ์ Finnhub rate limit / offline (ข้อความผู้ใช้ปลอดภัย) |
| 6.3 | ทดสอบมี/ไม่มี MongoDB |
| 6.4 | ตรวจสอบตัวเลข sample มือ (NVDA ตัวอย่าง) กับสูตร |
| 6.5 | Frontend tests: validation, targets, clipboard | §12 |

---

## Phase 7 — Review & Quality

| Step | งาน |
|------|-----|
| 7.1 | `tsc --noEmit` · lint · `npm test` ทั้งหมด |
| 7.2 | Code review สไตล์ Matt Pocock (§9): inference, no `any`, pure calc |
| 7.3 | `.github/workflows/security-review.yml` ตาม §10 (least privilege) |
| 7.4 | รัน security review บน diff · แก้ confirmed issues |
| 7.5 | อัปเดต README: setup, env, scripts, deploy |

---

## Phase 8 — Deployment

| Step | งาน |
|------|-----|
| 8.1 | GitHub repo + push |
| 8.2 | Vercel connect: root, framework Vite, env ใน dashboard |
| 8.3 | MongoDB Atlas: IP allowlist (0.0.0.0/0 สำหรับ serverless หรือ Vercel egress — ตามที่ Atlas รองรับ), user readWrite บน DB เดียว |
| 8.4 | Production smoke: quote, fx, calculator, HTTPS |
| 8.5 | ตรวจ free-tier usage (Finnhub calls, Vercel invocations) |

---

## ลำดับการขอ ENV จากคุณ

| จังหวะ | ต้องการ |
|--------|---------|
| **ก่อนเริ่ม Phase 4** | `FINNHUB_API_KEY` (ทดสอบ quote จริง) |
| **ก่อน Phase 4 positions / Phase 8** | `MONGODB_URI` (+ ชื่อ DB ถ้าต้องการ) |
| Phase 2–3 | **ไม่ต้องมี env** — คำนวณและ UI mock ได้ |

เมื่อพร้อม ส่งใน `.env` local (ไม่ commit) หรือบอกว่าตั้งในเครื่องแล้ว — จะใช้ `.env.example` เป็นสัญญา

---

## Acceptance Criteria Mapping (§13)

| Criteria | Phase หลัก |
|----------|------------|
| React + API รัน | 2, 4 |
| MongoDB | 4, 8 |
| Finnhub / Frankfurter | 4, 6 |
| สูตรครบ | 3 |
| Target / USD-THB | 3, 5 |
| Tests pass | 3, 4, 6, 7 |
| Security review | 7 |
| README deploy | 7, 8 |

---

## ขั้นถัดไป (เมื่อคุณสั่ง "เริ่มทำ")

1. ดำเนิน **Phase 2** ทันที (ไม่ต้องมี env)
2. ทำ **Phase 3** คู่ขนานได้หลังโครงพร้อม
3. หยุดขอ **`FINNHUB_API_KEY`** ก่อน implement quote จริง