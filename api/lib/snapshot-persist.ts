import type { Db } from "mongodb";

/** Min seconds between MongoDB snapshot rows (independent of in-memory API cache). */
const MARKET_SNAPSHOT_MIN_SECONDS = Number(
  process.env.SNAPSHOT_MARKET_MIN_SECONDS ?? 900,
);
const FX_SNAPSHOT_MIN_SECONDS = Number(process.env.SNAPSHOT_FX_MIN_SECONDS ?? 21_600);

async function hasRecentRow(
  db: Db,
  collection: string,
  filter: Record<string, unknown>,
  minIntervalSeconds: number,
): Promise<boolean> {
  const since = new Date(Date.now() - minIntervalSeconds * 1000);
  const existing = await db.collection(collection).findOne(
    { ...filter, retrievedAt: { $gte: since } },
    { projection: { _id: 1 } },
  );
  return existing !== null;
}

export async function persistMarketDataSnapshot(
  db: Db,
  input: {
    fromCache: boolean;
    symbol: string;
    price: number;
    source: string;
    dataTimestamp: string;
    retrievedAt: string;
  },
): Promise<void> {
  if (input.fromCache) return;

  const filter = { symbol: input.symbol };
  if (await hasRecentRow(db, "marketDataSnapshots", filter, MARKET_SNAPSHOT_MIN_SECONDS)) {
    return;
  }

  await db.collection("marketDataSnapshots").insertOne({
    symbol: input.symbol,
    price: input.price,
    currency: "USD",
    source: input.source,
    dataTimestamp: new Date(input.dataTimestamp),
    retrievedAt: new Date(input.retrievedAt),
  });
}

export async function persistExchangeRateSnapshot(
  db: Db,
  input: {
    fromCache: boolean;
    rate: number;
    source: string;
    dataTimestamp: string;
    retrievedAt: string;
  },
): Promise<void> {
  if (input.fromCache) return;

  const filter = { baseCurrency: "USD", quoteCurrency: "THB" };
  if (await hasRecentRow(db, "exchangeRateSnapshots", filter, FX_SNAPSHOT_MIN_SECONDS)) {
    return;
  }

  await db.collection("exchangeRateSnapshots").insertOne({
    baseCurrency: "USD",
    quoteCurrency: "THB",
    rate: input.rate,
    source: input.source,
    dataTimestamp: new Date(input.dataTimestamp),
    retrievedAt: new Date(input.retrievedAt),
  });
}