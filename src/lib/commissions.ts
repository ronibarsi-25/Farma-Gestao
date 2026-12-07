/**
 * Regra de comissão: usa o percentual do grupo de produtos quando maior que zero;
 * caso contrário, aplica o percentual padrão do vendedor (fallback).
 */
export function resolveCommissionPercent(
  groupPercent: number | null | undefined,
  sellerPercent: number | null | undefined,
): number {
  const group = Number(groupPercent) || 0;
  if (group > 0) return group;
  return Number(sellerPercent) || 0;
}

export function commissionValue(base: number, percent: number): number {
  return Math.round((Number(base) || 0) * (Number(percent) || 0)) / 100;
}
