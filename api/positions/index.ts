import type { VercelRequest, VercelResponse } from "@vercel/node";
import { savePositionSchema } from "../../src/schemas/position.js";
import { apiError, apiSuccess } from "../../src/types/api.js";
import { withApiHandler } from "../lib/handler.js";
import { getDb } from "../lib/mongodb.js";
import { parseBody } from "../lib/validation.js";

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
  const database = await getDb();
  if (!database) {
    res.status(503).json(apiError("DB_UNAVAILABLE", "Database is not configured"));
    return;
  }

  if (req.method === "GET") {
    const positions = await database
      .collection("positions")
      .find()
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
    const now = new Date();
    const result = await database.collection("positions").insertOne({
      ...parsed.data,
      symbol: parsed.data.symbol.toUpperCase(),
      createdAt: now,
      updatedAt: now,
    });
    const inserted = await database.collection("positions").findOne({ _id: result.insertedId });
    if (!inserted) {
      res.status(500).json(apiError("INTERNAL", "Failed to create position"));
      return;
    }
    res.status(201).json(apiSuccess(mapPosition(inserted as unknown as PositionDoc)));
    return;
  }

  res.status(405).json(apiError("METHOD_NOT_ALLOWED", "GET or POST only"));
}

export default withApiHandler(handler);