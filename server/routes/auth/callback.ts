import type { VercelRequest, VercelResponse } from "@vercel/node";
import { apiError } from "../../../src/types/api.js";
import {
  emailAllowed,
  getBaseUrl,
  isAuthEnabled,
  redirect,
  setSessionCookie,
  signSession,
} from "../../../api/lib/auth.js";
import { applyRateLimit } from "../../../api/lib/security.js";

type GoogleTokenResponse = {
  access_token?: string;
  id_token?: string;
  error?: string;
};

type GoogleUserInfo = {
  sub: string;
  email: string;
  name?: string;
  email_verified?: boolean;
};

export default async function route(req: VercelRequest, res: VercelResponse) {
  try {
    if (!applyRateLimit(req, res)) {
      res.status(429).json(apiError("RATE_LIMIT", "Too many requests"));
      return;
    }
    if (req.method !== "GET") {
      res.status(405).json(apiError("METHOD_NOT_ALLOWED", "GET only"));
      return;
    }
    if (!isAuthEnabled()) {
      res.status(503).json(apiError("CONFIG", "Google sign-in is not configured"));
      return;
    }

    const code = typeof req.query.code === "string" ? req.query.code : undefined;
    if (!code) {
      redirect(res, "/?auth_error=missing_code");
      return;
    }

    const base = getBaseUrl(req);
    const redirectUri = `${base}/api/auth/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenJson = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenRes.ok || !tokenJson.access_token) {
      redirect(res, "/?auth_error=token");
      return;
    }

    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!profileRes.ok) {
      redirect(res, "/?auth_error=profile");
      return;
    }

    const profile = (await profileRes.json()) as GoogleUserInfo;
    if (!profile.email_verified || !profile.sub || !profile.email) {
      redirect(res, "/?auth_error=email");
      return;
    }

    if (!emailAllowed(profile.email)) {
      redirect(res, "/?auth_error=not_allowed");
      return;
    }

    const token = await signSession({
      sub: profile.sub,
      email: profile.email,
      name: profile.name,
    });

    const secure = base.startsWith("https://");
    setSessionCookie(res, token, secure);
    redirect(res, "/?signed_in=1");
  } catch {
    res.status(500).json(apiError("INTERNAL", "An unexpected error occurred"));
  }
}