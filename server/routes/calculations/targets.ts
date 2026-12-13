import type { VercelRequest, VercelResponse } from "@vercel/node";
import { computeTargetScenario } from "../../../src/calculations/targets.js";
import {
  positionInputSchema,
  targetCalcSchema,
  targetsBulkSchema,
} from "../../../src/schemas/position.js";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { parseBody } from "../../../api/lib/validation.js";

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json(apiError("METHOD_NOT_ALLOWED", "POST only"));
    return;
  }

  const body = req.body as Record<string, unknown>;
  if (Array.isArray(body?.profitTargetPercents)) {
    const parsed = parseBody(targetsBulkSchema, body);
    if (!parsed.success) {
      res.status(400).json(apiError("VALIDATION", "Invalid request"));
      return;
    }
    const scenarios = parsed.data.profitTargetPercents.map((pct: number) =>
      computeTargetScenario({ ...parsed.data, profitTargetPercent: pct }),
    );
    res.status(200).json(apiSuccess({ scenarios }));
    return;
  }

  const parsed = parseBody(targetCalcSchema, body);
  if (!parsed.success) {
    res.status(400).json(apiError("VALIDATION", "Invalid request"));
    return;
  }
  if (!positionInputSchema.safeParse(parsed.data).success) {
    res.status(400).json(apiError("VALIDATION", "Invalid position inputs"));
    return;
  }

  res.status(200).json(apiSuccess(computeTargetScenario(parsed.data)));
}

export default withApiHandler(handler);