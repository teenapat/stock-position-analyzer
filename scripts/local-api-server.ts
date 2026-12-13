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

const PORT = Number(process.env.API_PORT ?? 3000);

type Route = {
  methods: string[];
  match: (pathname: string) => Record<string, string> | null;
  load: () => Promise<{ default: (req: VercelRequest, res: VercelResponse) => Promise<void> }>;
};

const routes: Route[] = [
  {
    methods: ["GET"],
    match: (p) => (p === "/api/market-data/quote" ? {} : null),
    load: () => import("../api/market-data/quote.ts"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/market-data/fx" ? {} : null),
    load: () => import("../api/market-data/fx.ts"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/market-data/symbol-search" ? {} : null),
    load: () => import("../api/market-data/symbol-search.ts"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/market-data/logo" ? {} : null),
    load: () => import("../api/market-data/logo.ts"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/market-data/candles" ? {} : null),
    load: () => import("../api/market-data/candles.ts"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/auth/google" ? {} : null),
    load: () => import("../api/auth/google.ts"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/auth/callback" ? {} : null),
    load: () => import("../api/auth/callback.ts"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/auth/me" ? {} : null),
    load: () => import("../api/auth/me.ts"),
  },
  {
    methods: ["POST"],
    match: (p) => (p === "/api/auth/logout" ? {} : null),
    load: () => import("../api/auth/logout.ts"),
  },
  {
    methods: ["GET", "POST"],
    match: (p) => (p === "/api/positions" ? {} : null),
    load: () => import("../api/positions/index.ts"),
  },
  {
    methods: ["PUT", "DELETE"],
    match: (p) => {
      const m = /^\/api\/positions\/([^/]+)$/.exec(p);
      return m ? { id: m[1] } : null;
    },
    load: () => import("../api/positions/[id].ts"),
  },
  ...[
    "targets",
    "dca",
    "position-size",
    "risk-reward",
    "what-if",
    "partial-sell",
  ].map((name) => ({
    methods: ["POST"],
    match: (p: string) => (p === `/api/calculations/${name}` ? {} : null),
    load: () =>
      import(`../api/calculations/${name}.ts`) as Promise<{
        default: (req: VercelRequest, res: VercelResponse) => Promise<void>;
      }>,
  })),
];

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

  const query: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    query[key] = value;
  });

  let matched: Route | undefined;
  let params: Record<string, string> = {};

  for (const route of routes) {
    if (!route.methods.includes(req.method)) continue;
    const p = route.match(pathname);
    if (p) {
      matched = route;
      params = p;
      break;
    }
  }

  if (!matched) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ success: false, error: { code: "NOT_FOUND", message: "Not found" } }));
    return;
  }

  const body =
    req.method === "POST" || req.method === "PUT" ? await readBody(req) : undefined;

  const handlerModule = await matched.load();
  const handler = handlerModule.default;

  const vercelReq = createVercelRequest(req, pathname, { ...query, ...params }, body);
  vercelReq.method = req.method;

  const vercelRes = createVercelResponse(res);
  await handler(vercelReq, vercelRes);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Local API listening on http://127.0.0.1:${PORT}`);
  console.log("Loaded env from .env (dotenv)");
});