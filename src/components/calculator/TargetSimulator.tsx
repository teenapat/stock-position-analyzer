import { Copy, Check } from "lucide-react";
import { useMemo, useState } from "react";
import {
  PRESET_TARGET_PERCENTS,
  computeTargetScenario,
} from "@/calculations/targets";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPercent, formatThb, formatUsd, pnlClass } from "@/lib/utils";

type TargetSimulatorProps = {
  averageCost: number;
  shares: number;
  currentPrice: number;
  usdThb: number;
};

export function TargetSimulator(props: TargetSimulatorProps) {
  const [customPct, setCustomPct] = useState("25");
  const [copied, setCopied] = useState<string | null>(null);

  const scenarios = useMemo(() => {
    const custom = Number(customPct);
    const percents: number[] = [...PRESET_TARGET_PERCENTS];
    if (Number.isFinite(custom) && !percents.includes(custom)) {
      percents.push(custom);
    }
    return percents
      .filter((p) => Number.isFinite(p))
      .sort((a, b) => a - b)
      .map((profitTargetPercent) =>
        computeTargetScenario({ ...props, profitTargetPercent }),
      );
  }, [props, customPct]);

  async function copyLine(s: (typeof scenarios)[number]) {
    const line = `Profit Target: ${s.profitTargetPercent}% | Target Price: $${s.targetPrice.toFixed(4)} | Required Upside: ${formatPercent(s.requiredUpsidePercent)} | Profit: ${formatUsd(s.profitUsd)} (${formatThb(s.profitThb)})`;
    await navigator.clipboard.writeText(line);
    setCopied(String(s.profitTargetPercent));
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Target Price Simulator</CardTitle>
        <CardDescription>
          Target price from your average cost; upside from current market price.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex max-w-xs flex-col gap-2">
          <Label htmlFor="custom-target">Custom profit target (%)</Label>
          <Input
            id="custom-target"
            type="number"
            value={customPct}
            onChange={(e) => setCustomPct(e.target.value)}
          />
        </div>
        <div className="space-y-3">
          {scenarios.map((s) => (
            <div
              key={s.profitTargetPercent}
              className="flex flex-col gap-2 rounded-md border border-border/80 bg-secondary/30 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1 text-sm">
                <div className="text-muted-foreground">
                  Profit Target:{" "}
                  <span className="font-medium text-foreground">{s.profitTargetPercent}%</span>
                </div>
                <div className="text-lg font-semibold">
                  Target Price:{" "}
                  <span className="text-primary">{formatUsd(s.targetPrice, 4)}</span>
                </div>
                <div>
                  Required Upside:{" "}
                  <span className={pnlClass(s.requiredUpsidePercent)}>
                    {formatPercent(s.requiredUpsidePercent)}
                  </span>
                </div>
                <div>
                  Profit:{" "}
                  <span className={pnlClass(s.profitUsd)}>
                    {formatUsd(s.profitUsd)} ({formatThb(s.profitThb)})
                  </span>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => copyLine(s)}>
                {copied === String(s.profitTargetPercent) ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                Copy
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}