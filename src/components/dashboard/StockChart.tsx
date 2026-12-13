import { useId, useMemo, useState } from "react";
import { SectionHeading } from "@/components/ui/section-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useStockCandles } from "@/hooks/use-stock-candles";
import {
  parsePolygonResolution,
  pricesDiverge,
  usEquityBarSessionLabel,
} from "@/lib/market-session";
import { cn, formatUsd, softSection } from "@/lib/utils";
import type { ChartRange } from "@/types/position";

const RANGES: ChartRange[] = ["1D", "1W", "1M", "3M"];

type StockChartProps = {
  symbol: string;
  averageCost: number;
  /** Finnhub (or manual) — used for P/L across the app */
  quotePrice: number;
  quoteSource?: string;
};

export function StockChart({ symbol, averageCost, quotePrice, quoteSource = "Finnhub" }: StockChartProps) {
  const fillId = `chart-fill-${useId().replace(/:/g, "")}`;
  const [range, setRange] = useState<ChartRange>("1M");
  const query = useStockCandles(symbol, range);

  const sessionLabel = useMemo(() => {
    const t = query.data?.lastBarAt;
    if (!t) return null;
    const timespan = parsePolygonResolution(query.data?.resolution);
    return usEquityBarSessionLabel(new Date(t).getTime(), timespan);
  }, [query.data?.lastBarAt, query.data?.resolution]);

  const lastBarClose = query.data?.lastBarClose;
  const showDivergence =
    lastBarClose != null && pricesDiverge(quotePrice, lastBarClose);

  const geometry = useMemo(() => {
    const bars = query.data?.bars ?? [];
    if (bars.length < 2) return null;
    const closes = bars.map((b) => b.c);
    let min = Math.min(...closes, averageCost, quotePrice);
    let max = Math.max(...closes, averageCost, quotePrice);
    const pad = (max - min) * 0.08 || max * 0.02 || 1;
    min -= pad;
    max += pad;
    const width = 640;
    const height = 200;
    const innerW = width - 8;
    const innerH = height - 8;

    const yFor = (price: number) => 4 + innerH - ((price - min) / (max - min)) * innerH;

    const points = bars.map((b, i) => {
      const x = 4 + (i / (bars.length - 1)) * innerW;
      return { x, y: yFor(b.c) };
    });

    const path = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");

    const costY =
      Number.isFinite(averageCost) && averageCost > 0 && max > min ? yFor(averageCost) : null;
    const quoteY =
      Number.isFinite(quotePrice) && quotePrice > 0 && max > min ? yFor(quotePrice) : null;

    const first = bars[0]!;
    const last = bars[bars.length - 1]!;
    const changePct = first.c > 0 ? ((last.c - first.c) / first.c) * 100 : 0;

    return { path, width, height, costY, quoteY, changePct, min, max };
  }, [query.data?.bars, averageCost, quotePrice]);

  return (
    <section className={softSection}>
      <SectionHeading
        title="Price chart"
        description={`History from Polygon only. Position math uses ${quoteSource} quote—not the chart endpoint.`}
        action={
          <div className="flex w-full flex-wrap gap-1.5 sm:w-auto" role="group" aria-label="Chart range">
            {RANGES.map((r) => (
              <Button
                key={r}
                type="button"
                size="sm"
                variant={range === r ? "default" : "secondary"}
                className="min-h-9 flex-1 sm:flex-none"
                onClick={() => setRange(r)}
                aria-pressed={range === r}
              >
                {r}
              </Button>
            ))}
          </div>
        }
      />

      <div className="mt-4">
        {query.isLoading ? (
          <p className="py-16 text-center text-sm text-muted-foreground">Loading chart…</p>
        ) : query.isError ? (
          <p className="border-t border-loss/30 bg-loss/5 py-6 text-center text-sm text-loss">
            {query.error instanceof Error ? query.error.message : "Chart unavailable"}
          </p>
        ) : geometry ? (
          <>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
              <div>
                <p className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
                  Quote for P/L ({quoteSource})
                </p>
                <p className="text-2xl font-bold tabular-nums">{formatUsd(quotePrice, 2)}</p>
              </div>
              {lastBarClose != null ? (
                <div className="sm:text-right">
                  <p className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
                    Last Polygon bar
                    {sessionLabel ? ` · ${sessionLabel}` : ""}
                  </p>
                  <p className="text-lg font-semibold tabular-nums text-muted-foreground">
                    {formatUsd(lastBarClose, 2)}
                  </p>
                </div>
              ) : null}
              <p
                className={cn(
                  "text-sm font-semibold tabular-nums sm:ml-auto",
                  geometry.changePct > 0 && "text-profit",
                  geometry.changePct < 0 && "text-loss",
                  geometry.changePct === 0 && "text-muted-foreground",
                )}
              >
                {geometry.changePct > 0 ? "+" : ""}
                {geometry.changePct.toFixed(2)}% over {range}
              </p>
            </div>

            {showDivergence ? (
              <p className="mt-3 text-sm leading-snug text-muted-foreground">
                Quote and chart differ — Finnhub snapshot vs Polygon bar (often premarket / extended hours or
                delayed aggregates). Trust the {quoteSource} row in Markets for unrealized P/L.
              </p>
            ) : null}

            <svg
              className="mt-3 w-full text-primary"
              viewBox={`0 0 ${geometry.width} ${geometry.height}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={`${symbol} Polygon history, ${range} range`}
            >
              <defs>
                <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary) / 0.35)" />
                  <stop offset="100%" stopColor="hsl(var(--primary) / 0)" />
                </linearGradient>
              </defs>
              <path
                d={`${geometry.path} L ${geometry.width - 4} ${geometry.height - 4} L 4 ${geometry.height - 4} Z`}
                fill={`url(#${fillId})`}
                stroke="none"
              />
              <path d={geometry.path} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              {geometry.quoteY != null ? (
                <line
                  x1="4"
                  x2={geometry.width - 4}
                  y1={geometry.quoteY}
                  y2={geometry.quoteY}
                  stroke="hsl(var(--primary) / 0.85)"
                  strokeWidth="1.5"
                  strokeDasharray="6 3"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
              {geometry.costY != null ? (
                <line
                  x1="4"
                  x2={geometry.width - 4}
                  y1={geometry.costY}
                  y2={geometry.costY}
                  stroke="hsl(var(--muted-foreground))"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
            </svg>
            <p className="mt-2 text-[12px] text-muted-foreground">
              Blue dashed = {quoteSource} quote · Gray dashed = average cost ({formatUsd(averageCost, 2)})
            </p>
          </>
        ) : (
          <p className="py-12 text-center text-sm text-muted-foreground">Not enough data for this range.</p>
        )}

        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
          {query.data?.source ? <Badge variant="outline">{query.data.source}</Badge> : null}
          {query.data?.fromCache ? <Badge variant="outline">Cached</Badge> : null}
          {query.data?.resolution ? (
            <Badge variant="outline">{query.data.resolution} bars</Badge>
          ) : null}
          {sessionLabel ? <Badge variant="outline">{sessionLabel}</Badge> : null}
          {query.data?.lastBarAt ? (
            <span className="text-[12px] text-muted-foreground">
              Last bar {query.data.lastBarAt.slice(0, 19).replace("T", " ")} UTC
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}