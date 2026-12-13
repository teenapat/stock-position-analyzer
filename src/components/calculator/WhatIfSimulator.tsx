import { useMemo, useState } from "react";
import { PRESET_WHAT_IF_PERCENTS, computeWhatIf } from "@/calculations/what-if";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn, formatPercent, formatThb, formatUsd, pnlClass, softSection } from "@/lib/utils";

type WhatIfSimulatorProps = {
  averageCost: number;
  shares: number;
  currentPrice: number;
  usdThb: number;
};

export function WhatIfSimulator(props: WhatIfSimulatorProps) {
  const [customPct, setCustomPct] = useState("15");

  const rows = useMemo(() => {
    const custom = Number(customPct);
    const percents: number[] = [...PRESET_WHAT_IF_PERCENTS];
    if (Number.isFinite(custom) && !percents.includes(custom)) {
      percents.push(custom);
    }
    return percents
      .slice()
      .sort((a, b) => a - b)
      .map((priceChangePercent) => computeWhatIf({ ...props, priceChangePercent }));
  }, [props, customPct]);

  return (
    <section className={softSection}>
      <SectionHeading
        title="What-if"
        description="Hypothetical moves from the current quote."
        action={
          <div className="flex w-full flex-col gap-1.5 sm:w-28">
            <Label htmlFor="custom-whatif" className="text-muted-foreground">
              Custom %
            </Label>
            <Input
              id="custom-whatif"
              type="number"
              inputMode="decimal"
              value={customPct}
              onChange={(e) => setCustomPct(e.target.value)}
            />
          </div>
        }
      />
      <div className="mt-4 space-y-3">
        <ul className="divide-y divide-border md:hidden">
          {rows.map((r) => (
            <li
              key={r.priceChangePercent}
              className={cn(
                "py-3 first:pt-0 last:pb-0",
                r.priceChangePercent === 0 && "bg-primary/5 -mx-4 px-4 sm:-mx-6 sm:px-6",
              )}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[14px] font-semibold tabular-nums">
                  {formatPercent(r.priceChangePercent)}
                </span>
                <span className={cn("text-[14px] font-bold tabular-nums", pnlClass(r.hypotheticalPlUsd))}>
                  {formatUsd(r.hypotheticalPlUsd)}
                </span>
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
                <div>
                  <dt>Price</dt>
                  <dd className="font-medium tabular-nums text-foreground">{formatUsd(r.futurePrice)}</dd>
                </div>
                <div>
                  <dt>Value</dt>
                  <dd className="font-medium tabular-nums text-foreground">
                    {formatUsd(r.futureMarketValueUsd)}
                  </dd>
                </div>
                <div>
                  <dt>THB</dt>
                  <dd className={cn("font-medium tabular-nums", pnlClass(r.hypotheticalPlThb))}>
                    {formatThb(r.hypotheticalPlThb)}
                  </dd>
                </div>
                <div>
                  <dt>ROI</dt>
                  <dd className={cn("font-medium tabular-nums", pnlClass(r.roiPercent))}>
                    {formatPercent(r.roiPercent)}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>

        <div className="hidden md:block">
          <div className="-mx-4 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-[12px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Change</th>
                  <th className="px-4 py-3 font-medium">Future price</th>
                  <th className="px-4 py-3 font-medium">Market value</th>
                  <th className="px-4 py-3 font-medium">P/L USD</th>
                  <th className="px-4 py-3 font-medium">P/L THB</th>
                  <th className="px-4 py-3 font-medium">ROI</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr
                    key={r.priceChangePercent}
                    className={cn(
                      "border-t border-border/80",
                      i % 2 === 1 && "bg-muted/15",
                      r.priceChangePercent === 0 && "bg-primary/5",
                    )}
                  >
                    <td className="px-4 py-3 font-medium tabular-nums">
                      {formatPercent(r.priceChangePercent)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{formatUsd(r.futurePrice)}</td>
                    <td className="px-4 py-3 tabular-nums">{formatUsd(r.futureMarketValueUsd)}</td>
                    <td className={cn("px-4 py-3 tabular-nums", pnlClass(r.hypotheticalPlUsd))}>
                      {formatUsd(r.hypotheticalPlUsd)}
                    </td>
                    <td className={cn("px-4 py-3 tabular-nums", pnlClass(r.hypotheticalPlThb))}>
                      {formatThb(r.hypotheticalPlThb)}
                    </td>
                    <td className={cn("px-4 py-3 tabular-nums font-medium", pnlClass(r.roiPercent))}>
                      {formatPercent(r.roiPercent)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}