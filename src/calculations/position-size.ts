import { d, toNumber } from "../lib/decimal.js";

export function riskBudget(investmentCapital: number, riskPercent: number) {
  return toNumber(d(investmentCapital).mul(d(riskPercent).div(100)));
}

export function positionShares(
  riskBudgetUsd: number,
  entryPrice: number,
  stopLoss: number,
) {
  if (entryPrice <= stopLoss) {
    throw new Error("Entry price must be greater than stop loss");
  }
  const riskPerShare = d(entryPrice).minus(stopLoss);
  return toNumber(d(riskBudgetUsd).div(riskPerShare));
}

export function computePositionSize(input: {
  investmentCapital: number;
  riskPercent: number;
  entryPrice: number;
  stopLoss: number;
}) {
  const budget = riskBudget(input.investmentCapital, input.riskPercent);
  const shares = positionShares(budget, input.entryPrice, input.stopLoss);
  return { riskBudgetUsd: budget, positionShares: shares };
}