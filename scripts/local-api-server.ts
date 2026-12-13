/**
 * Local API server (no Vercel CLI). Use on Windows when `vercel dev` fails with EPERM symlinks.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { register } from "tsconfig-paths";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
register({
  baseUrl: projectRoot,
  paths: { "@/*": ["src/*"] },
});

import "dotenv/config";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { dispatchApi } from "../api/lib/router.ts";

const PORT = Number(process.env.API_PORT ?? 3000);

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(chunk as Buffer);
  }
  if (chunks.length === 0) return undefined;
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return raw;
  }
}

function createVercelResponse(serverRes: ServerResponse): VercelResponse {
  const nativeSetHeader = serverRes.setHeader.bind(serverRes);
  const res = serverRes as VercelResponse;
  res.status = function status(code: number) {
    serverRes.statusCode = code;
    return res;
  };
  res.json = function json(body: unknown) {
    if (!serverRes.headersSent) {
      nativeSetHeader("Content-Type", "application/json; charset=utf-8");
    }
    serverRes.end(JSON.stringify(body));
  };
  res.setHeader = function setHeader(name: string, value: string | number | readonly string[]) {
    nativeSetHeader(name, value);
    return res;
  };
  return res;
}

function createVercelRequest(
  req: IncomingMessage,
  pathname: string,
  query: Record<string, string>,
  body: unknown,
): VercelRequest {
  const vercelReq = req as VercelRequest;
  vercelReq.query = query;
  vercelReq.body = body;
  vercelReq.cookies = {};
  return vercelReq;
}

const server = createServer(async (req, res) => {
  if (!req.url || !req.method) {
    res.statusCode = 400;
    res.end("Bad request");
    return;
  }

  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const pathname = url.pathname;

  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.statusCode = 204;
    res.end();
    return;
  }

  if (!pathname.startsWith("/api/") && pathname !== "/api") {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }

  const query: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    query[key] = value;
  });

  const body =
    req.method === "POST" || req.method === "PUT" ? await readBody(req) : undefined;

  const vercelReq = createVercelRequest(req, pathname, query, body);
  vercelReq.method = req.method;

  const vercelRes = createVercelResponse(res);
  await dispatchApi(vercelReq, vercelRes, pathname, url.searchParams);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Local API listening on http://127.0.0.1:${PORT}`);
  console.log("Loaded env from .env (dotenv)");
});