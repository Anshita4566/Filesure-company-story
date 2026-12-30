
const number = (value) => value.toLocaleString('en-IN', { maximumFractionDigits: 2 })

export function formatINR(value) {
  if (!Number.isFinite(value)) return 'Not available'
  const sign = value < 0 ? '-' : ''
  const size = Math.abs(value)
  if (size >= 10_000_000) return `${sign}₹${number(size / 10_000_000)} crore`
  if (size >= 100_000) return `${sign}₹${number(size / 100_000)} lakh`
  return `${sign}₹${number(size)}`
}

export const formatPercent = (ratio) =>
  Number.isFinite(ratio) ? `${(ratio * 100).toFixed(1)}%` : 'Not available'