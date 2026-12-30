import { describe, expect, it } from 'vitest'
import filings from '../src/data/filings.json'
import { runChecks } from '../src/lib/checks.js'
import { dedupeRecords } from '../src/lib/dedupe.js'
import { normaliseFilings } from '../src/lib/normalise.js'
import { applyRevisions } from '../src/lib/revisions.js'

const run = (list, options = { asOf: '2026-12-30' }) => {
  const { unique, duplicates, conflicts } = dedupeRecords(normaliseFilings({ filings: list }).records)
  const { years, unassigned } = applyRevisions(unique)
  return runChecks({ records: unique, duplicates, conflicts, years, unassigned }, options)
}
const accounts = (start, revenue) => ({
  id: `A${start}`, form: 'Accounts', filed: `${start + 1}-10-01`,
  financial_year: `${start}-${String(start + 1).slice(-2)}`, unit: 'lakhs', revenue, profit: 1,
})

describe('the real filing file', () => {
  const issues = run(filings.filings)
  const find = (code) => issues.filter((i) => i.code === code)

  it('flags the loan sequence without changing dates', () => {
    expect(find('loan_sequence')).toHaveLength(1)
    expect(find('loan_sequence')[0].sourceIds).toEqual(['S1102', 'S1190'])
    expect(find('loan_sequence')[0].detail).toContain('2019-06-30')
  })

  it('flags only S1239 as unusual and keeps the hypothesis separate', () => {
    const [movement, ...rest] = find('unusual_movement')
    expect(rest).toEqual([])
    expect(movement.sourceIds).toEqual(['S1239'])
    expect(movement.unverifiedHypothesis.revenueInr).toBe(89100000)
  })

  it('reports FY2020-21 as a gap and FY2025-26 as not in the file', () => {
    expect(find('missing_accounts').map((i) => i.title)).toEqual(['No accounts for FY2020-21'])
    expect(find('accounts_not_in_file').map((i) => i.title)).toEqual(['FY2025-26 is not in this file'])
  })

  it('lists the six years without an annual return', () => {
    expect(find('missing_returns')[0].detail).toBe(
      'None for FY2018-19, FY2019-20, FY2020-21, FY2021-22, FY2023-24, FY2024-25.',
    )
  })

  it('reports the duplicate, revision, date format and late filing', () => {
    expect(find('duplicate')[0].sourceIds).toEqual(['S1081'])
    expect(find('revised_accounts')[0].sourceIds).toEqual(['S1166', 'S1171'])
    expect(find('date_format')[0].sourceIds).toEqual(['S1081'])
    expect(find('late_filing')[0].sourceIds).toEqual(['S1129'])
  })

  it('puts high severity first', () => {
    expect(issues[0].severity).toBe('high')
    expect(issues.at(-1).severity).toBe('info')
  })
})

describe('edge cases', () => {
  const codes = (list, options) => run(list, options).map((i) => i.code)

  it('does not flag steady fast growth', () => {
    expect(codes([accounts(2016, 1), accounts(2017, 5), accounts(2018, 20)])).not.toContain('unusual_movement')
  })

  it('does not call a year missing before it is due', () => {
    expect(codes([accounts(2024, 5)], { asOf: '2026-10-31' })).not.toContain('accounts_not_in_file')
    expect(codes([accounts(2024, 5)], { asOf: '2026-11-01' })).toContain('accounts_not_in_file')
  })

  it('accepts a loan repaid after registration', () => {
    const loan = { id: 'L1', form: 'Loan registered', filed: '2020-01-01', lender: 'B', amount_inr: 5 }
    const repaid = { ...loan, id: 'L2', form: 'Loan repaid', filed: '2021-01-01' }
    expect(codes([loan, repaid])).not.toContain('loan_sequence')
    expect(codes([repaid])).toContain('loan_sequence')
  })

  it('handles an empty file', () => {
    expect(run([])).toEqual([])
  })
})