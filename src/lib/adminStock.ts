const ADMIN_STOCK_KEY = 'pc-admin-stock-v1';

type StockMap = Record<string, Record<string, boolean>>;

function readMap(): StockMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(ADMIN_STOCK_KEY);
    return raw ? (JSON.parse(raw) as StockMap) : {};
  } catch {
    return {};
  }
}

function writeMap(value: StockMap) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ADMIN_STOCK_KEY, JSON.stringify(value));
}

export function getAdminSizeStockState(productId: string, size: string): boolean | null {
  const map = readMap();
  const value = map[productId]?.[size];
  return typeof value === 'boolean' ? value : null;
}

export function setAdminSizeStockState(productId: string, size: string, inStock: boolean) {
  const map = readMap();
  map[productId] = { ...(map[productId] ?? {}), [size]: inStock };
  writeMap(map);
}

export function isAdminSizeOutOfStock(productId: string, size: string): boolean {
  return getAdminSizeStockState(productId, size) === false;
}
