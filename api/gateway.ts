import type { VercelRequest, VercelResponse } from "@vercel/node";
import { apiError } from "../src/types/api.js";
import { dispatchApi } from "./lib/router.js";

function parseRequestUrl(req: VercelRequest): URL {
  const host = req.headers["x-forwarded-host"] ?? req.headers.host ?? "localhost";
  const proto =
    (typeof req.headers["x-forwarded-proto"] === "string"
      ? req.headers["x-forwarded-proto"].split(",")[0]
      : undefined) ?? "https";
  const rawUrl = req.url ?? "/";
  if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
    return new URL(rawUrl);
  }
  const path = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`;
  return new URL(path, `${proto}://${host}`);
}

/** Resolve pathname after vercel.json rewrite to /api/gateway (and optional ?path= segment). */
function resolveApiPathname(req: VercelRequest, url: URL): string {
  const fromQuery = url.searchParams.get("path");
  if (fromQuery) {
    const segment = fromQuery.replace(/^\//, "");
    return segment ? `/api/${segment}` : "/api";
  }

  if (url.pathname !== "/api/gateway") {
    return url.pathname;
  }

  const rawOriginal =
    req.headers["x-vercel-original-url"] ?? req.headers["x-middleware-request-url"];
  if (typeof rawOriginal === "string") {
    try {
      const pathname = rawOriginal.startsWith("http")
        ? new URL(rawOriginal).pathname
        : rawOriginal.split("?")[0];
      if (pathname.startsWith("/api/")) return pathname;
    } catch {
      // ignore
    }
  }

  return url.pathname;
}

function searchParamsForHandlers(url: URL): URLSearchParams {
  const params = new URLSearchParams(url.searchParams);
  params.delete("path");
  return params;
}

/**
 * Single Serverless Function for all /api/* routes (Vercel Hobby ≤12 functions).
 * vercel.json rewrites /api/(.*) → /api/gateway
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const url = parseRequestUrl(req);
    const pathname = resolveApiPathname(req, url);
    await dispatchApi(req, res, pathname, searchParamsForHandlers(url));
  } catch (err) {
    console.error("[gateway]", err);
    if (!res.headersSent) {
      res.status(500).json(apiError("INTERNAL", "An unexpected error occurred"));
    }
  }
}