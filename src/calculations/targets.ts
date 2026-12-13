import { d, toNumber } from "../lib/decimal.js";

export function targetPrice(averageCost: number, profitTargetPercent: number) {
  return toNumber(
    d(averageCost).mul(d(1).plus(d(profitTargetPercent).div(100))),
  );
}

export function requiredUpsidePercent(target: number, currentPrice: number) {
  if (currentPrice === 0) return 0;
  return toNumber(d(target).div(currentPrice).minus(1).mul(100));
}

export function profitAtTargetUsd(
  target: number,
  averageCost: number,
  shares: number,
) {
  return toNumber(d(target).minus(averageCost).mul(shares));
}

export function profitAtTargetThb(profitUsd: number, usdThb: number) {
  return toNumber(d(profitUsd).mul(usdThb));
}

export function computeTargetScenario(input: {
  averageCost: number;
  shares: number;
  currentPrice: number;
  usdThb: number;
  profitTargetPercent: number;
}) {
  const target = targetPrice(input.averageCost, input.profitTargetPercent);
  const upside = requiredUpsidePercent(target, input.currentPrice);
  const profitUsd = profitAtTargetUsd(target, input.averageCost, input.shares);
  const profitThb = profitAtTargetThb(profitUsd, input.usdThb);
  return {
    profitTargetPercent: input.profitTargetPercent,
    targetPrice: target,
    requiredUpsidePercent: upside,
    profitUsd,
    profitThb,
  };
}

export const PRESET_TARGET_PERCENTS = [0, 5, 10, 15, 20, 30] as const;