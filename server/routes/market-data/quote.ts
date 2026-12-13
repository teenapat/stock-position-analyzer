import type { VercelRequest, VercelResponse } from "@vercel/node";
import { quoteQuerySchema } from "../../../src/schemas/market.js";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { fetchStockQuote } from "../../../api/lib/market-provider.js";
import { getDb, isMongoConfigured } from "../../../api/lib/mongodb.js";
import { persistMarketDataSnapshot } from "../../../api/lib/snapshot-persist.js";
import { parseQuery } from "../../../api/lib/validation.js";

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).json(apiError("METHOD_NOT_ALLOWED", "GET only"));
    return;
  }

  const parsed = parseQuery(quoteQuerySchema, req.query);
  if (!parsed.success) {
    res.status(400).json(apiError("VALIDATION", "Invalid symbol"));
    return;
  }

  try {
    const symbol = (parsed.data.symbol ?? "NVDA").toUpperCase();
    const quote = await fetchStockQuote(symbol);
    const data = {
      symbol: quote.symbol,
      price: quote.price,
      currency: "USD" as const,
      source: quote.source,
      dataTimestamp: quote.dataTimestamp,
      retrievedAt: quote.retrievedAt,
      fromCache: quote.fromCache,
    };

    if (isMongoConfigured()) {
      try {
        const database = await getDb();
        if (database) {
          await persistMarketDataSnapshot(database, {
            fromCache: quote.fromCache,
            symbol: data.symbol,
            price: data.price,
            source: data.source,
            dataTimestamp: data.dataTimestamp,
            retrievedAt: data.retrievedAt,
          });
        }
      } catch {
        // Quote is still valid if snapshot persistence fails
      }
    }

    res.status(200).json(apiSuccess(data));
  } catch (e) {
    const message = e instanceof Error ? e.message : "PROVIDER_ERROR";
    if (message === "RATE_LIMIT") {
      res.status(429).json(apiError("PROVIDER_RATE_LIMIT", "Market data rate limit"));
      return;
    }
    if (message === "FINNHUB_API_KEY is not configured") {
      res.status(503).json(apiError("CONFIG", "Market data is not configured"));
      return;
    }
    if (message === "INVALID_API_KEY") {
      res
        .status(502)
        .json(
          apiError(
            "INVALID_API_KEY",
            "Finnhub rejected the API key. Update FINNHUB_API_KEY in .env",
          ),
        );
      return;
    }
    if (message === "INVALID_QUOTE") {
      res.status(502).json(
        apiError(
          "INVALID_QUOTE",
          "No valid live price for this symbol (market closed or unknown ticker)",
        ),
      );
      return;
    }
    res.status(502).json(apiError("PROVIDER_ERROR", "Unable to fetch stock quote"));
  }
}

export default withApiHandler(handler);