import { describe, expect, it } from 'vitest'
import filings from '../src/data/filings.json'
import { runChecks } from '../src/lib/checks.js'
import { dedupeRecords } from '../src/lib/dedupe.js'
import { formatINR, formatPercent } from '../src/lib/format.js'
import { buildInsights } from '../src/lib/insights.js'
import { calculateMetrics } from '../src/lib/metrics.js'
import { normaliseFilings } from '../src/lib/normalise.js'
import { applyRevisions } from '../src/lib/revisions.js'

const { unique, duplicates, conflicts } = dedupeRecords(normaliseFilings(filings).records)
const { years, unassigned } = applyRevisions(unique)
const data = { records: unique, duplicates, conflicts, years, unassigned }
const issues = runChecks(data)
const series = calculateMetrics({ ...data, issues })
const insights = buildInsights({ series, records: unique, issues })
const get = (id) => insights.find((i) => i.id === id)

describe('formatting', () => {
  it('shows lakh, crore and missing values', () => {
    expect(formatINR(891000)).toBe('₹8.91 lakh')
    expect(formatINR(112460000)).toBe('₹11.25 crore')
    expect(formatINR(-310000)).toBe('-₹3.1 lakh')
    expect(formatINR(0)).toBe('₹0')
    expect(formatINR(null)).toBe('Not available')
    expect(formatPercent(null)).toBe('Not available')
  })
})

describe('insights', () => {
  it('every insight cites filings that exist', () => {
    const ids = new Set(unique.map((r) => r.id))
    expect(insights.length).toBeGreaterThan(0)
    for (const item of insights) {
      expect(item.sourceIds.length).toBeGreaterThan(0)
      expect(item.sourceIds.every((id) => ids.has(id))).toBe(true)
    }
  })

  it('reports the latest year and the losses', () => {
    expect(get('latest').sourceIds).toEqual(['S1266'])
    expect(get('losses').sourceIds).toEqual(['S1014', 'S1129'])
  })

  it('shows S1239 as filed, never as 891 lakh', () => {
    expect(get('unusual_2023-24').text).toContain('₹8.91 lakh')
    expect(insights.map((i) => i.text).join(' ')).not.toMatch(/891 lakh|8\.91 crore/)
  })

  it('keeps the loan unconfirmed', () => {
    expect(get('loan_S1102').text).toContain('unconfirmed')
    expect(get('loan_S1102').sourceIds).toEqual(['S1102', 'S1190'])
  })

  it('lists the current directors', () => {
    expect(get('directors').text).toContain('Meera Joshi and Farah Khan')
  })

  it('returns nothing for no data', () => {
    expect(buildInsights({})).toEqual([])
  })
})