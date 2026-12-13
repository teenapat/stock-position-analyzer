import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { searchSymbols } from "../../../api/lib/market-provider.js";
import { parseQuery } from "../../../api/lib/validation.js";

const querySchema = z.object({
  q: z.string().trim().min(1).max(40),
});

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).json(apiError("METHOD_NOT_ALLOWED", "GET only"));
    return;
  }

  const parsed = parseQuery(querySchema, req.query);
  if (!parsed.success) {
    res.status(400).json(apiError("VALIDATION", "Query q is required"));
    return;
  }

  try {
    const results = await searchSymbols(parsed.data.q);
    res.status(200).json(apiSuccess(results));
  } catch {
    res.status(502).json(apiError("PROVIDER_ERROR", "Symbol search failed"));
  }
}

export default withApiHandler(handler);