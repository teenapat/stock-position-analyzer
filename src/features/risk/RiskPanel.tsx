import { useState } from "react";
import { computePositionSize } from "@/calculations/position-size";
import { computeRiskReward } from "@/calculations/risk-reward";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function RiskPanel() {
  const [capital, setCapital] = useState("10000");
  const [riskPct, setRiskPct] = useState("1");
  const [entry, setEntry] = useState("");
  const [stop, setStop] = useState("");
  const [target, setTarget] = useState("");
  const [sizeResult, setSizeResult] = useState<string | null>(null);
  const [rrResult, setRrResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function run() {
    setError(null);
    try {
      const size = computePositionSize({
        investmentCapital: Number(capital),
        riskPercent: Number(riskPct),
        entryPrice: Number(entry),
        stopLoss: Number(stop),
      });
      const rr = computeRiskReward({
        entryPrice: Number(entry),
        stopLoss: Number(stop),
        targetPrice: Number(target),
      });
      setSizeResult(
        `Risk budget $${size.riskBudgetUsd.toFixed(2)} · Position ${size.positionShares.toFixed(4)} shares`,
      );
      setRrResult(`R/R ${rr.riskRewardRatio.toFixed(2)} (risk $${rr.riskUsd} / reward $${rr.rewardUsd})`);
    } catch (e) {
      setSizeResult(null);
      setRrResult(null);
      setError(e instanceof Error ? e.message : "Calculation failed");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Position Size & Risk / Reward</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <Field label="Investment capital (USD)" value={capital} onChange={setCapital} />
        <Field label="Risk %" value={riskPct} onChange={setRiskPct} />
        <Field label="Entry price" value={entry} onChange={setEntry} />
        <Field label="Stop loss" value={stop} onChange={setStop} />
        <Field label="Target price" value={target} onChange={setTarget} />
        <div className="sm:col-span-2 space-y-2">
          <Button type="button" onClick={run}>
            Calculate
          </Button>
          {error ? <p className="text-sm text-loss">{error}</p> : null}
          {sizeResult ? <p className="text-sm">{sizeResult}</p> : null}
          {rrResult ? <p className="text-sm">{rrResult}</p> : null}
        </div>
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input type="number" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}