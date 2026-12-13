import type { VercelRequest, VercelResponse } from "@vercel/node";
import { savePositionSchema } from "../../../src/schemas/position.js";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { requirePortfolioUser } from "../../../api/lib/auth.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { getDb } from "../../../api/lib/mongodb.js";
import { positionOwnerFilter, withUserId } from "../../../api/lib/position-scope.js";
import { parseBody } from "../../../api/lib/validation.js";

type PositionDoc = {
  _id: { toString(): string };
  symbol: string;
  averageCost: number;
  shares: number;
  createdAt: Date;
  updatedAt: Date;
};

function mapPosition(doc: PositionDoc) {
  return {
    _id: doc._id.toString(),
    symbol: doc.symbol,
    averageCost: doc.averageCost,
    shares: doc.shares,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await requirePortfolioUser(req, res);
  if (user === null) return;

  const database = await getDb();
  if (!database) {
    res.status(503).json(apiError("DB_UNAVAILABLE", "Database is not configured"));
    return;
  }

  const ownerFilter = positionOwnerFilter(user);

  if (req.method === "GET") {
    const positions = await database
      .collection("positions")
      .find(ownerFilter)
      .sort({ updatedAt: -1 })
      .limit(100)
      .toArray();
    res.status(200).json(
      apiSuccess(positions.map((doc) => mapPosition(doc as unknown as PositionDoc))),
    );
    return;
  }

  if (req.method === "POST") {
    const parsed = parseBody(savePositionSchema, req.body);
    if (!parsed.success) {
      res.status(400).json(apiError("VALIDATION", "Invalid position data"));
      return;
    }
    const symbol = parsed.data.symbol.toUpperCase();
    const now = new Date();
    const filter = { ...ownerFilter, symbol };
    try {
      const doc = await database.collection("positions").findOneAndUpdate(
        filter,
        {
          $set: {
            averageCost: parsed.data.averageCost,
            shares: parsed.data.shares,
            updatedAt: now,
          },
          // userId only on insert — same path in $set + $setOnInsert makes Mongo throw
          $setOnInsert: withUserId(user, {
            symbol,
            createdAt: now,
          }),
        },
        { upsert: true, returnDocument: "after" },
      );
      if (!doc) {
        res.status(500).json(apiError("INTERNAL", "Failed to save position"));
        return;
      }
      res.status(200).json(apiSuccess(mapPosition(doc as unknown as PositionDoc)));
    } catch (e) {
      const code = e && typeof e === "object" && "code" in e ? Number(e.code) : 0;
      if (code === 11000) {
        res.status(409).json(
          apiError(
            "DUPLICATE_SYMBOL",
            "This symbol conflicts with an older saved row — remove duplicate index on symbol-only in Mongo or delete the legacy row",
          ),
        );
        return;
      }
      throw e;
    }
    return;
  }

  res.status(405).json(apiError("METHOD_NOT_ALLOWED", "GET or POST only"));
}

export default withApiHandler(handler);