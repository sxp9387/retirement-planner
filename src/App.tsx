import { Suspense, lazy, useMemo, useState } from 'react'
import { InputPanel } from './components/InputPanel'
import { ProjectionTable } from './components/ProjectionTable'
import { SummaryTiles } from './components/SummaryTiles'
import { TaxComparison } from './components/TaxComparison'
import {
  DEFAULT_INPUTS,
  compareTaxTreatment,
  projectAccumulation,
  summarizePlan,
  type PlanInputs,
} from './lib/retirement'
import { validateInputs } from './lib/validation'

// Recharts is most of the bundle, so load it after the first paint.
const GrowthChart = lazy(() => import('./components/GrowthChart').then((m) => ({ default: m.GrowthChart })))

export default function App() {
  const [inputs, setInputs] = useState<PlanInputs>(DEFAULT_INPUTS)
  const [showRealDollars, setShowRealDollars] = useState(true)
  // Bumping this remounts the form so every field shows the reset values.
  const [formVersion, setFormVersion] = useState(0)

  const errors = useMemo(() => validateInputs(inputs), [inputs])
  const isValid = Object.keys(errors).length === 0

  const results = useMemo(() => {
    if (!isValid) return null
    const rows = projectAccumulation(inputs)
    return { rows, summary: summarizePlan(inputs, rows), comparison: compareTaxTreatment(inputs) }
  }, [inputs, isValid])

  return (
    <div className="viz-root app">
      <header className="app__header">
        <h1>401(k) Retirement Planner</h1>
        <p>See how contributions, employer match, compound growth, and taxes add up by the time you retire.</p>
      </header>

      <main className="layout">
        <InputPanel
          key={formVersion}
          inputs={inputs}
          errors={errors}
          onChange={(field, value) => setInputs((current) => ({ ...current, [field]: value }))}
          onReset={() => {
            setInputs(DEFAULT_INPUTS)
            setFormVersion((version) => version + 1)
          }}
        />

        <div className="results">
          {results ? (
            <>
              <SummaryTiles summary={results.summary} retirementAge={inputs.retirementAge} />

              <section className="card" aria-labelledby="growth-title">
                <div className="card__header">
                  <div>
                    <h2 id="growth-title">How your balance builds</h2>
                    <p className="card__subtitle">
                      {showRealDollars ? "In today's dollars" : 'In future (nominal) dollars'}
                    </p>
                  </div>
                  <div className="segmented" role="group" aria-label="Dollar basis">
                    <button type="button" aria-pressed={showRealDollars} onClick={() => setShowRealDollars(true)}>
                      Today's $
                    </button>
                    <button type="button" aria-pressed={!showRealDollars} onClick={() => setShowRealDollars(false)}>
                      Future $
                    </button>
                  </div>
                </div>
                <Suspense fallback={<div className="chart-placeholder">Loading chart...</div>}>
                  <GrowthChart
                    rows={results.rows}
                    startingBalance={inputs.currentBalance}
                    inflationRate={inputs.inflationRate}
                    showRealDollars={showRealDollars}
                  />
                </Suspense>
              </section>

              <TaxComparison comparison={results.comparison} />
              <ProjectionTable rows={results.rows} />
            </>
          ) : (
            <div className="card notice" role="status">
              Fix the highlighted fields to see your projection.
            </div>
          )}

          <p className="disclaimer">
            Educational estimate only, not financial advice. Returns are shown as a steady average; real markets vary
            year to year. Uses 2026 IRS contribution limits.
          </p>
        </div>
      </main>
    </div>
  )
}
