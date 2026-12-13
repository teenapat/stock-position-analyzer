import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { computePositionMetrics } from "@/calculations/position";
import { TargetSimulator } from "@/components/calculator/TargetSimulator";
import { WhatIfSimulator } from "@/components/calculator/WhatIfSimulator";
import { PositionOverview } from "@/components/dashboard/PositionOverview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DcaPanel } from "@/features/dca/DcaPanel";
import { PortfolioPanel } from "@/features/portfolio/PortfolioPanel";
import { RiskPanel } from "@/features/risk/RiskPanel";
import { useMarketData } from "@/hooks/use-market-data";
import { formatUsd } from "@/lib/utils";

const formSchema = z.object({
  symbol: z.string().trim().min(1).max(12),
  averageCost: z.coerce.number().positive(),
  shares: z.coerce.number().nonnegative(),
});

type FormValues = z.infer<typeof formSchema>;

const STALE_MS = 5 * 60 * 1000;

export function Dashboard() {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { symbol: "NVDA", averageCost: 100, shares: 10 },
  });

  const symbol = form.watch("symbol").toUpperCase();
  const averageCost = form.watch("averageCost");
  const shares = form.watch("shares");

  const { quoteQuery, fxQuery } = useMarketData(symbol);

  const [priceOverride, setPriceOverride] = useState<string | null>(null);
  const [fxOverride, setFxOverride] = useState<string | null>(null);
  const [overridePrice, setOverridePrice] = useState(false);
  const [overrideFx, setOverrideFx] = useState(false);

  useEffect(() => {
    if (quoteQuery.data && !overridePrice) {
      setPriceOverride(null);
    }
  }, [quoteQuery.data, overridePrice]);

  const currentPrice = useMemo(() => {
    if (overridePrice && priceOverride !== null && priceOverride !== "") {
      return Number(priceOverride);
    }
    return quoteQuery.data?.price ?? 0;
  }, [overridePrice, priceOverride, quoteQuery.data]);

  const usdThb = useMemo(() => {
    if (overrideFx && fxOverride !== null && fxOverride !== "") {
      return Number(fxOverride);
    }
    return fxQuery.data?.rate ?? 0;
  }, [overrideFx, fxOverride, fxQuery.data]);

  const metrics = useMemo(() => {
    if (currentPrice <= 0 || usdThb <= 0 || shares <= 0) return null;
    return computePositionMetrics({
      averageCost,
      shares,
      currentPrice,
      usdThb,
    });
  }, [averageCost, shares, currentPrice, usdThb]);

  const quoteStale =
    quoteQuery.data?.retrievedAt &&
    Date.now() - new Date(quoteQuery.data.retrievedAt).getTime() > STALE_MS;

  function refreshMarket() {
    setOverridePrice(false);
    setOverrideFx(false);
    void quoteQuery.refetch();
    void fxQuery.refetch();
  }

  return (
    <div className="mx-auto min-h-screen max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <header className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-widest text-primary">
          Personal investment analysis
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Stock Position Analyzer</h1>
        <p className="max-w-2xl text-muted-foreground">
          Live quotes via Finnhub. USD/THB reference rates via Frankfurter — not broker execution
          rates.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Position Input</CardTitle>
            <CardDescription>Average cost and shares are manual; market fields from API.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
              <Field label="Symbol" error={form.formState.errors.symbol?.message}>
                <Input {...form.register("symbol")} />
              </Field>
              <Field label="Average Cost (USD)" error={form.formState.errors.averageCost?.message}>
                <Input type="number" step="any" {...form.register("averageCost")} />
              </Field>
              <Field label="Shares" error={form.formState.errors.shares?.message}>
                <Input type="number" step="any" {...form.register("shares")} />
              </Field>

              <div className="space-y-3 rounded-md border border-dashed p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label>Current Price (USD)</Label>
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={overridePrice}
                      onChange={(e) => setOverridePrice(e.target.checked)}
                    />
                    Manual override
                  </label>
                </div>
                {overridePrice ? (
                  <Input
                    type="number"
                    step="any"
                    value={priceOverride ?? ""}
                    onChange={(e) => setPriceOverride(e.target.value)}
                  />
                ) : (
                  <div className="text-lg font-semibold">
                    {quoteQuery.isLoading ? "…" : formatUsd(currentPrice || 0, 4)}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2">
                  <Label>USD / THB</Label>
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={overrideFx}
                      onChange={(e) => setOverrideFx(e.target.checked)}
                    />
                    Manual override
                  </label>
                </div>
                {overrideFx ? (
                  <Input
                    type="number"
                    step="any"
                    value={fxOverride ?? ""}
                    onChange={(e) => setFxOverride(e.target.value)}
                  />
                ) : (
                  <div className="text-lg font-semibold">
                    {fxQuery.isLoading ? "…" : usdThb.toFixed(4)}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Button type="button" variant="secondary" size="sm" onClick={refreshMarket}>
                    {quoteQuery.isFetching || fxQuery.isFetching ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    Refresh
                  </Button>
                  {quoteQuery.data?.source ? (
                    <Badge variant="outline">{quoteQuery.data.source}</Badge>
                  ) : null}
                  {quoteStale ? <Badge variant="stale">Stale quote</Badge> : null}
                  {quoteQuery.data?.fromCache ? <Badge variant="outline">Cached</Badge> : null}
                </div>

                {quoteQuery.isError || fxQuery.isError ? (
                  <p className="flex items-start gap-2 text-xs text-loss">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    Market data unavailable. Use manual override or run API via `vercel dev`.
                  </p>
                ) : null}

                <p className="text-xs text-muted-foreground">
                  Quote: {quoteQuery.data?.dataTimestamp ?? "—"} · FX date:{" "}
                  {fxQuery.data?.dataTimestamp?.slice(0, 10) ?? "—"}
                </p>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          {metrics ? (
            <PositionOverview metrics={metrics} />
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Enter valid shares and wait for market data to see metrics.
              </CardContent>
            </Card>
          )}

          {metrics && currentPrice > 0 && usdThb > 0 ? (
            <>
              <TargetSimulator
                averageCost={averageCost}
                shares={shares}
                currentPrice={currentPrice}
                usdThb={usdThb}
              />
              <WhatIfSimulator
                averageCost={averageCost}
                shares={shares}
                currentPrice={currentPrice}
                usdThb={usdThb}
              />
            </>
          ) : null}

          <Tabs defaultValue="tools">
            <TabsList>
              <TabsTrigger value="tools">DCA & Risk</TabsTrigger>
              <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
            </TabsList>
            <TabsContent value="tools" className="space-y-4">
              <DcaPanel defaultOldCost={averageCost} defaultOldShares={shares} />
              <RiskPanel />
            </TabsContent>
            <TabsContent value="portfolio">
              <PortfolioPanel
                symbol={symbol}
                averageCost={averageCost}
                shares={shares}
                onLoad={(p) => {
                  form.setValue("symbol", p.symbol);
                  form.setValue("averageCost", p.averageCost);
                  form.setValue("shares", p.shares);
                }}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {error ? <p className="text-xs text-loss">{error}</p> : null}
    </div>
  );
}