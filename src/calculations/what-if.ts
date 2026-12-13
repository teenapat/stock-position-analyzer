import { d, toNumber } from "@/lib/decimal";
import { roiPercent } from "@/calculations/position";
import { totalCost } from "@/calculations/position";

export const PRESET_WHAT_IF_PERCENTS = [
  -50, -30, -20, -10, 0, 10, 20, 30, 50,
] as const;

export function futurePrice(currentPrice: number, priceChangePercent: number) {
  return toNumber(
    d(currentPrice).mul(d(1).plus(d(priceChangePercent).div(100))),
  );
}

export function futureMarketValue(future: number, shares: number) {
  return toNumber(d(future).mul(shares));
}

export function hypotheticalPlUsd(futureValue: number, cost: number) {
  return toNumber(d(futureValue).minus(cost));
}

export function hypotheticalPlThb(plUsd: number, usdThb: number) {
  return toNumber(d(plUsd).mul(usdThb));
}

export function computeWhatIf(input: {
  averageCost: number;
  shares: number;
  currentPrice: number;
  usdThb: number;
  priceChangePercent: number;
}) {
  const cost = totalCost(input.averageCost, input.shares);
  const future = futurePrice(input.currentPrice, input.priceChangePercent);
  const value = futureMarketValue(future, input.shares);
  const plUsd = hypotheticalPlUsd(value, cost);
  const plThb = hypotheticalPlThb(plUsd, input.usdThb);
  return {
    priceChangePercent: input.priceChangePercent,
    futurePrice: future,
    futureMarketValueUsd: value,
    hypotheticalPlUsd: plUsd,
    hypotheticalPlThb: plThb,
    roiPercent: roiPercent(future, input.averageCost),
  };
}