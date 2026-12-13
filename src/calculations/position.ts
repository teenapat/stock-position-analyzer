import { d, toNumber } from "../lib/decimal.js";

export function totalCost(averageCost: number, shares: number) {
  return toNumber(d(averageCost).mul(shares));
}

export function marketValue(currentPrice: number, shares: number) {
  return toNumber(d(currentPrice).mul(shares));
}

export function unrealizedPlUsd(currentPrice: number, averageCost: number, shares: number) {
  const value = d(currentPrice).mul(shares);
  const cost = d(averageCost).mul(shares);
  return toNumber(value.minus(cost));
}

export function unrealizedPlPercent(unrealizedUsd: number, totalCostUsd: number) {
  if (totalCostUsd === 0) return 0;
  return toNumber(d(unrealizedUsd).div(totalCostUsd).mul(100));
}

export function roiPercent(currentPrice: number, averageCost: number) {
  if (averageCost === 0) return 0;
  return toNumber(
    d(currentPrice).minus(averageCost).div(averageCost).mul(100),
  );
}

export function breakEvenPrice(averageCost: number) {
  return averageCost;
}

export function requiredRecoveryPercent(averageCost: number, currentPrice: number) {
  if (currentPrice === 0) return 0;
  return toNumber(d(averageCost).div(currentPrice).minus(1).mul(100));
}

export function unrealizedPlThb(unrealizedUsd: number, usdThb: number) {
  return toNumber(d(unrealizedUsd).mul(usdThb));
}

export function computePositionMetrics(input: {
  averageCost: number;
  shares: number;
  currentPrice: number;
  usdThb: number;
}) {
  const cost = totalCost(input.averageCost, input.shares);
  const value = marketValue(input.currentPrice, input.shares);
  const plUsd = unrealizedPlUsd(input.currentPrice, input.averageCost, input.shares);
  const plThb = unrealizedPlThb(plUsd, input.usdThb);
  return {
    totalCostUsd: cost,
    marketValueUsd: value,
    unrealizedPlUsd: plUsd,
    unrealizedPlThb: plThb,
    unrealizedPlPercent: unrealizedPlPercent(plUsd, cost),
    roiPercent: roiPercent(input.currentPrice, input.averageCost),
    breakEvenPrice: breakEvenPrice(input.averageCost),
    requiredRecoveryPercent: requiredRecoveryPercent(
      input.averageCost,
      input.currentPrice,
    ),
  };
}