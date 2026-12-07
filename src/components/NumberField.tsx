import { useId, useState } from 'react'

export type FieldUnit = 'currency' | 'percent' | 'years'

interface NumberFieldProps {
  label: string
  value: number
  unit: FieldUnit
  onChange: (value: number) => void
  step?: number
  hint?: string
  error?: string
}

// Percent fields are stored as decimals (0.07) but typed as whole numbers (7).
const toDisplay = (value: number, unit: FieldUnit) =>
  Number.isFinite(value) ? String(unit === 'percent' ? Math.round(value * 10_000) / 100 : value) : ''

const fromDisplay = (text: string, unit: FieldUnit) => {
  if (text.trim() === '') return Number.NaN
  const parsed = Number(text)
  return unit === 'percent' ? parsed / 100 : parsed
}

const SUFFIX: Record<FieldUnit, string> = { currency: '', percent: '%', years: 'yrs' }

export function NumberField({ label, value, unit, onChange, step, hint, error }: NumberFieldProps) {
  const id = useId()
  const [text, setText] = useState(() => toDisplay(value, unit))
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')

  return (
    <div className={`field${error ? ' field--invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field__control">
        {unit === 'currency' && <span className="field__affix">$</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step ?? (unit === 'currency' ? 1000 : 1)}
          value={text}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          onChange={(event) => {
            setText(event.target.value)
            onChange(fromDisplay(event.target.value, unit))
          }}
          onBlur={() => setText(toDisplay(value, unit))}
        />
        {SUFFIX[unit] && <span className="field__affix">{SUFFIX[unit]}</span>}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
