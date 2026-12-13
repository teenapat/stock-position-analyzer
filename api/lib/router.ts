import type { VercelRequest, VercelResponse } from "@vercel/node";
import { apiError } from "../../src/types/api.js";

export type ApiRoute = {
  methods: string[];
  match: (pathname: string) => Record<string, string> | null;
  load: () => Promise<{ default: (req: VercelRequest, res: VercelResponse) => Promise<void> }>;
};

export const apiRoutes: ApiRoute[] = [
  {
    methods: ["GET"],
    match: (p) => (p === "/api/market-data/quote" ? {} : null),
    load: () => import("../../server/routes/market-data/quote.js"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/market-data/fx" ? {} : null),
    load: () => import("../../server/routes/market-data/fx.js"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/market-data/symbol-search" ? {} : null),
    load: () => import("../../server/routes/market-data/symbol-search.js"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/market-data/logo" ? {} : null),
    load: () => import("../../server/routes/market-data/logo.js"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/market-data/candles" ? {} : null),
    load: () => import("../../server/routes/market-data/candles.js"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/auth/google" ? {} : null),
    load: () => import("../../server/routes/auth/google.js"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/auth/callback" ? {} : null),
    load: () => import("../../server/routes/auth/callback.js"),
  },
  {
    methods: ["GET"],
    match: (p) => (p === "/api/auth/me" ? {} : null),
    load: () => import("../../server/routes/auth/me.js"),
  },
  {
    methods: ["POST"],
    match: (p) => (p === "/api/auth/logout" ? {} : null),
    load: () => import("../../server/routes/auth/logout.js"),
  },
  {
    methods: ["GET", "POST"],
    match: (p) => (p === "/api/positions" ? {} : null),
    load: () => import("../../server/routes/positions/index.js"),
  },
  {
    methods: ["PUT", "DELETE"],
    match: (p) => {
      const m = /^\/api\/positions\/([^/]+)$/.exec(p);
      return m ? { id: m[1] } : null;
    },
    load: () => import("../../server/routes/positions/[id].js"),
  },
  ...(["targets", "dca", "position-size", "risk-reward", "what-if", "partial-sell"] as const).map(
    (name) => ({
      methods: ["POST"],
      match: (p: string) => (p === `/api/calculations/${name}` ? {} : null),
      load: () =>
        import(`../../server/routes/calculations/${name}.js`) as Promise<{
          default: (req: VercelRequest, res: VercelResponse) => Promise<void>;
        }>,
    }),
  ),
];

export async function dispatchApi(
  req: VercelRequest,
  res: VercelResponse,
  pathname: string,
  searchParams?: URLSearchParams,
) {
  const method = req.method ?? "GET";
  let matched: ApiRoute | undefined;
  let params: Record<string, string> = {};

  for (const route of apiRoutes) {
    if (!route.methods.includes(method)) continue;
    const p = route.match(pathname);
    if (p) {
      matched = route;
      params = p;
      break;
    }
  }

  if (!matched) {
    res.status(404).json(apiError("NOT_FOUND", "Not found"));
    return;
  }

  const query: Record<string, string> = { ...params };
  searchParams?.forEach((value, key) => {
    query[key] = value;
  });
  req.query = { ...req.query, ...query };

  let handlerModule: { default: (req: VercelRequest, res: VercelResponse) => Promise<void> };
  try {
    handlerModule = await matched.load();
  } catch (err) {
    console.error("[api] route load failed", pathname, err);
    res.status(500).json(apiError("INTERNAL", "Failed to load route handler"));
    return;
  }
  await handlerModule.default(req, res);
}