import type { VercelRequest, VercelResponse } from "@vercel/node";
import { computePositionSize } from "../../../src/calculations/position-size.js";
import { positionSizeSchema } from "../../../src/schemas/position.js";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { parseBody } from "../../../api/lib/validation.js";

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json(apiError("METHOD_NOT_ALLOWED", "POST only"));
    return;
  }
  const parsed = parseBody(positionSizeSchema, req.body);
  if (!parsed.success) {
    res.status(400).json(apiError("VALIDATION", "Invalid request"));
    return;
  }
  try {
    res.status(200).json(apiSuccess(computePositionSize(parsed.data)));
  } catch (e) {
    res.status(400).json(
      apiError(
        "CALCULATION",
        e instanceof Error ? e.message : "Calculation failed",
      ),
    );
  }
}

export default withApiHandler(handler);