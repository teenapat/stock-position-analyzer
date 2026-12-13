import type { VercelRequest, VercelResponse } from "@vercel/node";
import { apiError } from "../../src/types/api.js";
import { applyRateLimit } from "./security.js";
import { MAX_JSON_BODY_BYTES } from "./validation.js";

export function withApiHandler(
  handler: (req: VercelRequest, res: VercelResponse) => Promise<void> | void,
) {
  return async (req: VercelRequest, res: VercelResponse) => {
    try {
      if (!applyRateLimit(req, res)) {
        res.status(429).json(apiError("RATE_LIMIT", "Too many requests"));
        return;
      }

      const contentLength = Number(req.headers["content-length"] ?? 0);
      if (contentLength > MAX_JSON_BODY_BYTES) {
        res.status(413).json(apiError("PAYLOAD_TOO_LARGE", "Request body too large"));
        return;
      }

      res.setHeader("X-Content-Type-Options", "nosniff");
      await handler(req, res);
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.error("[api]", err);
      }
      res.status(500).json(apiError("INTERNAL", "An unexpected error occurred"));
    }
  };
}