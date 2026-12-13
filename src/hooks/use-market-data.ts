import { useQuery } from "@tanstack/react-query";
import { fetchFx, fetchQuote } from "@/services/api-client";

export function useMarketData(symbol: string, enabled = true) {
  const quoteQuery = useQuery({
    queryKey: ["quote", symbol],
    queryFn: () => fetchQuote(symbol),
    enabled: enabled && symbol.length > 0,
    staleTime: 60_000,
    retry: 1,
  });

  const fxQuery = useQuery({
    queryKey: ["fx"],
    queryFn: fetchFx,
    staleTime: 3_600_000,
    retry: 1,
  });

  return { quoteQuery, fxQuery };
}