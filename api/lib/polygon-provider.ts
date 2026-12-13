import { assertAllowedOutboundUrl } from "./security.js";
import { cacheGet, cacheSet } from "./cache.js";

const CANDLE_TTL = Number(process.env.CACHE_TTL_CANDLES_SECONDS ?? 300);

export type ChartRange = "1D" | "1W" | "1M" | "3M";

export type CandleBar = {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v?: number;
};

type Timespan = "minute" | "hour" | "day";

type AggAttempt = {
  multiplier: number;
  timespan: Timespan;
  msBack: number;
  /** When falling back to daily bars for a short-range view, keep only the last N sessions */
  tailBars?: number;
};

const RANGE_ATTEMPTS: Record<ChartRange, AggAttempt[]> = {
  // Free Polygon plans often return 0 intraday bars (DELAYED); daily aggregates still work.
  "1D": [
    { multiplier: 5, timespan: "minute", msBack: 2 * 24 * 60 * 60 * 1000 },
    { multiplier: 1, timespan: "hour", msBack: 5 * 24 * 60 * 60 * 1000 },
    { multiplier: 1, timespan: "day", msBack: 12 * 24 * 60 * 60 * 1000, tailBars: 5 },
  ],
  "1W": [
    { multiplier: 30, timespan: "minute", msBack: 8 * 24 * 60 * 60 * 1000 },
    { multiplier: 1, timespan: "day", msBack: 14 * 24 * 60 * 60 * 1000 },
  ],
  "1M": [{ multiplier: 1, timespan: "day", msBack: 35 * 24 * 60 * 60 * 1000 }],
  "3M": [{ multiplier: 1, timespan: "day", msBack: 95 * 24 * 60 * 60 * 1000 }],
};

type PolygonAggResponse = {
  status?: string;
  results?: Array<{
    t: number;
    o: number;
    h: number;
    l: number;
    c: number;
    v?: number;
  }>;
  error?: string;
  message?: string;
};

function mapBars(results: PolygonAggResponse["results"]): CandleBar[] {
  return (
    results
      ?.filter(
        (r) =>
          Number.isFinite(r.c) &&
          r.c > 0 &&
          Number.isFinite(r.t) &&
          Number.isFinite(r.o) &&
          Number.isFinite(r.h) &&
          Number.isFinite(r.l),
      )
      .map((r) => ({
        t: r.t,
        o: r.o,
        h: r.h,
        l: r.l,
        c: r.c,
        v: Number.isFinite(r.v) ? r.v : undefined,
      })) ?? []
  );
}

async function requestAgg(
  sym: string,
  attempt: AggAttempt,
  apiKey: string,
): Promise<CandleBar[]> {
  const toMs = Date.now();
  const fromMs = toMs - attempt.msBack;

  const url = new URL(
    `https://api.polygon.io/v2/aggs/ticker/${encodeURIComponent(sym)}/range/${attempt.multiplier}/${attempt.timespan}/${fromMs}/${toMs}`,
  );
  url.searchParams.set("adjusted", "true");
  url.searchParams.set("sort", "asc");
  url.searchParams.set("limit", "5000");
  url.searchParams.set("apiKey", apiKey);
  assertAllowedOutboundUrl(url);

  const response = await fetch(url.toString());
  const raw = await response.text();

  if (response.status === 429) {
    throw new Error("RATE_LIMIT");
  }

  let json: PolygonAggResponse;
  try {
    json = JSON.parse(raw) as PolygonAggResponse;
  } catch {
    throw new Error("PROVIDER_ERROR");
  }

  if (json.status === "ERROR" || json.error) {
    const err = json.error ?? json.message ?? "";
    if (/exceeded|rate limit|per minute/i.test(err)) {
      throw new Error("RATE_LIMIT");
    }
    if (/api key/i.test(err)) {
      throw new Error("INVALID_API_KEY");
    }
    if (!response.ok) {
      throw new Error("PROVIDER_ERROR");
    }
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("INVALID_API_KEY");
    }
    throw new Error("PROVIDER_ERROR");
  }

  let bars = mapBars(json.results);
  if (attempt.tailBars != null && bars.length > attempt.tailBars) {
    bars = bars.slice(-attempt.tailBars);
  }
  return bars;
}

export async function fetchStockCandles(symbol: string, range: ChartRange) {
  const sym = symbol.trim().toUpperCase();
  const cacheKey = `candles:${sym}:${range}`;
  const cached = cacheGet<{
    symbol: string;
    range: ChartRange;
    bars: CandleBar[];
    source: string;
    resolution: string;
    lastBarClose: number;
    lastBarAt: string;
    retrievedAt: string;
  }>(cacheKey);
  if (cached) return { ...cached, fromCache: true as const };

  const apiKey = process.env.POLYGON_API_KEY;
  if (!apiKey) {
    throw new Error("POLYGON_API_KEY is not configured");
  }

  const attempts = RANGE_ATTEMPTS[range];
  let bars: CandleBar[] = [];
  let resolution = "";

  for (const attempt of attempts) {
    bars = await requestAgg(sym, attempt, apiKey);
    if (bars.length > 0) {
      resolution = `${attempt.multiplier} ${attempt.timespan}`;
      break;
    }
  }

  if (bars.length === 0) {
    throw new Error("NO_CANDLES");
  }

  const last = bars[bars.length - 1]!;
  const retrievedAt = new Date().toISOString();
  const data = {
    symbol: sym,
    range,
    bars,
    source: "Polygon",
    resolution,
    lastBarClose: last.c,
    lastBarAt: new Date(last.t).toISOString(),
    retrievedAt,
  };
  cacheSet(cacheKey, data, CANDLE_TTL);
  return { ...data, fromCache: false as const };
}