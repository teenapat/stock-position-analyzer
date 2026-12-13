import type { VercelRequest, VercelResponse } from "@vercel/node";
import { apiError } from "../../../src/types/api.js";
import { getBaseUrl, isAuthEnabled, redirect } from "../../../api/lib/auth.js";
import { applyRateLimit } from "../../../api/lib/security.js";

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).json(apiError("METHOD_NOT_ALLOWED", "GET only"));
    return;
  }
  if (!isAuthEnabled()) {
    res.status(503).json(apiError("CONFIG", "Google sign-in is not configured"));
    return;
  }

  const base = getBaseUrl(req);
  const redirectUri = `${base}/api/auth/callback`;
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("access_type", "online");
  url.searchParams.set("prompt", "select_account");

  redirect(res, url.toString());
}

export default async function route(req: VercelRequest, res: VercelResponse) {
  try {
    if (!applyRateLimit(req, res)) {
      res.status(429).json(apiError("RATE_LIMIT", "Too many requests"));
      return;
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    await handler(req, res);
  } catch {
    res.status(500).json(apiError("INTERNAL", "An unexpected error occurred"));
  }
}