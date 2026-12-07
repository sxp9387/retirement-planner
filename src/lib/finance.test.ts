import { describe, expect, it } from 'vitest'
import { annuityPayment, futureValue, realRate, toRealDollars } from './finance'

describe('toRealDollars', () => {
  it('discounts by compounded inflation', () => {
    expect(toRealDollars(1_000, 0.1, 2)).toBeCloseTo(826.446, 3)
  })

  it('returns the same amount at zero inflation or zero years', () => {
    expect(toRealDollars(500, 0, 30)).toBe(500)
    expect(toRealDollars(500, 0.03, 0)).toBe(500)
  })
})

describe('realRate', () => {
  it('uses the Fisher equation, not simple subtraction', () => {
    expect(realRate(0.07, 0.03)).toBeCloseTo(0.038835, 6)
  })

  it('is zero when return equals inflation', () => {
    expect(realRate(0.04, 0.04)).toBeCloseTo(0, 12)
  })
})

describe('annuityPayment', () => {
  it('matches the standard annuity formula', () => {
    // 100,000 at 5% over 20 years -> 8,024.26 (checked with a financial calculator)
    expect(annuityPayment(100_000, 0.05, 20)).toBeCloseTo(8_024.26, 2)
  })

  it('splits the balance evenly when the rate is zero', () => {
    expect(annuityPayment(90_000, 0, 30)).toBe(3_000)
  })

  it('draws the balance exactly to zero', () => {
    const balance = 250_000
    const rate = 0.04
    const years = 25
    const payment = annuityPayment(balance, rate, years)

    let remaining = balance
    for (let i = 0; i < years; i++) remaining = remaining * (1 + rate) - payment
    expect(remaining).toBeCloseTo(0, 6)
  })

  it('returns zero for an empty balance or no years', () => {
    expect(annuityPayment(0, 0.05, 20)).toBe(0)
    expect(annuityPayment(10_000, 0.05, 0)).toBe(0)
  })
})

describe('futureValue', () => {
  it('compounds annually', () => {
    expect(futureValue(1_000, 0.07, 10)).toBeCloseTo(1_967.15, 2)
  })
})
