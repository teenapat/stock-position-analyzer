import { Copy, Check, Target } from "lucide-react";
import { useMemo, useState } from "react";
import {
  PRESET_TARGET_PERCENTS,
  computeTargetScenario,
} from "@/calculations/targets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn, formatPercent, formatThb, formatUsd, pnlClass, softSection } from "@/lib/utils";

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
    <section className={softSection}>
      <SectionHeading
        title="Profit targets"
        description="Target from cost · upside from current quote."
        action={
          <div className="flex w-full max-w-[10rem] flex-col gap-1.5 sm:w-auto">
            <Label htmlFor="custom-target" className="text-muted-foreground">
              Custom %
            </Label>
            <Input
              id="custom-target"
              type="number"
              value={customPct}
              onChange={(e) => setCustomPct(e.target.value)}
            />
          </div>
        }
      />
      <div className="mt-4 border-t border-border sm:grid sm:grid-cols-2 sm:divide-x sm:divide-border">
          {scenarios.map((s) => {
            const highlight = s.profitTargetPercent === 10;
            return (
              <div
                key={s.profitTargetPercent}
                className={cn(
                  "group flex flex-col gap-3 border-b border-border py-4 sm:border-b-0 sm:px-4 sm:py-4 sm:first:pl-0",
                  highlight && "bg-primary/5",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <Target className="h-3.5 w-3.5" />
                    {s.profitTargetPercent}% target
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 opacity-70 group-hover:opacity-100"
                    onClick={() => copyLine(s)}
                  >
                    {copied === String(s.profitTargetPercent) ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Target price</p>
                  <p className="text-2xl font-bold tabular-nums text-primary">
                    {formatUsd(s.targetPrice, 4)}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-[12px] uppercase text-muted-foreground">Upside</p>
                    <p className={cn("font-semibold tabular-nums", pnlClass(s.requiredUpsidePercent))}>
                      {formatPercent(s.requiredUpsidePercent)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] uppercase text-muted-foreground">Profit</p>
                    <p className={cn("font-semibold tabular-nums", pnlClass(s.profitUsd))}>
                      {formatUsd(s.profitUsd)}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">{formatThb(s.profitThb)}</p>
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </section>
  );
}