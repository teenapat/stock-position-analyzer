import type { VercelRequest, VercelResponse } from "@vercel/node";
import { dispatchApi } from "./lib/router.js";

/**
 * Single Serverless Function for all /api/* routes (Vercel Hobby ≤12 functions).
 * vercel.json rewrites /api/(.*) → /api/gateway
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const host = req.headers["x-forwarded-host"] ?? req.headers.host ?? "localhost";
  const proto =
    (typeof req.headers["x-forwarded-proto"] === "string"
      ? req.headers["x-forwarded-proto"].split(",")[0]
      : undefined) ?? "https";
  const rawUrl = req.url ?? "/";
  const url = new URL(rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`, `${proto}://${host}`);
  await dispatchApi(req, res, url.pathname, url.searchParams);
}