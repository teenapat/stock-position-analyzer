import type { ApiResponse } from "@/types/api";
import type { CandleBar, CandlesData, ChartRange, FxData, PositionDocument, QuoteData } from "@/types/position";

export class ApiRequestError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  let json: ApiResponse<T>;
  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new ApiRequestError(
      "INTERNAL",
      res.ok ? "Invalid API response" : `Request failed (${res.status})`,
    );
  }
  if (!json.success) {
    throw new ApiRequestError(json.error.code, json.error.message);
  }
  return json.data;
}

export type AuthState = {
  enabled: boolean;
  user: { email: string; name: string | null } | null;
};

export function fetchAuthMe() {
  return request<AuthState>("/api/auth/me");
}

export function logout() {
  return request<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
}

export const googleSignInPath = "/api/auth/google";

export function fetchQuote(symbol: string) {
  return request<QuoteData & { fromCache?: boolean }>(
    `/api/market-data/quote?symbol=${encodeURIComponent(symbol)}`,
  );
}

export function fetchFx() {
  return request<FxData & { fromCache?: boolean }>("/api/market-data/fx");
}

export function listPositions() {
  return request<PositionDocument[]>("/api/positions");
}

export function createPosition(body: {
  symbol: string;
  averageCost: number;
  shares: number;
}) {
  return request<PositionDocument>("/api/positions", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function deletePosition(id: string) {
  return request<{ deleted: boolean }>(`/api/positions/${id}`, { method: "DELETE" });
}

export type SymbolSearchHit = {
  symbol: string;
  displaySymbol: string;
  description: string;
};

export function searchSymbols(query: string) {
  return request<SymbolSearchHit[]>(
    `/api/market-data/symbol-search?q=${encodeURIComponent(query)}`,
  );
}

export function fetchSymbolLogo(symbol: string) {
  return request<{ symbol: string; logoUrl: string | null }>(
    `/api/market-data/logo?symbol=${encodeURIComponent(symbol)}`,
  );
}

export function fetchCandles(symbol: string, range: ChartRange) {
  return request<CandlesData & { fromCache?: boolean }>(
    `/api/market-data/candles?symbol=${encodeURIComponent(symbol)}&range=${encodeURIComponent(range)}`,
  );
}

export type { CandleBar, ChartRange };