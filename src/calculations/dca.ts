import { d, toNumber } from "../lib/decimal.js";

export function newAverageCost(input: {
  oldAverageCost: number;
  oldShares: number;
  newPurchasePrice: number;
  newShares: number;
}) {
  const oldTotal = d(input.oldAverageCost).mul(input.oldShares);
  const newTotal = d(input.newPurchasePrice).mul(input.newShares);
  const totalShares = d(input.oldShares).plus(input.newShares);
  if (totalShares.isZero()) return 0;
  return toNumber(oldTotal.plus(newTotal).div(totalShares));
}