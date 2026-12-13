import type { VercelRequest, VercelResponse } from "@vercel/node";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { getSessionUser, isAuthEnabled } from "../../../api/lib/auth.js";

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).json(apiError("METHOD_NOT_ALLOWED", "GET only"));
    return;
  }

  if (!isAuthEnabled()) {
    res.status(200).json(apiSuccess({ enabled: false, user: null }));
    return;
  }

  const user = await getSessionUser(req);
  res.status(200).json(
    apiSuccess({
      enabled: true,
      user: user ? { email: user.email, name: user.name ?? null } : null,
    }),
  );
}

export default withApiHandler(handler);