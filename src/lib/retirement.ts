import { annuityPayment, realRate, toRealDollars } from './finance'
import { IRS_LIMITS_2026, employeeDeferralLimit } from './irsLimits'

export interface PlanInputs {
  currentAge: number
  retirementAge: number
  lifeExpectancy: number
  annualSalary: number
  /** Yearly raise, as a decimal (0.03 = 3%). */
  salaryGrowthRate: number
  /** Share of salary the employee defers, as a decimal. */
  contributionRate: number
  /** Employer dollars per employee dollar matched (0.5 = 50% match). */
  employerMatchRate: number
  /** Match only applies to deferrals up to this share of salary. */
  employerMatchCap: number
  currentBalance: number
  /** Expected annual return before retirement. */
  annualReturn: number
  /** Expected annual return during retirement (usually more conservative). */
  retirementReturn: number
  inflationRate: number
  currentTaxRate: number
  retirementTaxRate: number
}

export interface YearProjection {
  age: number
  /** Years elapsed since today at the end of this row. */
  yearsFromNow: number
  salary: number
  employeeContribution: number
  employerMatch: number
  /** Account balance at the end of the year, in nominal dollars. */
  balance: number
  /** Same balance expressed in today's dollars. */
  realBalance: number
  totalEmployeeContributions: number
  totalEmployerMatch: number
  /** Investment growth = balance - starting balance - all contributions. */
  totalGrowth: number
}

export interface Contributions {
  employee: number
  employer: number
}

/**
 * Employee and employer contributions for one year, capped by IRS limits.
 * The match is computed on what the employee actually deferred, so hitting the
 * 402(g) limit early also caps the match.
 */
export function annualContributions(
  salary: number,
  age: number,
  inputs: Pick<PlanInputs, 'contributionRate' | 'employerMatchRate' | 'employerMatchCap'>,
): Contributions {
  if (salary <= 0) return { employee: 0, employer: 0 }

  const employee = Math.min(salary * inputs.contributionRate, employeeDeferralLimit(age))
  const matchedShareOfSalary = Math.min(employee / salary, inputs.employerMatchCap)
  const uncappedMatch = salary * matchedShareOfSalary * inputs.employerMatchRate

  // Catch-up deferrals do not count toward 415(c), so only the base deferral does.
  const deferralCountedTo415 = Math.min(employee, IRS_LIMITS_2026.electiveDeferral)
  const roomUnder415 = Math.max(0, IRS_LIMITS_2026.totalAdditions - deferralCountedTo415)

  return { employee, employer: Math.min(uncappedMatch, roomUnder415) }
}

/**
 * Year-by-year projection from today until retirement.
 * Contributions are assumed to land at the end of each year, after that year's growth.
 */
export function projectAccumulation(inputs: PlanInputs): YearProjection[] {
  const years = Math.max(0, inputs.retirementAge - inputs.currentAge)
  const rows: YearProjection[] = []

  let balance = inputs.currentBalance
  let salary = inputs.annualSalary
  let totalEmployee = 0
  let totalEmployer = 0

  for (let i = 0; i < years; i++) {
    const age = inputs.currentAge + i
    const { employee, employer } = annualContributions(salary, age, inputs)

    balance = balance * (1 + inputs.annualReturn) + employee + employer
    totalEmployee += employee
    totalEmployer += employer

    rows.push({
      age: age + 1,
      yearsFromNow: i + 1,
      salary,
      employeeContribution: employee,
      employerMatch: employer,
      balance,
      realBalance: toRealDollars(balance, inputs.inflationRate, i + 1),
      totalEmployeeContributions: totalEmployee,
      totalEmployerMatch: totalEmployer,
      totalGrowth: balance - inputs.currentBalance - totalEmployee - totalEmployer,
    })

    salary *= 1 + inputs.salaryGrowthRate
  }

  return rows
}

export interface TaxTreatmentResult {
  label: 'Traditional' | 'Roth'
  /** Value at retirement after paying any taxes owed, in today's dollars. */
  afterTaxValueReal: number
  /** Sustainable after-tax yearly income in retirement, in today's dollars. */
  annualIncomeReal: number
}

export interface TaxComparison {
  traditional: TaxTreatmentResult
  roth: TaxTreatmentResult
  /** Positive when Roth leaves more after-tax money. */
  rothAdvantageReal: number
}

export const LONG_TERM_CAPITAL_GAINS_RATE = 0.15

/**
 * Compares putting the same employee deferral into a traditional (pre-tax) or Roth
 * (after-tax) 401(k). For a fair comparison, the traditional saver invests the tax
 * they saved each year in a taxable brokerage account; only that account's gains are
 * taxed, at the long-term capital gains rate. Employer match is pre-tax in both cases.
 */
