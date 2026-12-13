import type { VercelRequest, VercelResponse } from "@vercel/node";

const WINDOW_MS = 60_000;
const DEFAULT_MAX = Number(process.env.RATE_LIMIT_MAX_PER_WINDOW ?? 60);

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function getClientIp(req: VercelRequest) {
  const forwarded = req.headers["x-forwarded-for"];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return raw?.split(",")[0]?.trim() ?? req.socket?.remoteAddress ?? "unknown";
}

export function applyRateLimit(
  req: VercelRequest,
  res: VercelResponse,
  max = DEFAULT_MAX,
) {
  const ip = getClientIp(req);
  const now = Date.now();
  let bucket = buckets.get(ip);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(ip, bucket);
  }
  bucket.count += 1;
  if (bucket.count > max) {
    res.setHeader("Retry-After", String(Math.ceil((bucket.resetAt - now) / 1000)));
    return false;
  }
  return true;
}

const FINNHUB_HOST = "finnhub.io";
const FRANKFURTER_HOST = "api.frankfurter.dev";
const POLYGON_HOST = "api.polygon.io";

export function assertAllowedOutboundUrl(url: URL) {
  const host = url.hostname.toLowerCase();
  if (host === FINNHUB_HOST || host.endsWith(`.${FINNHUB_HOST}`)) return;
  if (host === FRANKFURTER_HOST) return;
  if (host === POLYGON_HOST || host.endsWith(`.${POLYGON_HOST}`)) return;
  throw new Error("Outbound request blocked");
}