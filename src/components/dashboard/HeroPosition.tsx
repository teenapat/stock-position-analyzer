import type { computePositionMetrics } from "@/calculations/position";
import { HeroAmbient } from "@/components/dashboard/HeroAmbient";
import { StockLogo } from "@/components/position/StockLogo";
import { cn, formatPercent, formatThb, formatUsd, pnlClass, softSection } from "@/lib/utils";

type HeroPositionProps = {
  symbol: string;
  currentPrice: number;
  averageCost: number;
  metrics: ReturnType<typeof computePositionMetrics>;
};

export function HeroPosition({ symbol, currentPrice, averageCost, metrics }: HeroPositionProps) {
  return (
    <section className={cn(softSection, "hero-summary p-0")}>
      <HeroAmbient
        symbol={symbol}
        unrealizedPlUsd={metrics.unrealizedPlUsd}
        roiPercent={metrics.roiPercent}
      />
      <div className="relative z-10 flex flex-col gap-4 p-4 sm:p-6 md:flex-row md:items-end md:justify-between">
        <div className="flex min-w-0 max-w-md items-start gap-3">
          <StockLogo symbol={symbol} size="lg" priority className="bg-card ring-1 ring-border/60" />
          <div className="hero-quote-block min-w-0 flex-1 space-y-1">
            <p className="hero-quote-symbol">{symbol}</p>
            <p className="hero-quote-price text-[28px] font-bold leading-none tracking-tight sm:text-[32px]">
              {formatUsd(currentPrice, 2)}
            </p>
            <p className="hero-quote-meta">
              Avg cost {formatUsd(averageCost, 2)} · THB is reference FX only
            </p>
          </div>
        </div>
        <div className="hero-kpi-strip grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 md:min-w-[min(100%,22rem)] lg:min-w-[26rem] sm:divide-x sm:divide-border/50">
          <Kpi label="Unrealized P/L" value={formatUsd(metrics.unrealizedPlUsd)} signed={metrics.unrealizedPlUsd} />
          <Kpi
            label="ROI"
            value={formatPercent(metrics.roiPercent)}
            signed={metrics.roiPercent}
            sub={formatThb(metrics.unrealizedPlThb)}
          />
          <Kpi
            className="col-span-2 sm:col-span-1"
            label="Recovery"
            value={formatPercent(metrics.requiredRecoveryPercent)}
            signed={metrics.requiredRecoveryPercent}
            sub={`Break-even ${formatUsd(metrics.breakEvenPrice)}`}
          />
        </div>
      </div>
    </section>
  );
}

function Kpi({
  label,
  value,
  sub,
  signed,
  className,
}: {
  label: string;
  value: string;
  sub?: string;
  signed: number;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 px-0 sm:px-4 sm:first:pl-0", className)}>
      <p className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 text-lg font-bold tabular-nums sm:text-xl",
          pnlClass(signed),
        )}
      >
        {value}
      </p>
      {sub ? <p className="mt-0.5 text-[12px] tabular-nums text-muted-foreground">{sub}</p> : null}
    </div>
  );
}