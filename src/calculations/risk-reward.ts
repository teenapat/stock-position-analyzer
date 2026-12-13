import { d, toNumber } from "../lib/decimal.js";

export function computeRiskReward(input: {
  entryPrice: number;
  stopLoss: number;
  targetPrice: number;
}) {
  if (input.entryPrice <= input.stopLoss) {
    throw new Error("Entry price must be greater than stop loss");
  }
  const risk = toNumber(d(input.entryPrice).minus(input.stopLoss));
  const reward = toNumber(d(input.targetPrice).minus(input.entryPrice));
  if (risk === 0) {
    throw new Error("Risk cannot be zero");
  }
  return {
    riskUsd: risk,
    rewardUsd: reward,
    riskRewardRatio: toNumber(d(reward).div(risk)),
  };
}