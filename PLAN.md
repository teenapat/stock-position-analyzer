# แผนพัฒนา Stock Position Analyzer

อิงจาก [spec.md](./spec.md) · สถานะ repo: **implement ครบ Phase 1–7** (deploy production เป็น Phase 8 ตาม Vercel/Atlas ของคุณ)

---

## สรุปเป้าหมาย

| ลำดับ | เป้าหมาย |
|------|-----------|
| 1 | ความถูกต้องของสูตรการเงิน |
| 2 | ความปลอดภัย (ไม่รั่ว API key / MongoDB URI) |
| 3 | Deploy ได้บน free tier (Vercel + Atlas M0) |
| 4 | Type-safe + ทดสอบได้ |
| 5 | UX แบบ fintech dashboard (dark, responsive, Impeccable Soft Split) |

**MVP ที่ใช้ได้ทันที:** เครื่องคำนวณ + ดึงราคา/FX ผ่าน API โดย **ไม่บังคับ** MongoDB (ตาม spec §7)

**เพิ่มหลัง MVP:** Polygon chart, Google OAuth + portfolio ต่อ user ใน MongoDB, local API server สำหรับ Windows

---

## Environment Variables ที่ต้องเตรียม

| ตัวแปร | จำเป็นเมื่อไหร่ | ที่มา / หมายเหตุ |
|--------|----------------|------------------|
| `FINNHUB_API_KEY` | Quote | [finnhub.io](https://finnhub.io/) |
| `POLYGON_API_KEY` | Chart candles | [polygon.io](https://polygon.io/) |
| `MONGODB_URI` | บันทึก position | MongoDB Atlas M0 |
| `MONGODB_DB_NAME` | แนะนำ | เช่น `stock-position-analyzer` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Portfolio ส่วนตัว | Google Cloud OAuth Web client |
| `AUTH_SECRET` | Portfolio ส่วนตัว | สตริงสุ่ม 16+ ตัว — เซ็น cookie `spa_session` |
| `AUTH_BASE_URL` | OAuth local/prod | Local: `http://localhost:5173` |
| `AUTH_ALLOWED_EMAILS` | แนะนำ production | คั่นด้วย comma |
| `NODE_ENV` | auto | `development` / `production` |
| `VITE_*` | **ไม่ใส่ secret** | ห้ามใส่ Finnhub/Polygon/MongoDB ใน frontend |

**Optional:**

| ตัวแปร | ใช้ทำอะไร |
|--------|-----------|
| `RATE_LIMIT_MAX_PER_WINDOW` | จำกัด request ต่อ IP |
| `CACHE_TTL_*` | cache quote / FX / candles |
| `SNAPSHOT_*_MIN_SECONDS` | throttle Mongo snapshot writes |

**ไฟล์:** `.env.example` (สัญญา) · `.env` local (gitignore)

---

## Phase สรุปสถานะ

| Phase | สถานะ | หมายเหตุ |
|-------|--------|----------|
| 1 Planning | ✅ | PLAN.md, spec, trade-offs |
| 2 Foundation | ✅ | Vite, Tailwind, shadcn, Vitest, Vercel `/api` |
| 3 Calculations | ✅ | `src/calculations` + unit tests |
| 4 API | ✅ | Market, positions, calculations, auth, Polygon, snapshots |
| 5 Frontend | ✅ | Dashboard, chart, portfolio, auth UI, mobile app bar |
| 6 Integration | ✅ | Proxy 5173→3000, manual override, Mongo optional |
| 7 Review | ✅ | README, DESIGN/PRODUCT, security workflow, tests |
| 8 Deployment | ⏳ | ตั้ง env บน Vercel + Atlas + Google redirect URIs |

---

## Dev ที่ใช้อยู่

```bash
# Terminal 1
npm run dev:api

# Terminal 2
npm run dev
```

เปิด http://localhost:5173 — หลังแก้ไฟล์ใน `api/` ให้ **restart** `dev:api` (ไม่มี hot reload)

---

## Acceptance Criteria Mapping (§13)

| Criteria | สถานะ |
|----------|--------|
| React + API รัน | ✅ |
| MongoDB positions (+ `userId` เมื่อมี auth) | ✅ |
| Finnhub / Frankfurter / Polygon chart | ✅ |
| สูตรครบ + tests | ✅ |
| Google portfolio (optional env) | ✅ |
| Security review workflow | ✅ |
| README + spec + DESIGN | ✅ |
| Production deploy | รอ Phase 8 |

---

## ขั้นถัดไป (ถ้าต้องการ)

1. Deploy Vercel + ตั้ง env ตาม [README.md](./README.md)
2. Atlas: ตรวจ index `positions` (ลบ unique บน `symbol` อย่างเดียวถ้ามีข้อมูล legacy ชน)
3. `AUTH_ALLOWED_EMAILS` บน production