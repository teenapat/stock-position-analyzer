import type { VercelRequest, VercelResponse } from "@vercel/node";
import { candlesQuerySchema } from "../../../src/schemas/market.js";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { fetchStockCandles } from "../../../api/lib/polygon-provider.js";
import { parseQuery } from "../../../api/lib/validation.js";

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).json(apiError("METHOD_NOT_ALLOWED", "GET only"));
    return;
  }

  const parsed = parseQuery(candlesQuerySchema, req.query);
  if (!parsed.success) {
    res.status(400).json(apiError("VALIDATION", "Invalid symbol or range"));
    return;
  }

  try {
    const symbol = (parsed.data.symbol ?? "NVDA").toUpperCase();
    const range = parsed.data.range ?? "1M";
    const result = await fetchStockCandles(symbol, range);
    res.status(200).json(
      apiSuccess({
        symbol: result.symbol,
        range: result.range,
        bars: result.bars,
        source: result.source,
        resolution: result.resolution,
        lastBarClose: result.lastBarClose,
        lastBarAt: result.lastBarAt,
        retrievedAt: result.retrievedAt,
        fromCache: result.fromCache,
      }),
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "PROVIDER_ERROR";
    if (message === "RATE_LIMIT") {
      res.status(429).json(apiError("PROVIDER_RATE_LIMIT", "Chart data rate limit"));
      return;
    }
    if (message === "POLYGON_API_KEY is not configured") {
      res.status(503).json(apiError("CONFIG", "Chart data is not configured"));
      return;
    }
    if (message === "INVALID_API_KEY") {
      res
        .status(502)
        .json(
          apiError(
            "INVALID_API_KEY",
            "Polygon rejected the API key. Update POLYGON_API_KEY in .env",
          ),
        );
      return;
    }
    if (message === "NO_CANDLES") {
      res.status(502).json(
        apiError(
          "NO_CANDLES",
          "No chart bars for this symbol (check ticker or Polygon plan includes stock aggregates)",
        ),
      );
      return;
    }
    res.status(502).json(apiError("PROVIDER_ERROR", "Unable to fetch chart data"));
  }
}

export default withApiHandler(handler);