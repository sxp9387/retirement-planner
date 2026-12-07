/** Converts a future nominal amount into today's dollars. */
export function toRealDollars(nominal: number, inflationRate: number, years: number): number {
  return nominal / Math.pow(1 + inflationRate, years)
}

/** Fisher equation: the return left over after inflation. */
export function realRate(nominalRate: number, inflationRate: number): number {
  return (1 + nominalRate) / (1 + inflationRate) - 1
}

/**
 * Level annual withdrawal that draws a balance down to zero over `years`,
 * assuming the remaining balance keeps earning `rate` (an ordinary annuity).
 */
export function annuityPayment(balance: number, rate: number, years: number): number {
  if (years <= 0 || balance <= 0) return 0
  if (Math.abs(rate) < 1e-12) return balance / years
  return (balance * rate) / (1 - Math.pow(1 + rate, -years))
}

/** Future value of a lump sum after `years` of compound growth. */
export function futureValue(presentValue: number, rate: number, years: number): number {
  return presentValue * Math.pow(1 + rate, years)
}
