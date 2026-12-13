import {
  type QueryClient,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { fetchSymbolLogo } from "@/services/api-client";
import {
  logoQueryKey,
  preloadLogoImage,
  readLogoEntry,
  writeLogoToDisk,
} from "@/lib/logo-cache";

const STALE_MS = 7 * 24 * 60 * 60 * 1000;

export type SymbolLogoData = { symbol: string; logoUrl: string | null };

async function fetchAndCacheLogo(symbol: string): Promise<SymbolLogoData> {
  const sym = symbol.trim().toUpperCase();
  const data = await fetchSymbolLogo(sym);
  writeLogoToDisk(sym, data.logoUrl);
  return data;
}

function initialLogoFromDisk(symbol: string): {
  data: SymbolLogoData;
  updatedAt: number;
} | undefined {
  const sym = symbol.trim().toUpperCase();
  if (!/^[A-Z0-9.-]{1,12}$/.test(sym)) return undefined;
  const entry = readLogoEntry(sym);
  if (!entry) return undefined;
  if (entry.logoUrl) preloadLogoImage(entry.logoUrl);
  return {
    data: { symbol: sym, logoUrl: entry.logoUrl },
    updatedAt: entry.savedAt,
  };
}

export function useSymbolLogo(symbol: string) {
  const sym = symbol.trim().toUpperCase();
  const valid = /^[A-Z0-9.-]{1,12}$/.test(sym);

  const seeded = valid ? initialLogoFromDisk(sym) : undefined;

  return useQuery({
    queryKey: logoQueryKey(sym),
    queryFn: () => fetchAndCacheLogo(sym),
    enabled: valid,
    initialData: seeded?.data,
    initialDataUpdatedAt: seeded?.updatedAt,
    staleTime: STALE_MS,
    gcTime: STALE_MS * 2,
    refetchOnWindowFocus: false,
  });
}

export function prefetchSymbolLogo(queryClient: QueryClient, symbol: string) {
  const sym = symbol.trim().toUpperCase();
  if (!/^[A-Z0-9.-]{1,12}$/.test(sym)) return Promise.resolve();

  const seeded = initialLogoFromDisk(sym);
  if (seeded) {
    queryClient.setQueryData(logoQueryKey(sym), seeded.data, {
      updatedAt: seeded.updatedAt,
    });
  }

  return queryClient.prefetchQuery({
    queryKey: logoQueryKey(sym),
    queryFn: () => fetchAndCacheLogo(sym),
    staleTime: STALE_MS,
  });
}

export function prefetchSymbolLogos(queryClient: QueryClient, symbols: string[]) {
  const unique = [...new Set(symbols.map((s) => s.trim().toUpperCase()).filter(Boolean))];
  return Promise.all(unique.map((s) => prefetchSymbolLogo(queryClient, s)));
}

/** Prefetch logos when symbol or portfolio list changes. */
export function usePrefetchLogos(symbol: string, portfolioSymbols: string[]) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (symbol) void prefetchSymbolLogo(queryClient, symbol);
  }, [queryClient, symbol]);

  useEffect(() => {
    if (portfolioSymbols.length === 0) return;
    void prefetchSymbolLogos(queryClient, portfolioSymbols);
  }, [queryClient, portfolioSymbols.join(",")]);
}