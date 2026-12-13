import { z } from "zod";
import { symbolSchema } from "@/schemas/market";

const positiveNumber = z.coerce.number().finite().positive();
const nonNegativeShares = z.coerce.number().finite().nonnegative();

export const positionInputSchema = z.object({
  symbol: symbolSchema,
  averageCost: positiveNumber,
  shares: nonNegativeShares,
  currentPrice: positiveNumber,
  usdThb: positiveNumber,
});

export const savePositionSchema = z.object({
  symbol: symbolSchema,
  averageCost: positiveNumber,
  shares: nonNegativeShares,
});

export const targetCalcSchema = positionInputSchema.extend({
  profitTargetPercent: z.coerce.number().finite(),
});

export const targetsBulkSchema = positionInputSchema.extend({
  profitTargetPercents: z.array(z.coerce.number().finite()).min(1).max(50),
});

export const whatIfSchema = positionInputSchema.extend({
  priceChangePercent: z.coerce.number().finite(),
});

export const dcaSchema = z.object({
  oldAverageCost: positiveNumber,
  oldShares: nonNegativeShares,
  newPurchasePrice: positiveNumber,
  newShares: positiveNumber,
});

export const positionSizeSchema = z.object({
  investmentCapital: positiveNumber,
  riskPercent: z.coerce.number().finite().positive().max(100),
  entryPrice: positiveNumber,
  stopLoss: positiveNumber,
});

export const riskRewardSchema = z.object({
  entryPrice: positiveNumber,
  stopLoss: positiveNumber,
  targetPrice: positiveNumber,
});

export const partialSellSchema = z.object({
  averageCost: positiveNumber,
  originalShares: positiveNumber,
  sellPrice: positiveNumber,
  soldShares: positiveNumber,
});