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

export type ChartRange = "1D" | "1W" | "1M" | "3M";

export type CandleBar = {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v?: number;
};

export type CandlesData = {
  symbol: string;
  range: ChartRange;
  bars: CandleBar[];
  source: string;
  resolution?: string;
  lastBarClose?: number;
  lastBarAt?: string;
  retrievedAt: string;
};