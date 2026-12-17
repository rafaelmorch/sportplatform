/** Sports V2 commission allocation: draft business rule, no payments executed. */
export const REFERRAL_COMMISSION_BASIS_POINTS = [1500, 250, 36, 36, 36, 36, 36, 36, 34] as const;
// 15% direct + 2.5% second + 2.5% across generations 3–9 = 20%.
export const REFERRAL_COMMISSION_TOTAL_BPS = 2000;
export type CommissionShare = { generation: number; amountCents: number; basisPoints: number };
/**
 * Deterministic integer-cents allocation with a 20% cap.
 * Uses floor for each generation and distributes leftover cents by largest remainder.
 * Only allocate to eligible verified ancestors; unused shares remain unpaid.
 * Call only after payment is confirmed, never for registrations or signups alone.
 */
export function calculateReferralCommissionShares(priceCents: number): CommissionShare[] {
  if (!Number.isSafeInteger(priceCents) || priceCents < 0) throw new Error("Invalid price in cents");
  const totalCents = Math.round(priceCents * REFERRAL_COMMISSION_TOTAL_BPS / 10000);
  const raw = REFERRAL_COMMISSION_BASIS_POINTS.map(bps => priceCents * bps / 10000);
  const base = raw.map(value => Math.floor(value));
  let remaining = totalCents - base.reduce((sum, value) => sum + value, 0);
  const order = raw.map((value, index) => ({ index, remainder: value - base[index] }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let i = 0; i < remaining; i++) base[order[i % order.length].index]++;
  return base.map((amountCents, index) => ({
    generation: index + 1,
    amountCents,
    basisPoints: REFERRAL_COMMISSION_BASIS_POINTS[index],
  }));
}
