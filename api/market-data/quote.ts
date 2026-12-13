import type { VercelRequest, VercelResponse } from "@vercel/node";
import { quoteQuerySchema } from "../../src/schemas/market.js";
import { apiError, apiSuccess } from "../../src/types/api.js";
import { withApiHandler } from "../lib/handler.js";
import { fetchStockQuote } from "../lib/market-provider.js";
import { getDb, isMongoConfigured } from "../lib/mongodb.js";
import { parseQuery } from "../lib/validation.js";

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
      const database = await getDb();
      await database?.collection("marketDataSnapshots").insertOne({
        symbol: data.symbol,
        price: data.price,
        currency: "USD",
        source: data.source,
        dataTimestamp: new Date(data.dataTimestamp),
        retrievedAt: new Date(data.retrievedAt),
      });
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
    res.status(502).json(apiError("PROVIDER_ERROR", "Unable to fetch stock quote"));
  }
}

export default withApiHandler(handler);