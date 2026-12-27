const FEE_PER_UNIT_CENTS = 300;
const MAX_FEE_CENTS = 1500;

export function wrappingFeeCents(units: number, wrapped: boolean): number {
  if (!wrapped) return 0;
  return Math.min(units * FEE_PER_UNIT_CENTS, MAX_FEE_CENTS);
}
