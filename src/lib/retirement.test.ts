import { describe, expect, it } from 'vitest'
import { IRS_LIMITS_2026, employeeDeferralLimit } from './irsLimits'
import {
  DEFAULT_INPUTS,
  annualContributions,
  compareTaxTreatment,
  projectAccumulation,
  summarizePlan,
  type PlanInputs,
} from './retirement'

const plan = (overrides: Partial<PlanInputs> = {}): PlanInputs => ({ ...DEFAULT_INPUTS, ...overrides })

describe('employeeDeferralLimit', () => {
  it('applies the base limit under 50', () => {
    expect(employeeDeferralLimit(49)).toBe(24_500)
  })

  it('adds the catch-up from 50', () => {
    expect(employeeDeferralLimit(50)).toBe(32_500)
    expect(employeeDeferralLimit(64)).toBe(32_500)
  })

  it('uses the larger super catch-up only at ages 60 through 63', () => {
    expect(employeeDeferralLimit(59)).toBe(32_500)
    expect(employeeDeferralLimit(60)).toBe(35_750)
    expect(employeeDeferralLimit(63)).toBe(35_750)
  })
})

describe('annualContributions', () => {
  const matchTerms = { contributionRate: 0.1, employerMatchRate: 0.5, employerMatchCap: 0.06 }

  it('matches only up to the cap', () => {
    // 10% of 80k = 8,000 deferred; match = 50% of the first 6% = 2,400
    expect(annualContributions(80_000, 30, matchTerms)).toEqual({ employee: 8_000, employer: 2_400 })
  })

  it('matches the full deferral when it is below the cap', () => {
    const result = annualContributions(80_000, 30, { ...matchTerms, contributionRate: 0.04 })
    expect(result.employee).toBeCloseTo(3_200)
    expect(result.employer).toBeCloseTo(1_600)
  })

  it('caps employee deferrals at the 402(g) limit', () => {
    const result = annualContributions(400_000, 30, { ...matchTerms, contributionRate: 0.2 })
    expect(result.employee).toBe(IRS_LIMITS_2026.electiveDeferral)
  })

  it('bases the match on the capped deferral, not the elected rate', () => {
    // Elects 10% of 500k but is capped at 24,500 (4.9%), so the match is 50% of 4.9%.
    const result = annualContributions(500_000, 30, matchTerms)
    expect(result.employer).toBeCloseTo(12_250)
  })

  it('keeps employee + employer additions within the 415(c) limit', () => {
    const generous = { contributionRate: 1, employerMatchRate: 3, employerMatchCap: 1 }
    const { employee, employer } = annualContributions(1_000_000, 30, generous)
    expect(employee + employer).toBe(IRS_LIMITS_2026.totalAdditions)
  })

  it('returns nothing without a salary', () => {
    expect(annualContributions(0, 30, matchTerms)).toEqual({ employee: 0, employer: 0 })
  })
})

describe('projectAccumulation', () => {
  it('produces one row per year until retirement', () => {
    const rows = projectAccumulation(plan({ currentAge: 30, retirementAge: 65 }))
    expect(rows).toHaveLength(35)
    expect(rows[0].age).toBe(31)
    expect(rows.at(-1)?.age).toBe(65)
  })

  it('matches a closed-form future value with flat salary and contributions', () => {
    const inputs = plan({
      currentAge: 30,
      retirementAge: 40,
      annualSalary: 100_000,
      salaryGrowthRate: 0,
      contributionRate: 0.06,
      employerMatchRate: 1,
      employerMatchCap: 0.06,
      currentBalance: 10_000,
      annualReturn: 0.06,
    })
    const r = 0.06
    const n = 10
    const yearly = 12_000 // 6,000 employee + 6,000 match
    const expected = 10_000 * (1 + r) ** n + yearly * (((1 + r) ** n - 1) / r)

    expect(projectAccumulation(inputs).at(-1)?.balance).toBeCloseTo(expected, 6)
  })

  it('splits the balance into starting money, contributions and growth', () => {
    const inputs = plan()
    for (const row of projectAccumulation(inputs)) {
      const parts =
        inputs.currentBalance + row.totalEmployeeContributions + row.totalEmployerMatch + row.totalGrowth
      expect(parts).toBeCloseTo(row.balance, 6)
    }
  })

  it('grows salary each year', () => {
    const rows = projectAccumulation(plan({ annualSalary: 50_000, salaryGrowthRate: 0.1 }))
    expect(rows[1].salary).toBeCloseTo(55_000)
    expect(rows[2].salary).toBeCloseTo(60_500)
  })

  it('reports a lower real balance than nominal when inflation is positive', () => {
    const last = projectAccumulation(plan()).at(-1)!
    expect(last.realBalance).toBeLessThan(last.balance)
  })

  it('returns no rows if already at retirement age', () => {
    expect(projectAccumulation(plan({ currentAge: 65, retirementAge: 65 }))).toEqual([])
  })
})

describe('compareTaxTreatment', () => {
  it('treats Roth and traditional the same when tax rates match and gains are untaxed', () => {
    const inputs = plan({ currentTaxRate: 0.22, retirementTaxRate: 0.22 })
    const result = compareTaxTreatment(inputs, 0)
    expect(result.rothAdvantageReal).toBeCloseTo(0, 4)
  })

  it('favors Roth when the retirement tax rate is higher than today', () => {
    const result = compareTaxTreatment(plan({ currentTaxRate: 0.12, retirementTaxRate: 0.24 }))
    expect(result.rothAdvantageReal).toBeGreaterThan(0)
  })

  it('favors traditional when the retirement tax rate is much lower', () => {
    const result = compareTaxTreatment(plan({ currentTaxRate: 0.32, retirementTaxRate: 0.12 }))
    expect(result.rothAdvantageReal).toBeLessThan(0)
  })

  it('gives Roth a small edge at equal rates because the side account owes capital gains tax', () => {
    const result = compareTaxTreatment(plan({ currentTaxRate: 0.22, retirementTaxRate: 0.22 }))
    expect(result.rothAdvantageReal).toBeGreaterThan(0)
  })

  it('reports higher income for whichever option has the larger balance', () => {
    const { traditional, roth } = compareTaxTreatment(plan({ currentTaxRate: 0.12, retirementTaxRate: 0.3 }))
    expect(roth.annualIncomeReal).toBeGreaterThan(traditional.annualIncomeReal)
  })
})

describe('summarizePlan', () => {
  it('summarizes the final projection row', () => {
    const inputs = plan()
    const rows = projectAccumulation(inputs)
    const summary = summarizePlan(inputs, rows)
    const last = rows.at(-1)!

    expect(summary.balanceAtRetirement).toBe(last.balance)
    expect(summary.totalEmployerMatch).toBe(last.totalEmployerMatch)
    expect(summary.annualIncomeReal).toBeGreaterThan(0)
    expect(summary.replacementRatio).toBeGreaterThan(0)
  })

  it('falls back to the current balance when there are no years left', () => {
    const inputs = plan({ currentAge: 65, retirementAge: 65, currentBalance: 400_000 })
    const summary = summarizePlan(inputs, [])
    expect(summary.balanceAtRetirement).toBe(400_000)
    expect(summary.totalGrowth).toBe(0)
  })
})
