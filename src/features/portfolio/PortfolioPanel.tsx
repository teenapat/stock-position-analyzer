import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createPosition, deletePosition, listPositions } from "@/services/api-client";
import { formatUsd } from "@/lib/utils";

type PortfolioPanelProps = {
  symbol: string;
  averageCost: number;
  shares: number;
  onLoad: (p: { symbol: string; averageCost: number; shares: number }) => void;
};

export function PortfolioPanel({ symbol, averageCost, shares, onLoad }: PortfolioPanelProps) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["positions"],
    queryFn: listPositions,
    retry: false,
  });

  const saveMutation = useMutation({
    mutationFn: () => createPosition({ symbol, averageCost, shares }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["positions"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: deletePosition,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["positions"] }),
  });

  const dbUnavailable = query.isError;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Saved Positions</CardTitle>
          <CardDescription>MongoDB optional — requires API + database configured.</CardDescription>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={() => query.refetch()}
          disabled={query.isFetching}
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button
          type="button"
          disabled={saveMutation.isPending || dbUnavailable || shares <= 0}
          onClick={() => saveMutation.mutate()}
        >
          Save current position
        </Button>
        {dbUnavailable ? (
          <p className="text-sm text-muted-foreground">
            Could not load positions. Use `vercel dev` with `MONGODB_URI` for full persistence.
          </p>
        ) : null}
        <ul className="divide-y rounded-md border">
          {(query.data ?? []).map((p) => (
            <li
              key={p._id}
              className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
            >
              <button
                type="button"
                className="text-left hover:text-primary"
                onClick={() => onLoad(p)}
              >
                <span className="font-semibold">{p.symbol}</span> · {p.shares} sh @{" "}
                {formatUsd(p.averageCost, 4)}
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
      </CardContent>
    </Card>
  );
}