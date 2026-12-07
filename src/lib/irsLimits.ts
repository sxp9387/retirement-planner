/**
 * 2026 IRS limits for 401(k) plans.
 * Source: IRS cost-of-living adjustments for tax year 2026. Update yearly.
 */
export const IRS_LIMITS_2026 = {
  /** Section 402(g) elective deferral limit for employees under 50. */
  electiveDeferral: 24_500,
  /** Additional catch-up deferral allowed from age 50. */
  catchUp: 8_000,
  /** SECURE 2.0 "super catch-up" that replaces the regular catch-up at ages 60-63. */
  superCatchUp: 11_250,
  /** Section 415(c) cap on combined employee + employer additions. */
  totalAdditions: 72_000,
} as const

export function employeeDeferralLimit(age: number): number {
  const { electiveDeferral, catchUp, superCatchUp } = IRS_LIMITS_2026
  if (age >= 60 && age <= 63) return electiveDeferral + superCatchUp
  if (age >= 50) return electiveDeferral + catchUp
  return electiveDeferral
}
