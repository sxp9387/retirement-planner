import type { PlanInputs } from './retirement'

export type InputErrors = Partial<Record<keyof PlanInputs, string>>

type Range = { min: number; max: number; label: string }

const RANGES: Record<keyof PlanInputs, Range> = {
  currentAge: { min: 16, max: 80, label: 'Current age' },
  retirementAge: { min: 40, max: 85, label: 'Retirement age' },
  lifeExpectancy: { min: 50, max: 110, label: 'Plan until age' },
  annualSalary: { min: 0, max: 10_000_000, label: 'Salary' },
  salaryGrowthRate: { min: -0.1, max: 0.2, label: 'Raise per year' },
  contributionRate: { min: 0, max: 1, label: 'Your contribution' },
  employerMatchRate: { min: 0, max: 2, label: 'Employer match' },
  employerMatchCap: { min: 0, max: 1, label: 'Match up to' },
  currentBalance: { min: 0, max: 100_000_000, label: 'Current balance' },
  annualReturn: { min: -0.1, max: 0.2, label: 'Return before retirement' },
  retirementReturn: { min: -0.1, max: 0.2, label: 'Return in retirement' },
  inflationRate: { min: 0, max: 0.15, label: 'Inflation' },
  currentTaxRate: { min: 0, max: 0.6, label: 'Tax rate today' },
  retirementTaxRate: { min: 0, max: 0.6, label: 'Tax rate in retirement' },
}

const isPercentField = (field: keyof PlanInputs) =>
  field.endsWith('Rate') || field.endsWith('Return') || field === 'employerMatchCap'

function describeRange(field: keyof PlanInputs, { min, max }: Range): string {
  if (isPercentField(field)) return `${Math.round(min * 100)}% and ${Math.round(max * 100)}%`
  return `${min.toLocaleString('en-US')} and ${max.toLocaleString('en-US')}`
}

export function validateInputs(inputs: PlanInputs): InputErrors {
  const errors: InputErrors = {}

  for (const field of Object.keys(RANGES) as (keyof PlanInputs)[]) {
    const value = inputs[field]
    const range = RANGES[field]
    if (!Number.isFinite(value)) {
      errors[field] = `${range.label} is required.`
    } else if (value < range.min || value > range.max) {
      errors[field] = `${range.label} must be between ${describeRange(field, range)}.`
    }
  }

  if (!errors.retirementAge && inputs.retirementAge <= inputs.currentAge) {
    errors.retirementAge = 'Retirement age must be after your current age.'
  }
  if (!errors.lifeExpectancy && inputs.lifeExpectancy <= inputs.retirementAge) {
    errors.lifeExpectancy = 'Plan until an age after you retire.'
  }

  return errors
}
