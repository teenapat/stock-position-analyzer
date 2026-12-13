import { MongoClient, type Db, ObjectId } from "mongodb";

let client: MongoClient | null = null;
let db: Db | null = null;
let connectPromise: Promise<Db> | null = null;

function getDbName() {
  return process.env.MONGODB_DB_NAME ?? "stock-position-analyzer";
}

export function isMongoConfigured() {
  return Boolean(process.env.MONGODB_URI?.trim());
}

async function ensureIndexes(database: Db) {
  const tasks = [
    database.collection("positions").createIndex({ symbol: 1 }),
    database
      .collection("positions")
      .createIndex(
        { userId: 1, symbol: 1 },
        { unique: true, partialFilterExpression: { userId: { $type: "string" } } },
      ),
    database.collection("marketDataSnapshots").createIndex({ symbol: 1, retrievedAt: -1 }),
    database.collection("exchangeRateSnapshots").createIndex({ retrievedAt: -1 }),
  ];
  await Promise.all(
    tasks.map((p) =>
      p.catch((err: unknown) => {
        const code = err && typeof err === "object" && "code" in err ? Number(err.code) : 0;
        if (code === 85 || code === 86) return;
        throw err;
      }),
    ),
  );
}

export async function getDb(): Promise<Db | null> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) return null;

  if (db) return db;

  if (!connectPromise) {
    connectPromise = (async () => {
      client = new MongoClient(uri);
      await client.connect();
      const database = client.db(getDbName());
      await ensureIndexes(database);
      db = database;
      return database;
    })();
  }

  try {
    return await connectPromise;
  } catch (err) {
    connectPromise = null;
    client = null;
    db = null;
    throw err;
  }
}

export function toObjectId(id: string) {
  if (!ObjectId.isValid(id)) return null;
  return new ObjectId(id);
}