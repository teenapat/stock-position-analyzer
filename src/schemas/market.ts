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