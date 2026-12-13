import { useState } from "react";
import { newAverageCost } from "@/calculations/dca";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatUsd, softSection } from "@/lib/utils";

type DcaPanelProps = {
  defaultOldCost: number;
  defaultOldShares: number;
};

export function DcaPanel({ defaultOldCost, defaultOldShares }: DcaPanelProps) {
  const [oldAverageCost, setOldAverageCost] = useState(String(defaultOldCost));
  const [oldShares, setOldShares] = useState(String(defaultOldShares));
  const [newPrice, setNewPrice] = useState("");
  const [newShares, setNewShares] = useState("");
  const [result, setResult] = useState<number | null>(null);

  function calculate() {
    setResult(
      newAverageCost({
        oldAverageCost: Number(oldAverageCost),
        oldShares: Number(oldShares),
        newPurchasePrice: Number(newPrice),
        newShares: Number(newShares),
      }),
    );
  }

  return (
    <section className={softSection}>
      <h2 className="text-lg font-semibold tracking-tight">DCA — New Average Cost</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Old avg cost" value={oldAverageCost} onChange={setOldAverageCost} />
        <Field label="Old shares" value={oldShares} onChange={setOldShares} />
        <Field label="New purchase price" value={newPrice} onChange={setNewPrice} />
        <Field label="New shares" value={newShares} onChange={setNewShares} />
        <div className="flex items-center gap-4 sm:col-span-2">
          <Button type="button" onClick={calculate}>
            Calculate
          </Button>
          {result !== null ? (
            <p className="text-sm">
              New average cost:{" "}
              <span className="text-lg font-semibold text-primary">{formatUsd(result, 4)}</span>
            </p>
          ) : null}
        </div>
      </div>
    </section>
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