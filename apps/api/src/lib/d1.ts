/** D1 allows at most 100 bound parameters in one statement. */
export const D1_MAX_PARAMS = 100;

/**
 * Splits rows for a multi-row INSERT so each statement stays under D1's parameter limit.
 * `columns` is the number of values Drizzle binds per row (every column, defaults included).
 */
export function chunkRows<T>(rows: readonly T[], columns: number): T[][] {
  const size = Math.max(1, Math.floor(D1_MAX_PARAMS / columns));
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}
