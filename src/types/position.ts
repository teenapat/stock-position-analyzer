export type PositionDocument = {
  _id: string;
  symbol: string;
  averageCost: number;
  shares: number;
  createdAt: string;
  updatedAt: string;
};

export type QuoteData = {
  symbol: string;
  price: number;
  currency: "USD";
  source: string;
  dataTimestamp: string;
  retrievedAt: string;
};

export type FxData = {
  baseCurrency: "USD";
  quoteCurrency: "THB";
  rate: number;
  source: string;
  dataTimestamp: string;
  retrievedAt: string;
};