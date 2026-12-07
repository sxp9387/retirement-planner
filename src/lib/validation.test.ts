import { describe, expect, it } from 'vitest'
import { DEFAULT_INPUTS } from './retirement'
import { validateInputs } from './validation'

describe('validateInputs', () => {
  it('accepts the defaults', () => {
    expect(validateInputs(DEFAULT_INPUTS)).toEqual({})
  })

  it('requires retirement after the current age', () => {
    const errors = validateInputs({ ...DEFAULT_INPUTS, currentAge: 50, retirementAge: 50 })
    expect(errors.retirementAge).toMatch(/after your current age/)
  })

  it('requires the plan to run past retirement', () => {
    const errors = validateInputs({ ...DEFAULT_INPUTS, retirementAge: 70, lifeExpectancy: 68 })
    expect(errors.lifeExpectancy).toBeDefined()
  })

  it('rejects out-of-range percentages with a percent message', () => {
    const errors = validateInputs({ ...DEFAULT_INPUTS, inflationRate: 0.5 })
    expect(errors.inflationRate).toBe('Inflation must be between 0% and 15%.')
  })

  it('flags missing values', () => {
    const errors = validateInputs({ ...DEFAULT_INPUTS, annualSalary: Number.NaN })
    expect(errors.annualSalary).toBe('Salary is required.')
  })
})
