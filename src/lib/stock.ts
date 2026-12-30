/** Mismo valor por defecto que `lowStockThreshold` en la base de datos. */
export const DEFAULT_LOW_STOCK_THRESHOLD = 5;

/** El stock es bajo cuando es igual o menor que el umbral configurado. */
export function isLowStock(stock: number | undefined, threshold: number) {
  return (stock ?? 0) <= threshold;
}

/** El filtro "Stock bajo" deja los agotados para su propio filtro. */
export function matchesLowStockFilter(stock: number | undefined, threshold: number) {
  return (stock ?? 0) > 0 && isLowStock(stock, threshold);
}
