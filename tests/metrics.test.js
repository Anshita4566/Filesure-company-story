import { describe, expect, it } from 'vitest'
import filings from '../src/data/filings.json'
import { runChecks } from '../src/lib/checks.js'
import { dedupeRecords } from '../src/lib/dedupe.js'
import { calculateMetrics } from '../src/lib/metrics.js'
import { normaliseFilings } from '../src/lib/normalise.js'
import { applyRevisions } from '../src/lib/revisions.js'

const run = (list) => {
  const { unique, duplicates, conflicts } = dedupeRecords(normaliseFilings({ filings: list }).records)
  const { years, unassigned } = applyRevisions(unique)
  const data = { records: unique, duplicates, conflicts, years, unassigned }
  return calculateMetrics({ ...data, issues: runChecks(data) })
}

describe('the real filing file', () => {
  const series = run(filings.filings)
  const year = (fy) => series.find((r) => r.financialYear === fy)

  it('has 9 years from 2016-17 to 2024-25', () => {
    expect(series).toHaveLength(9)
  })

  it('shows the gap as null, not zero', () => {
    expect(year('2020-21')).toMatchObject({
      status: 'missing', revenue: null, profit: null, margin: null, revenueGrowth: null,
    })
  })

  it('does not measure growth across the gap', () => {
    expect(year('2021-22')).toMatchObject({
      revenueGrowth: null, growthUnavailableReason: 'previous_not_available',
    })
  })

  it('calculates margin and growth with their sources', () => {
    expect(year('2019-20').margin).toBeCloseTo(-0.114, 3)
    expect(year('2022-23').revenueGrowth).toBeCloseTo(0.545, 3)
    expect(year('2022-23').growthSourceIds).toEqual(['S1171', 'S1204'])
  })

  it('keeps S1239 as filed and leaves it out of growth', () => {
    expect(year('2023-24')).toMatchObject({
      revenue: 891000, profit: 77000, flagged: true,
      revenueGrowth: null, growthUnavailableReason: 'current_flagged',
    })
    expect(year('2024-25')).toMatchObject({
      revenueGrowth: null, growthUnavailableReason: 'previous_flagged',
    })
  })

  it('marks growth from the first part year', () => {
    expect(year('2017-18').partYearBase).toBe(true)
    expect(year('2018-19').partYearBase).toBe(false)
  })
})

describe('edge cases', () => {
  const accounts = (start, revenue) => ({
    id: `A${start}`, form: 'Accounts', filed: `${start + 1}-10-01`,
    financial_year: `${start}-${String(start + 1).slice(-2)}`, unit: 'lakhs', revenue, profit: 0,
  })

  it('gives no growth or margin from zero revenue', () => {
    const [zero, next] = run([accounts(2016, 0), accounts(2017, 5)])
    expect(zero.margin).toBeNull()
    expect(next.revenueGrowth).toBeNull()
  })

  it('keeps zero profit as a real value', () => {
    expect(run([accounts(2016, 5)])[0]).toMatchObject({ profit: 0, margin: 0 })
  })

  it('handles no data', () => {
    expect(calculateMetrics({})).toEqual([])
  })
})