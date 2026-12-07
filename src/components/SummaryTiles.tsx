import { formatCompactCurrency, formatCurrency, formatPercent } from '../lib/format'
import type { PlanSummary } from '../lib/retirement'

interface SummaryTilesProps {
  summary: PlanSummary
  retirementAge: number
}

export function SummaryTiles({ summary, retirementAge }: SummaryTilesProps) {
  return (
    <section className="summary" aria-label="Plan summary">
      <div className="hero">
        <p className="hero__label">Projected balance at {retirementAge}, in today's dollars</p>
        <p className="hero__value" data-testid="hero-balance">
          {formatCurrency(summary.balanceAtRetirementReal)}
        </p>
        <p className="hero__note">{formatCurrency(summary.balanceAtRetirement)} in future dollars</p>
      </div>
      <dl className="tiles">
        <div className="tile">
          <dt>Monthly income in retirement</dt>
          <dd>{formatCurrency(summary.annualIncomeReal / 12)}</dd>
          <p className="tile__note">Before tax, today's dollars</p>
        </div>
        <div className="tile">
          <dt>Income replaced</dt>
          <dd>{formatPercent(summary.replacementRatio)}</dd>
          <p className="tile__note">Of your final salary</p>
        </div>
        <div className="tile">
          <dt>Free money from your employer</dt>
          <dd>{formatCompactCurrency(summary.totalEmployerMatch)}</dd>
          <p className="tile__note">Total match, future dollars</p>
        </div>
      </dl>
    </section>
  )
}
