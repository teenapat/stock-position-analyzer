import type { VercelRequest, VercelResponse } from "@vercel/node";
import { newAverageCost } from "../../../src/calculations/dca.js";
import { dcaSchema } from "../../../src/schemas/position.js";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { parseBody } from "../../../api/lib/validation.js";

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json(apiError("METHOD_NOT_ALLOWED", "POST only"));
    return;
  }
  const parsed = parseBody(dcaSchema, req.body);
  if (!parsed.success) {
    res.status(400).json(apiError("VALIDATION", "Invalid request"));
    return;
  }
  res.status(200).json(
    apiSuccess({ newAverageCost: newAverageCost(parsed.data) }),
  );
}

export default withApiHandler(handler);