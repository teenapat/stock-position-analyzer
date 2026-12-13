import { describe, expect, it, vi, afterEach } from "vitest";

vi.mock("../../api/lib/security", () => ({
  assertAllowedOutboundUrl: () => undefined,
}));

describe("market provider", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("parses finnhub quote", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ c: 123.45, t: 1_700_000_000 }),
      }),
    );
    process.env.FINNHUB_API_KEY = "test-key";
    const { fetchStockQuote } = await import("../../api/lib/market-provider");
    const quote = await fetchStockQuote("NVDA");
    expect(quote.price).toBe(123.45);
    expect(quote.symbol).toBe("NVDA");
  });

  it("parses frankfurter fx", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ base: "USD", date: "2025-01-02", rates: { THB: 34.1 } }),
      }),
    );
    const { fetchUsdThbRate } = await import("../../api/lib/market-provider");
    const fx = await fetchUsdThbRate();
    expect(fx.rate).toBe(34.1);
  });
});