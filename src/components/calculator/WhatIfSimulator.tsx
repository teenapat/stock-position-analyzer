import { useMemo, useState } from "react";
import { PRESET_WHAT_IF_PERCENTS, computeWhatIf } from "@/calculations/what-if";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPercent, formatThb, formatUsd, pnlClass } from "@/lib/utils";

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
    <Card>
      <CardHeader>
        <CardTitle>What-if Simulator</CardTitle>
        <CardDescription>Hypothetical price change from current quote.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex max-w-xs flex-col gap-2">
          <Label htmlFor="custom-whatif">Custom price change (%)</Label>
          <Input
            id="custom-whatif"
            type="number"
            value={customPct}
            onChange={(e) => setCustomPct(e.target.value)}
          />
        </div>
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="p-3 font-medium">Change</th>
                <th className="p-3 font-medium">Future Price</th>
                <th className="p-3 font-medium">Market Value</th>
                <th className="p-3 font-medium">P/L USD</th>
                <th className="p-3 font-medium">P/L THB</th>
                <th className="p-3 font-medium">ROI</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.priceChangePercent} className="border-t border-border/60">
                  <td className="p-3">{formatPercent(r.priceChangePercent)}</td>
                  <td className="p-3">{formatUsd(r.futurePrice)}</td>
                  <td className="p-3">{formatUsd(r.futureMarketValueUsd)}</td>
                  <td className={cnCell(r.hypotheticalPlUsd)}>{formatUsd(r.hypotheticalPlUsd)}</td>
                  <td className={cnCell(r.hypotheticalPlThb)}>{formatThb(r.hypotheticalPlThb)}</td>
                  <td className={cnCell(r.roiPercent)}>{formatPercent(r.roiPercent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function cnCell(value: number) {
  return `p-3 ${pnlClass(value)}`;
}