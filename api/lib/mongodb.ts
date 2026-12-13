import { MongoClient, type Db, ObjectId } from "mongodb";

let client: MongoClient | null = null;
let db: Db | null = null;

function getDbName() {
  return process.env.MONGODB_DB_NAME ?? "stock-position-analyzer";
}

export function isMongoConfigured() {
  return Boolean(process.env.MONGODB_URI?.trim());
}

export async function getDb(): Promise<Db | null> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) return null;

  if (db) return db;

  client = new MongoClient(uri);
  await client.connect();
  db = client.db(getDbName());
  await db.collection("positions").createIndex({ symbol: 1 });
  await db
    .collection("positions")
    .createIndex(
      { userId: 1, symbol: 1 },
      { unique: true, partialFilterExpression: { userId: { $type: "string" } } },
    );
  await db.collection("marketDataSnapshots").createIndex({ symbol: 1, retrievedAt: -1 });
  await db.collection("exchangeRateSnapshots").createIndex({ retrievedAt: -1 });
  return db;
}

export function toObjectId(id: string) {
  if (!ObjectId.isValid(id)) return null;
  return new ObjectId(id);
}