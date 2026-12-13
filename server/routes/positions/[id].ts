import type { VercelRequest, VercelResponse } from "@vercel/node";
import { savePositionSchema } from "../../../src/schemas/position.js";
import { apiError, apiSuccess } from "../../../src/types/api.js";
import { requirePortfolioUser } from "../../../api/lib/auth.js";
import { withApiHandler } from "../../../api/lib/handler.js";
import { getDb, toObjectId } from "../../../api/lib/mongodb.js";
import { positionOwnerFilter, withUserId } from "../../../api/lib/position-scope.js";
import { parseBody } from "../../../api/lib/validation.js";

async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await requirePortfolioUser(req, res);
  if (user === null) return;

  const id = typeof req.query.id === "string" ? req.query.id : undefined;
  if (!id) {
    res.status(400).json(apiError("VALIDATION", "Missing position id"));
    return;
  }

  const objectId = toObjectId(id);
  if (!objectId) {
    res.status(400).json(apiError("VALIDATION", "Invalid position id"));
    return;
  }

  const database = await getDb();
  if (!database) {
    res.status(503).json(apiError("DB_UNAVAILABLE", "Database is not configured"));
    return;
  }

  const collection = database.collection("positions");
  const ownerFilter = positionOwnerFilter(user);

  if (req.method === "PUT") {
    const parsed = parseBody(savePositionSchema, req.body);
    if (!parsed.success) {
      res.status(400).json(apiError("VALIDATION", "Invalid position data"));
      return;
    }
    const result = await collection.findOneAndUpdate(
      { _id: objectId, ...ownerFilter },
      {
        $set: withUserId(user, {
          ...parsed.data,
          symbol: parsed.data.symbol.toUpperCase(),
          updatedAt: new Date(),
        }),
      },
      { returnDocument: "after" },
    );
    if (!result) {
      res.status(404).json(apiError("NOT_FOUND", "Position not found"));
      return;
    }
    const doc = result;
    res.status(200).json(
      apiSuccess({
        _id: doc._id.toString(),
        symbol: doc.symbol as string,
        averageCost: doc.averageCost as number,
        shares: doc.shares as number,
        createdAt: (doc.createdAt as Date).toISOString(),
        updatedAt: (doc.updatedAt as Date).toISOString(),
      }),
    );
    return;
  }

  if (req.method === "DELETE") {
    const result = await collection.deleteOne({ _id: objectId, ...ownerFilter });
    if (result.deletedCount === 0) {
      res.status(404).json(apiError("NOT_FOUND", "Position not found"));
      return;
    }
    res.status(200).json(apiSuccess({ deleted: true }));
    return;
  }

  res.status(405).json(apiError("METHOD_NOT_ALLOWED", "PUT or DELETE only"));
}

export default withApiHandler(handler);