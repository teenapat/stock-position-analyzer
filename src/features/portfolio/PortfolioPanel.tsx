import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Trash2 } from "lucide-react";
import { StockLogo } from "@/components/position/StockLogo";
import { Button } from "@/components/ui/button";
import { createPosition, deletePosition } from "@/services/api-client";
import { usePositions } from "@/hooks/use-positions";
import { PortfolioSignInHint } from "@/components/auth/PortfolioAuthGate";
import { useAuth } from "@/hooks/use-auth";
import { formatUsd, softSection } from "@/lib/utils";

type PortfolioPanelProps = {
  symbol: string;
  averageCost: number;
  shares: number;
  onLoad: (p: { symbol: string; averageCost: number; shares: number }) => void;
};

export function PortfolioPanel({ symbol, averageCost, shares, onLoad }: PortfolioPanelProps) {
  const qc = useQueryClient();
  const auth = useAuth();
  const query = usePositions();

  const saveMutation = useMutation({
    mutationFn: () => createPosition({ symbol, averageCost, shares }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["positions"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: deletePosition,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["positions"] }),
  });

  const needsSignIn = auth.enabled && !auth.user;
  const dbUnavailable = query.isError && !needsSignIn;

  return (
    <section className={softSection}>
      <div className="flex flex-row items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Saved Positions</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Same list as in Your position — save or load from the sidebar.
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={() => query.refetch()}
          disabled={query.isFetching}
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
      <div className="mt-4 space-y-4">
        <PortfolioSignInHint />
        {auth.portfolioReady ? (
          <>
            <Button
              type="button"
              disabled={saveMutation.isPending || dbUnavailable || shares <= 0}
              onClick={() => saveMutation.mutate()}
            >
              Save current position
            </Button>
            {dbUnavailable ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Could not load positions. Use `npm run dev:api` with `MONGODB_URI` configured.
              </p>
            ) : null}
          </>
        ) : null}
        {needsSignIn ? null : (
        <ul className="divide-y divide-border border-t border-border">
          {(query.data ?? []).map((p) => (
            <li
              key={p._id}
              className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
            >
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-3 text-left hover:text-primary"
                onClick={() => onLoad(p)}
              >
                <StockLogo symbol={p.symbol} size="sm" />
                <span>
                  <span className="font-semibold">{p.symbol}</span> · {p.shares} sh @{" "}
                  {formatUsd(p.averageCost, 4)}
                </span>
              </button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => deleteMutation.mutate(p._id)}
              >
                <Trash2 className="h-4 w-4 text-muted-foreground" />
              </Button>
            </li>
          ))}
          {query.data?.length === 0 && !query.isLoading ? (
            <li className="p-3 text-sm text-muted-foreground">No saved positions yet.</li>
          ) : null}
        </ul>
        )}
      </div>
    </section>
  );
}