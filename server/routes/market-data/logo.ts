import type { VercelRequest, VercelResponse } from "@vercel/node";
import { quoteQuerySchema } from "../../../src/schemas/market.js";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { fetchSymbolLogo } from "../../../api/lib/market-provider.js";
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

  const symbol = (parsed.data.symbol ?? "").toUpperCase();
  const logo = await fetchSymbolLogo(symbol);
  res.status(200).json(apiSuccess({ symbol, ...logo }));
}

export default withApiHandler(handler);