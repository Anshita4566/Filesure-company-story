import { describe, expect, it } from 'vitest'
import filings from '../src/data/filings.json'
import { dedupeRecords } from '../src/lib/dedupe.js'
import { normaliseFilings } from '../src/lib/normalise.js'
import { applyRevisions } from '../src/lib/revisions.js'

const run = (list) =>
  applyRevisions(dedupeRecords(normaliseFilings({ filings: list }).records).unique)

const original = {
  id: 'A', form: 'Accounts', filed: '2020-10-01', financial_year: '2019-20',
  unit: 'lakhs', revenue: 10, profit: 1,
}
const revised = { ...original, id: 'B', filed: '2020-12-01', revenue: 12, note: 'Revised' }

describe('the real filing file', () => {
  const { years, unassigned } = run(filings.filings)
  const year = (fy) => years.find((y) => y.financialYear === fy)

  it('gives one entry for each of the 8 years that have accounts', () => {
    expect(years).toHaveLength(8)
    expect(unassigned).toEqual([])
  })

  it('uses S1171 and keeps S1166 for FY2021-22', () => {
    const entry = year('2021-22')
    expect(entry.status).toBe('revised')
    expect(entry.official.id).toBe('S1171')
    expect(entry.superseded.map((r) => r.id)).toEqual(['S1166'])
    expect(entry.sourceIds).toEqual(['S1166', 'S1171'])
    expect(entry.changes).toEqual([
      { field: 'revenue', before: 40290000, after: 41290000, change: 1000000 },
      { field: 'profit', before: 3150000, after: 2980000, change: -170000 },
    ])
  })

  it('does not create an entry, or a zero, for FY2020-21', () => {
    expect(year('2020-21')).toBeUndefined()
  })

  it('leaves S1239 in lakhs', () => {
    expect(year('2023-24').official.amounts.revenue.inr).toBe(891000)
  })
})

describe('edge cases', () => {
  it('works whatever order the versions arrive in', () => {
    expect(run([revised, original]).years[0].official.id).toBe('B')
  })

  it('does not choose between two versions when neither says Revised', () => {
    const [entry] = run([original, { ...revised, note: undefined }]).years
    expect(entry).toMatchObject({ status: 'unresolved', official: null, sourceIds: ['A', 'B'] })
  })

  it('does not choose a revision dated before the original', () => {
    const [entry] = run([original, { ...revised, filed: '2020-09-01' }]).years
    expect(entry.status).toBe('unresolved')
  })

  it('does not fill a missing revised value from the original', () => {
    const [entry] = run([original, { ...revised, revenue: null }]).years
    expect(entry.official.amounts.revenue.inr).toBeNull()
    expect(entry.changes[0]).toMatchObject({ after: null, change: null })
  })

  it('sets aside accounts with no financial year', () => {
    const result = run([{ ...original, financial_year: null }])
    expect(result.years).toEqual([])
    expect(result.unassigned).toHaveLength(1)
  })

  it('handles an empty list', () => {
    expect(applyRevisions()).toEqual({ years: [], unassigned: [] })
  })
})