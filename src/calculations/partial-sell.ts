import { d, toNumber } from "../lib/decimal.js";

export function computePartialSell(input: {
  averageCost: number;
  originalShares: number;
  sellPrice: number;
  soldShares: number;
}) {
  if (input.soldShares > input.originalShares) {
    throw new Error("Sold shares cannot exceed original shares");
  }
  const sellValue = toNumber(d(input.sellPrice).mul(input.soldShares));
  const realizedPl = toNumber(
    d(input.sellPrice).minus(input.averageCost).mul(input.soldShares),
  );
  const remainingShares = toNumber(
    d(input.originalShares).minus(input.soldShares),
  );
  return { sellValueUsd: sellValue, realizedPlUsd: realizedPl, remainingShares };
}