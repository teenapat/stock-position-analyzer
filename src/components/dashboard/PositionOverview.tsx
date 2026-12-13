import { DollarSign, LineChart, PieChart, Scale, Wallet } from "lucide-react";
import { MetricCard } from "@/components/dashboard/MetricCard";
import type { computePositionMetrics } from "@/calculations/position";
import { formatPercent, formatThb, formatUsd } from "@/lib/utils";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn, softSection } from "@/lib/utils";

type PositionOverviewProps = {
  metrics: ReturnType<typeof computePositionMetrics>;
};

export function PositionOverview({ metrics }: PositionOverviewProps) {
  return (
    <section className={cn(softSection, "space-y-3 sm:space-y-4")}>
      <SectionHeading
        title="Overview"
        description="Cost, value, and recovery in USD and THB."
      />
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
        <MetricCard title="Total cost" value={formatUsd(metrics.totalCostUsd)} icon={Wallet} />
        <MetricCard title="Market value" value={formatUsd(metrics.marketValueUsd)} icon={LineChart} />
        <MetricCard
          title="P/L (USD)"
          value={formatUsd(metrics.unrealizedPlUsd)}
          signed={metrics.unrealizedPlUsd}
          icon={DollarSign}
          className="col-span-2 sm:col-span-1"
        />
        <MetricCard
          title="P/L (THB)"
          value={formatThb(metrics.unrealizedPlThb)}
          signed={metrics.unrealizedPlThb}
          icon={PieChart}
        />
        <MetricCard
          title="ROI"
          value={formatPercent(metrics.roiPercent)}
          signed={metrics.roiPercent}
          icon={LineChart}
        />
        <MetricCard
          title="Recovery"
          value={formatPercent(metrics.requiredRecoveryPercent)}
          signed={metrics.requiredRecoveryPercent}
          hint={`Break-even ${formatUsd(metrics.breakEvenPrice)}`}
          icon={Scale}
          className="col-span-2 lg:col-span-1"
        />
      </div>
    </section>
  );
}