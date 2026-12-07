import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import { formatCompactCurrency, formatCurrency } from '../lib/format'
import type { YearProjection } from '../lib/retirement'
import { toRealDollars } from '../lib/finance'

interface GrowthChartProps {
  rows: YearProjection[]
  startingBalance: number
  inflationRate: number
  showRealDollars: boolean
}

const SERIES = [
  { key: 'savings', name: 'Your savings', color: 'var(--series-1)' },
  { key: 'match', name: 'Employer match', color: 'var(--series-2)' },
  { key: 'growth', name: 'Investment growth', color: 'var(--series-3)' },
] as const

// Module-level so Recharts receives the same references on every render.
const CHART_MARGIN = { top: 8, right: 16, bottom: 20, left: 8 }
const TICK_STYLE = { fill: 'var(--text-secondary)', fontSize: 12 }
const X_AXIS_LINE = { stroke: 'var(--axis)' }
const X_AXIS_LABEL = { value: 'Age', position: 'bottom' as const, offset: 4, fill: 'var(--text-secondary)', fontSize: 12 }
const TOOLTIP_CURSOR = { stroke: 'var(--axis)', strokeWidth: 1 }
const ACTIVE_DOT = { r: 4, strokeWidth: 2, stroke: 'var(--surface-1)' }

type ChartPoint = { age: number; savings: number; match: number; growth: number; total: number }

function GrowthTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload as ChartPoint
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__title">Age {label}</p>
      {SERIES.map((series) => (
        <p key={series.key} className="chart-tooltip__row">
          <span className="swatch" style={{ background: series.color }} aria-hidden />
          <span>{series.name}</span>
          <span className="chart-tooltip__value">{formatCurrency(point[series.key])}</span>
        </p>
      ))}
      <p className="chart-tooltip__row chart-tooltip__total">
        <span>Total</span>
        <span className="chart-tooltip__value">{formatCurrency(point.total)}</span>
      </p>
    </div>
  )
}

export function GrowthChart({ rows, startingBalance, inflationRate, showRealDollars }: GrowthChartProps) {
  const data = useMemo<ChartPoint[]>(
    () =>
      rows.map((row) => {
        const adjust = (value: number) =>
          showRealDollars ? toRealDollars(value, inflationRate, row.yearsFromNow) : value
        const savings = adjust(startingBalance + row.totalEmployeeContributions)
        const match = adjust(row.totalEmployerMatch)
        const growth = adjust(row.totalGrowth)
        return { age: row.age, savings, match, growth, total: savings + match + growth }
      }),
    [rows, startingBalance, inflationRate, showRealDollars],
  )

  return (
    <div className="chart" role="img" aria-label="Stacked area chart of 401(k) balance by source over time">
      <ul className="legend" aria-hidden>
        {SERIES.map((series) => (
          <li key={series.key}>
            <span className="swatch" style={{ background: series.color }} />
            {series.name}
          </li>
        ))}
      </ul>
      <ResponsiveContainer width="100%" height={320}>
        <AreaChart data={data} margin={CHART_MARGIN}>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis
            dataKey="age"
            tickLine={false}
            axisLine={X_AXIS_LINE}
            minTickGap={24}
            tick={TICK_STYLE}
            label={X_AXIS_LABEL}
          />
          <YAxis
            tickFormatter={formatCompactCurrency}
            tickLine={false}
            axisLine={false}
            width={64}
            tick={TICK_STYLE}
          />
          <Tooltip content={GrowthTooltip} cursor={TOOLTIP_CURSOR} />
          {SERIES.map((series) => (
            <Area
              key={series.key}
              type="monotone"
              dataKey={series.key}
              name={series.name}
              stackId="balance"
              stroke={series.color}
              strokeWidth={2}
              fill={series.color}
              fillOpacity={0.14}
              activeDot={ACTIVE_DOT}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
