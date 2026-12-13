import Decimal from "decimal.js";

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export function d(value: string | number): Decimal {
  return new Decimal(value);
}

export function toNumber(value: Decimal): number {
  return value.toNumber();
}