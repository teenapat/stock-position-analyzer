import { useQuery } from "@tanstack/react-query";
import { fetchCandles, type ChartRange } from "@/services/api-client";

export function useStockCandles(symbol: string, range: ChartRange) {
  const sym = symbol.trim().toUpperCase();
  return useQuery({
    queryKey: ["candles", sym, range],
    queryFn: () => fetchCandles(sym, range),
    enabled: sym.length > 0,
    staleTime: 60_000,
  });
}