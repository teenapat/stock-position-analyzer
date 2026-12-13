import type { ApiResponse } from "@/types/api";
import type { FxData, PositionDocument, QuoteData } from "@/types/position";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const json = (await res.json()) as ApiResponse<T>;
  if (!json.success) {
    throw new Error(json.error.message);
  }
  return json.data;
}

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