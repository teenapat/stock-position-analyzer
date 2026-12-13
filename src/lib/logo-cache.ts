const STORAGE_KEY = "stock-position-analyzer:logos:v1";
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

type LogoCacheEntry = {
  logoUrl: string | null;
  savedAt: number;
};

type LogoCacheStore = Record<string, LogoCacheEntry>;

const imagePreload = new Set<string>();

export function preloadLogoImage(url: string | null | undefined) {
  if (!url || imagePreload.has(url)) return;
  imagePreload.add(url);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
}

function readStore(): LogoCacheStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as LogoCacheStore;
  } catch {
    return {};
  }
}

function writeStore(store: LogoCacheStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota / private mode
  }
}

export function readLogoFromDisk(symbol: string): string | null | undefined {
  return readLogoEntry(symbol)?.logoUrl;
}

export function readLogoEntry(symbol: string): LogoCacheEntry | undefined {
  const sym = symbol.trim().toUpperCase();
  if (!sym) return undefined;
  const entry = readStore()[sym];
  if (!entry) return undefined;
  if (Date.now() - entry.savedAt > TTL_MS) return undefined;
  return entry;
}

export function writeLogoToDisk(symbol: string, logoUrl: string | null) {
  const sym = symbol.trim().toUpperCase();
  if (!sym) return;
  const store = readStore();
  store[sym] = { logoUrl, savedAt: Date.now() };
  writeStore(store);
  if (logoUrl) preloadLogoImage(logoUrl);
}

export const LOGO_QUERY_KEY = "logo" as const;

export function logoQueryKey(symbol: string) {
  return [LOGO_QUERY_KEY, symbol.trim().toUpperCase()] as const;
}