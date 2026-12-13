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

type FrankfurterRateRow = {
  date: string;
  base: string;
  quote: string;
  rate: number;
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
  const raw = await response.text();
  if (!response.ok) {
    if (
      response.status === 401 ||
      response.status === 403 ||
      raw.includes("Invalid API key")
    ) {
      throw new Error("INVALID_API_KEY");
    }
    throw new Error("PROVIDER_ERROR");
  }

  const json = JSON.parse(raw) as FinnhubQuote;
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

type SymbolSearchHit = {
  symbol: string;
  displaySymbol: string;
  description: string;
};

export async function searchSymbols(query: string): Promise<SymbolSearchHit[]> {
  const q = query.trim();
  if (q.length < 1) return [];

  const cacheKey = `search:${q.toLowerCase()}`;
  const cached = cacheGet<SymbolSearchHit[]>(cacheKey);
  if (cached) return cached;

  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) return [];

  const url = new URL("https://finnhub.io/api/v1/search");
  url.searchParams.set("q", q);
  url.searchParams.set("token", apiKey);
  assertAllowedOutboundUrl(url);

  const response = await fetch(url.toString());
  if (!response.ok) return [];

  const json = JSON.parse(await response.text()) as {
    result?: Array<{
      symbol: string;
      displaySymbol?: string;
      description: string;
      type?: string;
    }>;
  };

  const hits =
    json.result
      ?.filter((r) => {
        const t = r.type ?? "";
        return t === "Common Stock" || t === "" || t.includes("Stock");
      })
      .slice(0, 20)
      .map((r) => ({
        symbol: r.symbol.toUpperCase(),
        displaySymbol: (r.displaySymbol ?? r.symbol).toUpperCase(),
        description: r.description,
      })) ?? [];

  cacheSet(cacheKey, hits, 300);
  return hits;
}

export async function fetchSymbolLogo(symbol: string): Promise<{ logoUrl: string | null }> {
  const sym = symbol.trim().toUpperCase();
  if (!sym) return { logoUrl: null };

  const cacheKey = `logo:${sym}`;
  const cached = cacheGet<{ logoUrl: string | null }>(cacheKey);
  if (cached) return cached;

  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) return { logoUrl: null };

  const url = new URL("https://finnhub.io/api/v1/stock/profile2");
  url.searchParams.set("symbol", sym);
  url.searchParams.set("token", apiKey);
  assertAllowedOutboundUrl(url);

  const response = await fetch(url.toString());
  if (!response.ok) {
    const empty = { logoUrl: null };
    cacheSet(cacheKey, empty, 3600);
    return empty;
  }

  const json = JSON.parse(await response.text()) as { logo?: string };
  const data = {
    logoUrl: typeof json.logo === "string" && json.logo.length > 0 ? json.logo : null,
  };
  cacheSet(cacheKey, data, 604_800);
  return data;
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
  url.searchParams.set("quotes", "THB");
  assertAllowedOutboundUrl(url);

  const response = await fetch(url.toString());
  const raw = await response.text();
  if (!response.ok) {
    throw new Error("PROVIDER_ERROR");
  }

  const rows = JSON.parse(raw) as FrankfurterRateRow[];
  const row = Array.isArray(rows)
    ? rows.find((r) => r.quote === "THB" && r.base === "USD")
    : undefined;
  const rate = row?.rate;
  if (!Number.isFinite(rate) || rate! <= 0) {
    throw new Error("INVALID_FX");
  }

  const retrievedAt = new Date().toISOString();
  const data = {
    rate: rate!,
    source: "Frankfurter",
    dataTimestamp: row?.date ? `${row.date}T00:00:00.000Z` : retrievedAt,
    retrievedAt,
  };
  cacheSet(cacheKey, data, FX_TTL);
  return { ...data, fromCache: false as const };
}