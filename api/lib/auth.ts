import type { VercelRequest, VercelResponse } from "@vercel/node";
import { SignJWT, jwtVerify } from "jose";
import { apiError } from "../../src/types/api.js";

export type SessionUser = {
  sub: string;
  email: string;
  name?: string;
};

const COOKIE_NAME = "spa_session";
const SESSION_DAYS = 7;

export function isAuthEnabled(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.AUTH_SECRET &&
      process.env.AUTH_SECRET.length >= 16,
  );
}

function secretKey() {
  return new TextEncoder().encode(process.env.AUTH_SECRET);
}

const DEV_PUBLIC_ORIGIN = "http://localhost:5173";

export function getBaseUrl(req: VercelRequest): string {
  const configured = process.env.AUTH_BASE_URL?.replace(/\/$/, "");
  if (configured) return configured;
  const proto = (req.headers["x-forwarded-proto"] as string | undefined)?.split(",")[0] ?? "http";
  const host =
    (req.headers["x-forwarded-host"] as string | undefined)?.split(",")[0] ??
    req.headers.host ??
    "localhost:5173";
  const origin = `${proto}://${host}`;
  // Vite proxy hits the API on :3000; OAuth redirect must match the browser origin (:5173).
  if (/^https?:\/\/(127\.0\.0\.1|localhost):3000$/i.test(origin)) {
    return DEV_PUBLIC_ORIGIN;
  }
  return origin;
}

export function parseCookies(header: string | undefined): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (!rawKey) continue;
    out[rawKey] = decodeURIComponent(rest.join("="));
  }
  return out;
}

export async function signSession(user: SessionUser): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_DAYS * 24 * 60 * 60;
  return new SignJWT({ email: user.email, name: user.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.sub)
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(secretKey());
}

export async function verifySession(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    const sub = payload.sub;
    const email = payload.email;
    if (typeof sub !== "string" || typeof email !== "string") return null;
    return {
      sub,
      email,
      name: typeof payload.name === "string" ? payload.name : undefined,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(req: VercelRequest): Promise<SessionUser | null> {
  if (!isAuthEnabled()) return null;
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  if (!token) return null;
  return verifySession(token);
}

export function setSessionCookie(res: VercelResponse, token: string, secure: boolean) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_DAYS * 24 * 60 * 60}`,
  ];
  if (secure) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

export function clearSessionCookie(res: VercelResponse, secure: boolean) {
  const parts = [`${COOKIE_NAME}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (secure) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

export function redirect(res: VercelResponse, location: string) {
  res.status(302).setHeader("Location", location);
  res.end();
}

export function emailAllowed(email: string): boolean {
  const raw = process.env.AUTH_ALLOWED_EMAILS?.trim();
  if (!raw) return true;
  const allowed = raw.split(",").map((e) => e.trim().toLowerCase());
  return allowed.includes(email.toLowerCase());
}

export async function requireSession(
  req: VercelRequest,
  res: VercelResponse,
): Promise<SessionUser | null> {
  if (!isAuthEnabled()) {
    return null;
  }
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json(apiError("UNAUTHORIZED", "Sign in with Google to manage your portfolio"));
    return null;
  }
  return user;
}

/** When auth is off, portfolio is shared (legacy). When on, user is required. */
export async function requirePortfolioUser(
  req: VercelRequest,
  res: VercelResponse,
): Promise<SessionUser | "legacy" | null> {
  if (!isAuthEnabled()) return "legacy";
  return requireSession(req, res);
}

export const authCookieName = COOKIE_NAME;