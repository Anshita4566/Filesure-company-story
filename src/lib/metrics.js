// Yearly figures for charts and cards. A value that cannot be calculated is null.

const startYear = (fy) => Number(fy.slice(0, 4))
const fyLabel = (year) => `${year}-${String(year + 1).slice(-2)}`

/** Indian financial year (April to March) of an ISO date. */
export function financialYearOf(iso) {
  const [year, month] = iso.split('-').map(Number)
  return fyLabel(month >= 4 ? year : year - 1)
}

function growthBlock(current, previous) {
  if (!previous) return 'no_previous_year'
  if (current.status !== 'available') return 'current_not_available'
  if (previous.status !== 'available') return 'previous_not_available'
  if (current.flagged) return 'current_flagged'
  if (previous.flagged) return 'previous_flagged'
  if (current.revenue === null) return 'current_not_available'
  if (previous.revenue === null || previous.revenue <= 0) return 'previous_not_available'
  return null
}

export function calculateMetrics({ years = [], issues = [], records = [] }) {
  const valid = years.filter((y) => /^\d{4}-\d{2}$/.test(y.financialYear))
  if (!valid.length) return []

  const byStart = new Map(valid.map((y) => [startYear(y.financialYear), y]))
  const first = Math.min(...byStart.keys())
  const last = Math.max(...byStart.keys())

  const flaggedIds = new Set(
    issues.filter((i) => i.code === 'unusual_movement').flatMap((i) => i.sourceIds),
  )
  const incorporation = records.find((r) => r.form === 'Incorporation' && r.filed.iso)
  const firstPartYear = incorporation ? financialYearOf(incorporation.filed.iso) : null

  const series = []
  for (let year = first; year <= last; year++) {
    const entry = byStart.get(year)
    const official = entry?.official ?? null
    const revenue = official?.amounts.revenue?.inr ?? null
    const profit = official?.amounts.profit?.inr ?? null

    const row = {
      financialYear: fyLabel(year),
      status: !entry ? 'missing' : official ? 'available' : 'unresolved',
      revenue,
      profit,
      margin: revenue > 0 && profit !== null ? profit / revenue : null,
      flagged: flaggedIds.has(official?.id),
      sourceIds: official ? [official.id] : (entry?.sourceIds ?? []),
    }

    // Growth is only ever measured against the year immediately before.
    const previous = series.at(-1)
    const blocked = growthBlock(row, previous)
    row.revenueGrowth = blocked ? null : (revenue - previous.revenue) / previous.revenue
    row.growthUnavailableReason = blocked
    row.growthSourceIds = blocked ? [] : [...previous.sourceIds, ...row.sourceIds]
    // The company may have existed for only part of the base year.
    row.partYearBase = !blocked && previous.financialYear === firstPartYear

    series.push(row)
  }
  return series
}
