import { StockLogo } from "@/components/position/StockLogo";
import { usePositions } from "@/hooks/use-positions";
import type { PositionDocument } from "@/types/position";
import { cn, formatUsd } from "@/lib/utils";

type PortfolioQuickListProps = {
  activeSymbol: string;
  onSelect: (p: Pick<PositionDocument, "symbol" | "averageCost" | "shares">) => void;
};

export function PortfolioQuickList({ activeSymbol, onSelect }: PortfolioQuickListProps) {
  const positionsQuery = usePositions();
  const items = positionsQuery.data ?? [];
  const active = activeSymbol.toUpperCase();

  if (positionsQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading portfolio…</p>;
  }

  if (positionsQuery.isError) {
    return null;
  }

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No saved positions — save below to add one.</p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-[12px] font-medium text-muted-foreground">Saved in portfolio</p>
      <ul className="flex flex-col gap-1.5">
        {items.map((p) => {
          const selected = p.symbol === active;
          return (
            <li key={p._id}>
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                  selected
                    ? "border-primary/40 bg-primary/5"
                    : "border-border bg-background/40 hover:bg-muted/40",
                )}
                onClick={() => onSelect(p)}
              >
                <StockLogo symbol={p.symbol} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">{p.symbol}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {p.shares} sh · avg {formatUsd(p.averageCost, 4)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}