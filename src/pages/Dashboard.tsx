import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { computePositionMetrics } from "@/calculations/position";
import { TargetSimulator } from "@/components/calculator/TargetSimulator";
import { WhatIfSimulator } from "@/components/calculator/WhatIfSimulator";
import { HeroPosition } from "@/components/dashboard/HeroPosition";
import { StockChart } from "@/components/dashboard/StockChart";
import { PositionOverview } from "@/components/dashboard/PositionOverview";
import { ProfileMenu } from "@/components/auth/ProfileMenu";
import { MobileAppBar } from "@/components/layout/MobileAppBar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { YourPositionSection } from "@/components/position/YourPositionSection";
import { StatusChip, type MarketStatus } from "@/components/ui/status-chip";
import { SwitchRow } from "@/components/ui/switch-row";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DcaPanel } from "@/features/dca/DcaPanel";
import { PortfolioPanel } from "@/features/portfolio/PortfolioPanel";
import { RiskPanel } from "@/features/risk/RiskPanel";
import { useMarketData } from "@/hooks/use-market-data";
import { usePositions } from "@/hooks/use-positions";
import { usePrefetchLogos } from "@/hooks/use-symbol-logo";
import { cn, formatUsd, softSection } from "@/lib/utils";

const formSchema = z.object({
  symbol: z.string().trim().min(1).max(12),
  averageCost: z.coerce.number().positive(),
  shares: z.coerce.number().nonnegative(),
});

type FormValues = z.infer<typeof formSchema>;

const STALE_MS = 5 * 60 * 1000;

