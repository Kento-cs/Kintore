export function formatQuantity(value: number, maximumFractionDigits = 1): string {
  return new Intl.NumberFormat("ja-JP", { maximumFractionDigits }).format(value);
}
