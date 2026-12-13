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
    const finnhubBody = JSON.stringify({ c: 123.45, t: 1_700_000_000 });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => finnhubBody,
      }),
    );
    process.env.FINNHUB_API_KEY = "test-key";
    const { fetchStockQuote } = await import("../../api/lib/market-provider");
    const quote = await fetchStockQuote("NVDA");
    expect(quote.price).toBe(123.45);
    expect(quote.symbol).toBe("NVDA");
  });

  it("parses polygon candles", async () => {
    const body = JSON.stringify({
      status: "OK",
      results: [
        { t: 1_700_000_000_000, o: 100, h: 101, l: 99, c: 100.5, v: 1_000 },
        { t: 1_700_086_400_000, o: 100.5, h: 102, l: 100, c: 101.2, v: 1_200 },
      ],
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => body,
      }),
    );
    process.env.POLYGON_API_KEY = "test-polygon";
    const { fetchStockCandles } = await import("../../api/lib/polygon-provider");
    const data = await fetchStockCandles("NVDA", "1M");
    expect(data.bars).toHaveLength(2);
    expect(data.bars[1]?.c).toBe(101.2);
    expect(data.source).toBe("Polygon");
    expect(data.resolution).toBeTruthy();
    expect(data.lastBarClose).toBe(101.2);
    expect(data.lastBarAt).toBeTruthy();
  });

  it("parses frankfurter fx", async () => {
    const fxBody = JSON.stringify([
      { base: "USD", date: "2025-01-02", quote: "THB", rate: 34.1 },
    ]);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => fxBody,
      }),
    );
    const { fetchUsdThbRate } = await import("../../api/lib/market-provider");
    const fx = await fetchUsdThbRate();
    expect(fx.rate).toBe(34.1);
  });
});