export function Dashboard() {
  const queryClient = useQueryClient();
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { symbol: "NVDA", averageCost: 100, shares: 10 },
  });

  const symbol = form.watch("symbol").toUpperCase();
  const averageCost = form.watch("averageCost");
  const shares = form.watch("shares");

  const { quoteQuery, fxQuery } = useMarketData(symbol);
  const positionsQuery = usePositions();
  const portfolioSymbols = useMemo(
    () => (positionsQuery.data ?? []).map((p) => p.symbol),
    [positionsQuery.data],
  );
  usePrefetchLogos(symbol, portfolioSymbols);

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

  const quoteStale = Boolean(
    quoteQuery.data?.retrievedAt &&
      Date.now() - new Date(quoteQuery.data.retrievedAt).getTime() > STALE_MS,
  );

  const marketOk = !quoteQuery.isError && !fxQuery.isError && currentPrice > 0 && usdThb > 0;

  const marketStatus: MarketStatus = useMemo(() => {
    if (quoteQuery.isLoading || fxQuery.isLoading) return "loading";
    if (quoteQuery.isError || fxQuery.isError) return "offline";
    if (quoteStale) return "stale";
    if (marketOk) return "live";
    return "offline";
  }, [quoteQuery.isLoading, quoteQuery.isError, fxQuery.isLoading, fxQuery.isError, quoteStale, marketOk]);

  const isRefreshing = quoteQuery.isFetching || fxQuery.isFetching;

  function refreshMarket() {
    setOverridePrice(false);
    setOverrideFx(false);
    void quoteQuery.refetch();
    void fxQuery.refetch();
    void queryClient.invalidateQueries({ queryKey: ["candles", symbol] });
  }

  return (
    <div className="app-canvas">
      <div className="mx-auto max-w-6xl px-3 pb-10 pt-4 sm:px-6 sm:py-8">
        <header className="mb-4 hidden sm:mb-6 sm:flex sm:items-start sm:justify-between sm:gap-6">
          <div className="max-w-prose min-w-0">
            <h1 className="text-xl font-semibold tracking-tight">Position dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Edit cost and shares. Markets refresh from Finnhub and Frankfurter (reference FX).
            </p>
          </div>
          <ProfileMenu className="shrink-0" />
        </header>

        <MobileAppBar
          symbol={symbol}
          marketLabel="Position dashboard"
          marketStatus={marketStatus}
          isRefreshing={isRefreshing}
          onRefresh={refreshMarket}
        />

        <div className="flex flex-col gap-10 sm:gap-12">
          {metrics ? (
            <HeroPosition
              symbol={symbol}
              currentPrice={currentPrice}
              averageCost={averageCost}
              metrics={metrics}
            />
          ) : null}

          {metrics && currentPrice > 0 ? (
            <StockChart
              symbol={symbol}
              averageCost={averageCost}
              quotePrice={currentPrice}
              quoteSource={quoteQuery.data?.source ?? "Finnhub"}
            />
          ) : null}

          <div className="grid gap-10 lg:grid-cols-2 lg:gap-x-12 lg:gap-y-0">
            <div className="flex flex-col gap-10">
              <YourPositionSection form={form} symbol={symbol} />

              <MarketsPanel
                marketStatus={marketStatus}
                quoteQuery={quoteQuery}
                fxQuery={fxQuery}
                currentPrice={currentPrice}
                usdThb={usdThb}
                overridePrice={overridePrice}
                overrideFx={overrideFx}
                priceOverride={priceOverride}
                fxOverride={fxOverride}
                onOverridePrice={setOverridePrice}
                onOverrideFx={setOverrideFx}
                onPriceOverride={setPriceOverride}
                onFxOverride={setFxOverride}
              />
            </div>

            <div className="flex flex-col gap-10">
              {metrics ? (
                <PositionOverview metrics={metrics} />
              ) : (
                <section className={cn(softSection, "border-y border-dashed border-border py-12 text-center")}>
                  <p className="text-[14px] font-medium">Markets not ready</p>
                  <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">
                    Set shares above zero and wait for quote and FX, or override prices manually.
                  </p>
                </section>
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

              <Tabs defaultValue="tools" className={cn(softSection, "space-y-3")}>
                <TabsList className="h-auto w-full justify-stretch rounded-md p-1 sm:w-auto">
                  <TabsTrigger value="tools" className="min-h-10 flex-1 rounded-md sm:flex-none">
                    DCA & Risk
                  </TabsTrigger>
                  <TabsTrigger value="portfolio" className="min-h-10 flex-1 rounded-md sm:flex-none">
                    Portfolio
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="tools" className="mt-4 space-y-8">
                  <DcaPanel defaultOldCost={averageCost} defaultOldShares={shares} />
                  <RiskPanel />
                </TabsContent>
                <TabsContent value="portfolio" className="mt-4">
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
      </div>
    </div>
  );
}

type MarketsPanelProps = {
  marketStatus: MarketStatus;
  quoteQuery: ReturnType<typeof useMarketData>["quoteQuery"];
  fxQuery: ReturnType<typeof useMarketData>["fxQuery"];
  currentPrice: number;
  usdThb: number;
  overridePrice: boolean;
  overrideFx: boolean;
  priceOverride: string | null;
  fxOverride: string | null;
  onOverridePrice: (v: boolean) => void;
  onOverrideFx: (v: boolean) => void;
  onPriceOverride: (v: string) => void;
  onFxOverride: (v: string) => void;
};

function MarketsPanel({
  marketStatus,
  quoteQuery,
  fxQuery,
  currentPrice,
  usdThb,
  overridePrice,
  overrideFx,
  priceOverride,
  fxOverride,
  onOverridePrice,
  onOverrideFx,
  onPriceOverride,
  onFxOverride,
}: MarketsPanelProps) {
  return (
    <section className={softSection}>
      <div className="flex flex-row items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Markets</h2>
        <StatusChip status={marketStatus} prominent />
      </div>
      <p className="mt-1 max-w-prose text-sm text-muted-foreground">
        Unrealized P/L uses this quote (Finnhub). Polygon chart is history only and may show premarket bars.
      </p>
      <div className="mt-5 space-y-5">
        <MarketRow
          label="Current price (USD)"
          value={quoteQuery.isLoading ? "…" : formatUsd(currentPrice || 0, 4)}
          override={overridePrice}
          onOverride={onOverridePrice}
          overrideValue={priceOverride ?? ""}
          onOverrideValue={onPriceOverride}
        />
        <MarketRow
          label="USD / THB"
          value={fxQuery.isLoading ? "…" : usdThb > 0 ? usdThb.toFixed(4) : "—"}
          override={overrideFx}
          onOverride={onOverrideFx}
          overrideValue={fxOverride ?? ""}
          onOverrideValue={onFxOverride}
        />

        <div className="flex flex-wrap gap-2">
          {quoteQuery.data?.source ? <Badge variant="outline">{quoteQuery.data.source}</Badge> : null}
          {quoteQuery.data?.fromCache ? <Badge variant="outline">Cached</Badge> : null}
        </div>

        {quoteQuery.isError || fxQuery.isError ? (
          <p className="flex items-start gap-2 text-sm text-loss">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            Start <code className="rounded-md bg-muted px-1.5 py-0.5 text-xs">npm run dev:api</code> or use manual
            override.
          </p>
        ) : null}

        <p className="text-[12px] leading-snug text-muted-foreground">
          Quote {quoteQuery.data?.dataTimestamp?.slice(0, 19) ?? "—"} · FX{" "}
          {fxQuery.data?.dataTimestamp?.slice(0, 10) ?? "—"}
        </p>
      </div>
    </section>
  );
}

function MarketRow({
  label,
  value,
  override,
  onOverride,
  overrideValue,
  onOverrideValue,
}: {
  label: string;
  value: string;
  override: boolean;
  onOverride: (v: boolean) => void;
  overrideValue: string;
  onOverrideValue: (v: string) => void;
}) {
  return (
    <div className="space-y-2 border-b border-border/70 pb-5 last:border-b-0 last:pb-0">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
        <SwitchRow label="Override" checked={override} onCheckedChange={onOverride} />
      </div>
      {override ? (
        <Input
          type="number"
          step="any"
          inputMode="decimal"
          value={overrideValue}
          onChange={(e) => onOverrideValue(e.target.value)}
        />
      ) : (
        <p className="text-xl font-bold tabular-nums tracking-tight sm:text-2xl">{value}</p>
      )}
    </div>
  );
}