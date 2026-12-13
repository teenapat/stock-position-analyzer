import { assertAllowedOutboundUrl } from "./security.js";
import { cacheGet, cacheSet } from "./cache.js";

const QUOTE_TTL = Number(process.env.CACHE_TTL_QUOTE_SECONDS ?? 60);
const FX_TTL = Number(process.env.CACHE_TTL_FX_SECONDS ?? 3600);

type FinnhubQuote = {
  c: number;
  d?: number;
  dp?: number;
  h?: number;
  l?: number;
  o?: number;
  pc?: number;
  t?: number;
};

type FrankfurterRates = {
  base: string;
  date: string;
  rates: Record<string, number>;
};

export async function fetchStockQuote(symbol: string) {
  const cacheKey = `quote:${symbol}`;
  const cached = cacheGet<{
    symbol: string;
    price: number;
    source: string;
    dataTimestamp: string;
    retrievedAt: string;
  }>(cacheKey);
  if (cached) return { ...cached, fromCache: true as const };

  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) {
    throw new Error("FINNHUB_API_KEY is not configured");
  }

  const url = new URL("https://finnhub.io/api/v1/quote");
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("token", apiKey);
  assertAllowedOutboundUrl(url);

  const response = await fetch(url.toString());
  if (response.status === 429) {
    throw new Error("RATE_LIMIT");
  }
  if (!response.ok) {
    throw new Error("PROVIDER_ERROR");
  }

  const json = (await response.json()) as FinnhubQuote;
  if (!Number.isFinite(json.c) || json.c <= 0) {
    throw new Error("INVALID_QUOTE");
  }

  const retrievedAt = new Date().toISOString();
  const dataTimestamp =
    json.t && json.t > 0
      ? new Date(json.t * 1000).toISOString()
      : retrievedAt;

  const data = {
    symbol,
    price: json.c,
    source: "Finnhub",
    dataTimestamp,
    retrievedAt,
  };
  cacheSet(cacheKey, data, QUOTE_TTL);
  return { ...data, fromCache: false as const };
}

export async function fetchUsdThbRate() {
  const cacheKey = "fx:USD:THB";
  const cached = cacheGet<{
    rate: number;
    source: string;
    dataTimestamp: string;
    retrievedAt: string;
  }>(cacheKey);
  if (cached) return { ...cached, fromCache: true as const };

  const url = new URL("https://api.frankfurter.dev/v2/rates");
  url.searchParams.set("base", "USD");
  url.searchParams.set("symbols", "THB");
  assertAllowedOutboundUrl(url);

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error("PROVIDER_ERROR");
  }

  const json = (await response.json()) as FrankfurterRates;
  const rate = json.rates?.THB;
  if (!Number.isFinite(rate) || rate! <= 0) {
    throw new Error("INVALID_FX");
  }

  const retrievedAt = new Date().toISOString();
  const data = {
    rate: rate!,
    source: "Frankfurter",
    dataTimestamp: json.date ? `${json.date}T00:00:00.000Z` : retrievedAt,
    retrievedAt,
  };
  cacheSet(cacheKey, data, FX_TTL);
  return { ...data, fromCache: false as const };
}