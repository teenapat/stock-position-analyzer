import { describe, expect, it } from "vitest";
import { newAverageCost } from "@/calculations/dca";
import { computePartialSell } from "@/calculations/partial-sell";
import {
  computePositionMetrics,
  requiredRecoveryPercent,
  totalCost,
} from "@/calculations/position";
import { computePositionSize } from "@/calculations/position-size";
import { computeRiskReward } from "@/calculations/risk-reward";
import {
  computeTargetScenario,
  requiredUpsidePercent,
  targetPrice,
} from "@/calculations/targets";
import { computeWhatIf, futurePrice } from "@/calculations/what-if";

describe("position metrics", () => {
  it("computes total cost", () => {
    expect(totalCost(10, 5)).toBe(50);
  });

  it("computes unrealized P/L and ROI", () => {
    const m = computePositionMetrics({
      averageCost: 100,
      shares: 10,
      currentPrice: 80,
      usdThb: 35,
    });
    expect(m.totalCostUsd).toBe(1000);
    expect(m.marketValueUsd).toBe(800);
    expect(m.unrealizedPlUsd).toBe(-200);
    expect(m.unrealizedPlThb).toBe(-7000);
    expect(m.roiPercent).toBe(-20);
    expect(requiredRecoveryPercent(100, 80)).toBeCloseTo(25, 5);
  });

  it("handles zero total cost for percent", () => {
    const m = computePositionMetrics({
      averageCost: 10,
      shares: 0,
      currentPrice: 10,
      usdThb: 33,
    });
    expect(m.unrealizedPlPercent).toBe(0);
  });
});

describe("targets", () => {
  it("matches spec example shape", () => {
    const s = computeTargetScenario({
      averageCost: 126.2,
      shares: 1.67,
      currentPrice: 126.3,
      usdThb: 32.5,
      profitTargetPercent: 10,
    });
    expect(targetPrice(126.2, 10)).toBeCloseTo(138.82, 2);
    expect(s.requiredUpsidePercent).toBeCloseTo(
      requiredUpsidePercent(s.targetPrice, 126.3),
      5,
    );
  });
});

describe("what-if", () => {
  it("computes future price", () => {
    expect(futurePrice(100, 10)).toBe(110);
    const w = computeWhatIf({
      averageCost: 50,
      shares: 2,
      currentPrice: 100,
      usdThb: 30,
      priceChangePercent: -10,
    });
    expect(w.futurePrice).toBe(90);
    expect(w.futureMarketValueUsd).toBe(180);
    expect(w.hypotheticalPlUsd).toBe(80);
  });
});

describe("dca", () => {
  it("averages correctly", () => {
    expect(
      newAverageCost({
        oldAverageCost: 100,
        oldShares: 10,
        newPurchasePrice: 80,
        newShares: 10,
      }),
    ).toBe(90);
  });
});

describe("position size and risk", () => {
  it("computes shares from risk budget", () => {
    const r = computePositionSize({
      investmentCapital: 10000,
      riskPercent: 1,
      entryPrice: 50,
      stopLoss: 45,
    });
    expect(r.riskBudgetUsd).toBe(100);
    expect(r.positionShares).toBe(20);
  });

  it("rejects invalid stop", () => {
    expect(() =>
      computePositionSize({
        investmentCapital: 1000,
        riskPercent: 1,
        entryPrice: 40,
        stopLoss: 45,
      }),
    ).toThrow();
  });

  it("computes risk reward", () => {
    const rr = computeRiskReward({
      entryPrice: 50,
      stopLoss: 45,
      targetPrice: 60,
    });
    expect(rr.riskRewardRatio).toBe(2);
  });
});

describe("partial sell", () => {
  it("computes realized P/L", () => {
    const r = computePartialSell({
      averageCost: 10,
      originalShares: 100,
      sellPrice: 15,
      soldShares: 25,
    });
    expect(r.sellValueUsd).toBe(375);
    expect(r.realizedPlUsd).toBe(125);
    expect(r.remainingShares).toBe(75);
  });

  it("rejects oversell", () => {
    expect(() =>
      computePartialSell({
        averageCost: 10,
        originalShares: 5,
        sellPrice: 12,
        soldShares: 10,
      }),
    ).toThrow();
  });
});