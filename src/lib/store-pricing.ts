export function getVpsCycleMultiplier(months: number): {
  months: number;
  discountRate: number;
} {
  if (months >= 12) return { months: 12, discountRate: 0.15 };
  if (months >= 6) return { months: 6, discountRate: 0.1 };
  if (months >= 3) return { months: 3, discountRate: 0.05 };
  return { months: 1, discountRate: 0 };
}