export function compareTaxTreatment(
  inputs: PlanInputs,
  capitalGainsRate: number = LONG_TERM_CAPITAL_GAINS_RATE,
): TaxComparison {
  const years = Math.max(0, inputs.retirementAge - inputs.currentAge)
  const growth = 1 + inputs.annualReturn

  // Track the starting balance, employee money, employer money and the side account separately.
  let startingBucket = inputs.currentBalance
  let employeeBucket = 0
  let employerBucket = 0
  let sideAccount = 0
  let sideAccountBasis = 0
  let salary = inputs.annualSalary

  for (let i = 0; i < years; i++) {
    const { employee, employer } = annualContributions(salary, inputs.currentAge + i, inputs)
    const taxSaved = employee * inputs.currentTaxRate

    startingBucket *= growth
    employeeBucket = employeeBucket * growth + employee
    employerBucket = employerBucket * growth + employer
    sideAccount = sideAccount * growth + taxSaved
    sideAccountBasis += taxSaved

    salary *= 1 + inputs.salaryGrowthRate
  }

  const keepAfterTax = 1 - inputs.retirementTaxRate
  // Existing savings are treated as pre-tax money in both scenarios.
  const preTaxCommon = (startingBucket + employerBucket) * keepAfterTax

  const sideGains = Math.max(0, sideAccount - sideAccountBasis)
  const sideAfterTax = sideAccount - sideGains * capitalGainsRate

  const traditionalNominal = preTaxCommon + employeeBucket * keepAfterTax + sideAfterTax
  const rothNominal = preTaxCommon + employeeBucket

  const retirementYears = Math.max(0, inputs.lifeExpectancy - inputs.retirementAge)
  const payoutRate = realRate(inputs.retirementReturn, inputs.inflationRate)

  const describe = (label: TaxTreatmentResult['label'], nominal: number): TaxTreatmentResult => {
    const afterTaxValueReal = toRealDollars(nominal, inputs.inflationRate, years)
    return {
      label,
      afterTaxValueReal,
      annualIncomeReal: annuityPayment(afterTaxValueReal, payoutRate, retirementYears),
    }
  }

  // Both savers give up the same deferral from their paycheck, so out-of-pocket cost matches.
  const traditional = describe('Traditional', traditionalNominal)
  const roth = describe('Roth', rothNominal)

  return {
    traditional,
    roth,
    rothAdvantageReal: roth.afterTaxValueReal - traditional.afterTaxValueReal,
  }
}

export interface PlanSummary {
  balanceAtRetirement: number
  balanceAtRetirementReal: number
  totalEmployeeContributions: number
  totalEmployerMatch: number
  totalGrowth: number
  /** Pre-tax yearly income in today's dollars that the balance can sustain. */
  annualIncomeReal: number
  /** Income as a share of final-year salary converted to today's dollars. */
  replacementRatio: number
}

export function summarizePlan(inputs: PlanInputs, rows: YearProjection[]): PlanSummary {
  const last = rows.at(-1)
  const years = rows.length
  const balance = last?.balance ?? inputs.currentBalance
  const balanceReal = last?.realBalance ?? inputs.currentBalance

  const retirementYears = Math.max(0, inputs.lifeExpectancy - inputs.retirementAge)
  const annualIncomeReal = annuityPayment(
    balanceReal,
    realRate(inputs.retirementReturn, inputs.inflationRate),
    retirementYears,
  )
  const finalSalaryReal = last
    ? toRealDollars(last.salary, inputs.inflationRate, years)
    : inputs.annualSalary

  return {
    balanceAtRetirement: balance,
    balanceAtRetirementReal: balanceReal,
    totalEmployeeContributions: last?.totalEmployeeContributions ?? 0,
    totalEmployerMatch: last?.totalEmployerMatch ?? 0,
    totalGrowth: last?.totalGrowth ?? 0,
    annualIncomeReal,
    replacementRatio: finalSalaryReal > 0 ? annualIncomeReal / finalSalaryReal : 0,
  }
}

export const DEFAULT_INPUTS: PlanInputs = {
  currentAge: 25,
  retirementAge: 65,
  lifeExpectancy: 90,
  annualSalary: 75_000,
  salaryGrowthRate: 0.03,
  contributionRate: 0.1,
  employerMatchRate: 0.5,
  employerMatchCap: 0.06,
  currentBalance: 5_000,
  annualReturn: 0.07,
  retirementReturn: 0.05,
  inflationRate: 0.025,
  currentTaxRate: 0.22,
  retirementTaxRate: 0.12,
}
