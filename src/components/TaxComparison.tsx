import { formatCurrency } from '../lib/format'
import type { TaxComparison as TaxComparisonResult } from '../lib/retirement'

interface TaxComparisonProps {
  comparison: TaxComparisonResult
}

/**
 * Two horizontal bars on a shared zero baseline. Plain HTML keeps the labels
 * crisp and lets each bar carry its own accessible description.
 */
export function TaxComparison({ comparison }: TaxComparisonProps) {
  const options = [comparison.traditional, comparison.roth]
  const largest = Math.max(...options.map((option) => option.afterTaxValueReal), 1)
  const difference = Math.abs(comparison.rothAdvantageReal)
  const winner = comparison.rothAdvantageReal >= 0 ? 'Roth' : 'Traditional'
  const isTie = difference < 1

  return (
    <section className="card" aria-labelledby="tax-title">
      <h2 id="tax-title">Roth or traditional?</h2>
      <p className="card__subtitle">After-tax value at retirement, in today's dollars</p>

      <div className="bars" role="list">
        {options.map((option, index) => (
          <div className="bar-row" role="listitem" key={option.label}>
            <span className="bar-row__label">{option.label}</span>
            <div className="bar-row__track">
              <div
                className="bar-row__bar"
                style={{
                  width: `calc((100% - 110px) * ${option.afterTaxValueReal / largest})`,
                  background: `var(--series-${index + 1})`,
                }}
              />
              <span className="bar-row__value">{formatCurrency(option.afterTaxValueReal)}</span>
            </div>
          </div>
        ))}
      </div>

      <p className="verdict" data-testid="tax-verdict">
        {isTie
          ? 'Both options come out about even with these assumptions.'
          : `${winner} comes out ahead by ${formatCurrency(difference)}, or about ${formatCurrency(
              Math.abs(comparison.roth.annualIncomeReal - comparison.traditional.annualIncomeReal) / 12,
            )} more per month in retirement.`}
      </p>
      <p className="card__footnote">
        Assumes the traditional saver invests each year's tax savings in a taxable account, with gains taxed at
        15%. Employer match is pre-tax in both cases.
      </p>
    </section>
  )
}
