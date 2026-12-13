import { MetricCard } from "@/components/dashboard/MetricCard";
import { computePositionMetrics } from "@/calculations/position";
import { formatPercent, formatThb, formatUsd } from "@/lib/utils";

type PositionOverviewProps = {
  metrics: ReturnType<typeof computePositionMetrics>;
};

export function PositionOverview({ metrics }: PositionOverviewProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <MetricCard title="Total Cost" value={formatUsd(metrics.totalCostUsd)} />
      <MetricCard title="Market Value" value={formatUsd(metrics.marketValueUsd)} />
      <MetricCard
        title="Unrealized P/L (USD)"
        value={formatUsd(metrics.unrealizedPlUsd)}
        signed={metrics.unrealizedPlUsd}
      />
      <MetricCard
        title="Unrealized P/L (THB)"
        value={formatThb(metrics.unrealizedPlThb)}
        signed={metrics.unrealizedPlThb}
      />
      <MetricCard
        title="ROI"
        value={formatPercent(metrics.roiPercent)}
        signed={metrics.roiPercent}
      />
      <MetricCard
        title="Required Recovery"
        value={formatPercent(metrics.requiredRecoveryPercent)}
        signed={metrics.requiredRecoveryPercent}
        hint={`Break-even @ ${formatUsd(metrics.breakEvenPrice)}`}
      />
    </div>
  );
}