import type { PlanInputs } from '../lib/retirement'
import type { InputErrors } from '../lib/validation'
import { NumberField, type FieldUnit } from './NumberField'

interface InputPanelProps {
  inputs: PlanInputs
  errors: InputErrors
  onChange: (field: keyof PlanInputs, value: number) => void
  onReset: () => void
}

type FieldSpec = { field: keyof PlanInputs; label: string; unit: FieldUnit; step?: number; hint?: string }

const SECTIONS: { title: string; fields: FieldSpec[] }[] = [
  {
    title: 'You',
    fields: [
      { field: 'currentAge', label: 'Current age', unit: 'years' },
      { field: 'retirementAge', label: 'Retirement age', unit: 'years' },
      { field: 'lifeExpectancy', label: 'Plan until age', unit: 'years' },
    ],
  },
  {
    title: 'Salary and savings',
    fields: [
      { field: 'annualSalary', label: 'Salary', unit: 'currency' },
      { field: 'salaryGrowthRate', label: 'Raise per year', unit: 'percent', step: 0.5 },
      { field: 'currentBalance', label: 'Current 401(k) balance', unit: 'currency' },
      {
        field: 'contributionRate',
        label: 'Your contribution',
        unit: 'percent',
        hint: 'Share of salary. Capped at the 2026 IRS limit.',
      },
    ],
  },
  {
    title: 'Employer match',
    fields: [
      {
        field: 'employerMatchRate',
        label: 'Employer match',
        unit: 'percent',
        step: 5,
        hint: '50% means 50 cents per dollar you save.',
      },
      { field: 'employerMatchCap', label: 'Match up to', unit: 'percent', hint: 'Share of salary that gets matched.' },
    ],
  },
  {
    title: 'Markets',
    fields: [
      { field: 'annualReturn', label: 'Return before retirement', unit: 'percent', step: 0.5 },
      { field: 'retirementReturn', label: 'Return in retirement', unit: 'percent', step: 0.5 },
      { field: 'inflationRate', label: 'Inflation', unit: 'percent', step: 0.1 },
    ],
  },
  {
    title: 'Taxes',
    fields: [
      { field: 'currentTaxRate', label: 'Tax rate today', unit: 'percent', hint: 'Your marginal federal + state rate.' },
      { field: 'retirementTaxRate', label: 'Tax rate in retirement', unit: 'percent' },
    ],
  },
]

export function InputPanel({ inputs, errors, onChange, onReset }: InputPanelProps) {
  return (
    <form className="inputs" aria-label="Plan assumptions" onSubmit={(event) => event.preventDefault()}>
      {SECTIONS.map((section) => (
        <fieldset key={section.title}>
          <legend>{section.title}</legend>
          {section.fields.map(({ field, ...spec }) => (
            <NumberField
              key={field}
              {...spec}
              value={inputs[field]}
              error={errors[field]}
              onChange={(value) => onChange(field, value)}
            />
          ))}
        </fieldset>
      ))}
      <button type="button" className="button-secondary" onClick={onReset}>
        Reset to defaults
      </button>
    </form>
  )
}
