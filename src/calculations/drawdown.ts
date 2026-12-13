import { d, toNumber } from "../lib/decimal.js";

export function drawdownPercent(peakPrice: number, currentPrice: number) {
  if (peakPrice === 0) return 0;
  return toNumber(
    d(peakPrice).minus(currentPrice).div(peakPrice).mul(100),
  );
}