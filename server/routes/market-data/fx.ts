import type { VercelRequest, VercelResponse } from "@vercel/node";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { fetchUsdThbRate } from "../../../api/lib/market-provider.js";
import { getDb, isMongoConfigured } from "../../../api/lib/mongodb.js";
import { persistExchangeRateSnapshot } from "../../../api/lib/snapshot-persist.js";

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
      try {
        const database = await getDb();
        if (database) {
          await persistExchangeRateSnapshot(database, {
            fromCache: fx.fromCache,
            rate: data.rate,
            source: data.source,
            dataTimestamp: data.dataTimestamp,
            retrievedAt: data.retrievedAt,
          });
        }
      } catch {
        // FX response is still valid if snapshot persistence fails
      }
    }

    res.status(200).json(apiSuccess(data));
  } catch {
    res.status(502).json(apiError("PROVIDER_ERROR", "Unable to fetch exchange rate"));
  }
}

export default withApiHandler(handler);