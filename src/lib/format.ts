const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })

export const formatCurrency = (value: number): string => currency.format(value)

/** Short form for axes and tiles: $1.2M, $850K. Values under $10K stay in full. */
export const formatCompactCurrency = (value: number): string =>
  Math.abs(value) < 10_000 ? currency.format(value) : compactCurrency.format(value)

export const formatPercent = (value: number): string => percent.format(value)
