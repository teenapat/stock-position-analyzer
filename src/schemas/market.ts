import { z } from "zod";

export const symbolSchema = z
  .string()
  .trim()
  .min(1)
  .max(12)
  .regex(/^[A-Za-z0-9.-]+$/, "Invalid symbol");

export const quoteQuerySchema = z.object({
  symbol: symbolSchema.default("NVDA"),
});

export const chartRangeSchema = z.enum(["1D", "1W", "1M", "3M"]);

export const candlesQuerySchema = z.object({
  symbol: symbolSchema.default("NVDA"),
  range: chartRangeSchema.default("1M"),
});