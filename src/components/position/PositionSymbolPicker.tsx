import { ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { StockLogo } from "@/components/position/StockLogo";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePositions } from "@/hooks/use-positions";
import { prefetchSymbolLogo } from "@/hooks/use-symbol-logo";
import { searchSymbols } from "@/services/api-client";
import type { PositionDocument } from "@/types/position";
import { cn } from "@/lib/utils";

type PositionSymbolPickerProps = {
  symbol: string;
  error?: string;
  onSymbolChange: (symbol: string) => void;
  onLoadPosition: (position: Pick<PositionDocument, "symbol" | "averageCost" | "shares">) => void;
};

export function PositionSymbolPicker({
  symbol,
  error,
  onSymbolChange,
  onLoadPosition,
}: PositionSymbolPickerProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(symbol);
  const [debouncedQ, setDebouncedQ] = useState("");

  const queryClient = useQueryClient();
  const positionsQuery = usePositions();

  useEffect(() => {
    setQuery(symbol);
  }, [symbol]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(query.trim()), 300);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const searchQuery = useQuery({
    queryKey: ["symbol-search", debouncedQ],
    queryFn: () => searchSymbols(debouncedQ),
    enabled: open && debouncedQ.length >= 1,
    staleTime: 60_000,
  });

  const saved = positionsQuery.data ?? [];
  const qUpper = query.trim().toUpperCase();

  const filteredSaved = useMemo(() => {
    if (!qUpper) return saved;
    return saved.filter(
      (p) =>
        p.symbol.includes(qUpper) ||
        p.symbol.startsWith(qUpper) ||
        p.symbol.toLowerCase().includes(query.trim().toLowerCase()),
    );
  }, [saved, qUpper, query]);

  const searchHits = useMemo(() => {
    const hits = searchQuery.data ?? [];
    const savedSyms = new Set(saved.map((p) => p.symbol));
    return hits.filter((h) => !savedSyms.has(h.symbol));
  }, [searchQuery.data, saved]);

  function pickSymbol(next: string) {
    const upper = next.toUpperCase();
    void prefetchSymbolLogo(queryClient, upper);
    onSymbolChange(upper);
    setQuery(upper);
    setOpen(false);
  }

  function pickSaved(p: PositionDocument) {
    onLoadPosition(p);
    setQuery(p.symbol);
    setOpen(false);
  }

  const showDropdown =
    open &&
    (positionsQuery.isLoading ||
      filteredSaved.length > 0 ||
      searchHits.length > 0 ||
      searchQuery.isFetching ||
      debouncedQ.length >= 1);

  return (
    <div ref={rootRef} className="relative space-y-2">
      <Label htmlFor={listId}>Symbol</Label>
      <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id={listId}
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            autoComplete="off"
            className="pl-9 pr-9 font-semibold uppercase"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value.toUpperCase());
              onSymbolChange(e.target.value.toUpperCase());
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
            }}
          />
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            aria-label="Toggle symbol list"
            onClick={() => setOpen((v) => !v)}
          >
            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
          </button>
      </div>
      {error ? <p className="text-[12px] text-loss">{error}</p> : null}

      {showDropdown ? (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-72 overflow-y-auto rounded-lg border border-border bg-card shadow-lg">
          {positionsQuery.isLoading ? (
            <p className="px-3 py-3 text-sm text-muted-foreground">Loading portfolio…</p>
          ) : null}
          {!positionsQuery.isLoading && filteredSaved.length > 0 ? (
            <div>
              <p className="sticky top-0 border-b border-border bg-card px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Portfolio
              </p>
              <ul>
                {filteredSaved.map((p) => (
                  <li key={p._id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-muted/50"
                      onClick={() => pickSaved(p)}
                    >
                      <StockLogo symbol={p.symbol} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="font-semibold">{p.symbol}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {p.shares} sh · avg ${p.averageCost.toFixed(4)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {debouncedQ.length >= 1 ? (
            <div>
              <p className="sticky top-0 border-b border-border bg-card px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Search
              </p>
              {searchQuery.isFetching ? (
                <p className="px-3 py-3 text-sm text-muted-foreground">Searching…</p>
              ) : null}
              {!searchQuery.isFetching && searchHits.length === 0 ? (
                <p className="px-3 py-3 text-sm text-muted-foreground">No symbols found</p>
              ) : null}
              <ul>
                {searchHits.map((hit) => (
                  <li key={hit.symbol}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-muted/50"
                      onClick={() => pickSymbol(hit.symbol)}
                    >
                      <StockLogo symbol={hit.symbol} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="font-semibold">{hit.displaySymbol}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {hit.description}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : filteredSaved.length === 0 ? (
            <p className="px-3 py-3 text-sm text-muted-foreground">Type to search tickers</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}