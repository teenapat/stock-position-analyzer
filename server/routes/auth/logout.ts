import type { VercelRequest, VercelResponse } from "@vercel/node";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { clearSessionCookie, getBaseUrl, isAuthEnabled } from "../../../api/lib/auth.js";

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json(apiError("METHOD_NOT_ALLOWED", "POST only"));
    return;
  }

  if (!isAuthEnabled()) {
    res.status(200).json(apiSuccess({ ok: true }));
    return;
  }

  const secure = getBaseUrl(req).startsWith("https://");
  clearSessionCookie(res, secure);
  res.status(200).json(apiSuccess({ ok: true }));
}

export default withApiHandler(handler);