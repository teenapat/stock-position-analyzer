import type { VercelRequest, VercelResponse } from "@vercel/node";
import { apiError, apiSuccess } from "../../src/types/api.js";
import { withApiHandler } from "../lib/handler.js";
import { fetchUsdThbRate } from "../lib/market-provider.js";
import { getDb, isMongoConfigured } from "../lib/mongodb.js";

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).json(apiError("METHOD_NOT_ALLOWED", "GET only"));
    return;
  }

  try {
    const fx = await fetchUsdThbRate();
    const data = {
      baseCurrency: "USD" as const,
      quoteCurrency: "THB" as const,
      rate: fx.rate,
      source: fx.source,
      dataTimestamp: fx.dataTimestamp,
      retrievedAt: fx.retrievedAt,
      fromCache: fx.fromCache,
    };

    if (isMongoConfigured()) {
      const database = await getDb();
      await database?.collection("exchangeRateSnapshots").insertOne({
        baseCurrency: "USD",
        quoteCurrency: "THB",
        rate: data.rate,
        source: data.source,
        dataTimestamp: new Date(data.dataTimestamp),
        retrievedAt: new Date(data.retrievedAt),
      });
    }

    res.status(200).json(apiSuccess(data));
  } catch {
    res.status(502).json(apiError("PROVIDER_ERROR", "Unable to fetch exchange rate"));
  }
}

export default withApiHandler(handler);