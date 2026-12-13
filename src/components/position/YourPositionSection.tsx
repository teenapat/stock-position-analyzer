import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import type { UseFormReturn } from "react-hook-form";
import { PortfolioQuickList } from "@/components/position/PortfolioQuickList";
import { PositionSymbolPicker } from "@/components/position/PositionSymbolPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionHeading } from "@/components/ui/section-heading";
import { usePositions } from "@/hooks/use-positions";
import { ApiRequestError, createPosition } from "@/services/api-client";
import { PortfolioSignInHint } from "@/components/auth/PortfolioAuthGate";
import { softSection } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

type FormValues = {
  symbol: string;
  averageCost: number;
  shares: number;
};

type YourPositionSectionProps = {
  form: UseFormReturn<FormValues>;
  symbol: string;
};

export function YourPositionSection({ form, symbol }: YourPositionSectionProps) {
  const qc = useQueryClient();
  const auth = useAuth();
  const positionsQuery = usePositions();
  const needsSignIn = auth.enabled && !auth.user;
  const positionsLoadError =
    positionsQuery.isError && !needsSignIn
      ? positionsQuery.error instanceof ApiRequestError
        ? positionsQuery.error.message
        : "Could not load portfolio"
      : null;

  const saveMutation = useMutation({
    mutationFn: () =>
      createPosition({
        symbol,
        averageCost: form.getValues("averageCost"),
        shares: form.getValues("shares"),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["positions"] }),
  });

  const shares = form.watch("shares");
  const hydratedRef = useRef(false);

  function loadPosition(p: { symbol: string; averageCost: number; shares: number }) {
    form.setValue("symbol", p.symbol, { shouldValidate: true });
    form.setValue("averageCost", p.averageCost, { shouldValidate: true });
    form.setValue("shares", p.shares, { shouldValidate: true });
  }

  useEffect(() => {
    if (hydratedRef.current || positionsQuery.isLoading || !positionsQuery.data?.length) {
      return;
    }
    const positions = positionsQuery.data;
    const match = positions.find((p) => p.symbol === symbol.toUpperCase());
    const pick = match ?? positions[0];
    if (pick) {
      loadPosition(pick);
      hydratedRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate once when portfolio first loads
  }, [positionsQuery.isLoading, positionsQuery.data, symbol]);

  return (
    <section className={softSection}>
      <SectionHeading
        title="Your position"
        description="Pick from portfolio or search a symbol. Save updates the same ticker."
      />
      <form className="mt-4 space-y-4" onSubmit={(e) => e.preventDefault()}>
        <PositionSymbolPicker
          symbol={symbol}
          error={form.formState.errors.symbol?.message}
          onSymbolChange={(s) => form.setValue("symbol", s, { shouldValidate: true })}
          onLoadPosition={loadPosition}
        />
        <PortfolioQuickList activeSymbol={symbol} onSelect={loadPosition} />
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <Field label="Avg cost (USD)" error={form.formState.errors.averageCost?.message}>
            <Input type="number" step="any" inputMode="decimal" {...form.register("averageCost")} />
          </Field>
          <Field label="Shares" error={form.formState.errors.shares?.message}>
            <Input type="number" step="any" inputMode="decimal" {...form.register("shares")} />
          </Field>
        </div>
        <PortfolioSignInHint />
        {auth.portfolioReady ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              type="button"
              className="h-11"
              disabled={saveMutation.isPending || !!positionsLoadError || shares <= 0 || !symbol}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending ? "Saving…" : "Save to portfolio"}
            </Button>
            {saveMutation.isSuccess ? (
              <p className="text-sm text-profit">Saved {symbol.toUpperCase()}</p>
            ) : null}
            {saveMutation.isError ? (
              <p className="text-sm text-loss">{saveMutation.error.message}</p>
            ) : null}
            {positionsLoadError ? (
              <p className="text-sm text-muted-foreground">{positionsLoadError}</p>
            ) : null}
          </div>
        ) : null}
      </form>
    </section>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-[12px] text-muted-foreground">{label}</Label>
      {children}
      {error ? <p className="text-[12px] text-loss">{error}</p> : null}
    </div>
  );
}