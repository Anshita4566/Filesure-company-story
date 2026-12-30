import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import filings from '../src/data/filings.json'
import { normaliseAmount, normaliseDate, normaliseFilings } from '../src/lib/normalise.js'

const FILE = new URL('../src/data/filings.json', import.meta.url)
const { records } = normaliseFilings(filings)
const byId = (id) => records.filter((r) => r.id === id)

describe('money conversion', () => {
  it.each([
    [1840000, 'rupees', 1840000],
    [-310000, 'rupees', -310000],
    [96.4, 'lakhs', 9640000],
    [6.38, 'crores', 63800000],
    [0, 'lakhs', 0],
  ])('converts %s %s', (value, unit, inr) => {
    expect(normaliseAmount(value, unit)).toMatchObject({
      inr, originalAmount: value, originalUnit: unit, issue: null,
    })
  })

  it.each([
    [null, 'lakhs', 'missing_amount'],
    [undefined, 'lakhs', 'missing_amount'],
    ['', 'lakhs', 'missing_amount'],
    ['8.91', 'lakhs', 'invalid_amount'],
    [NaN, 'lakhs', 'invalid_amount'],
    [5, undefined, 'missing_unit'],
    [5, 'millions', 'unknown_unit'],
    [5, 'toString', 'unknown_unit'],
  ])('gives null, not zero, for %s %s', (value, unit, issue) => {
    expect(normaliseAmount(value, unit)).toMatchObject({ inr: null, issue })
  })
})

describe('dates', () => {
  it('accepts both formats and keeps the original', () => {
    expect(normaliseDate('2019-10-29')).toMatchObject({ iso: '2019-10-29', original: '2019-10-29' })
    expect(normaliseDate('29/10/2019')).toMatchObject({ iso: '2019-10-29', original: '29/10/2019' })
  })

  it.each(['31/02/2020', '2021-02-29', '2020-13-01', '10-29-2019', '1/2/2020', 'soon', 20200101])(
    'does not guess %s',
    (value) => {
      expect(normaliseDate(value)).toMatchObject({ iso: null, original: value, issue: 'invalid_date' })
    },
  )

  it('accepts a leap day', () => {
    expect(normaliseDate('29/02/2020').iso).toBe('2020-02-29')
  })

  it.each([null, undefined, ''])('reports a missing date (%s)', (value) => {
    expect(normaliseDate(value)).toMatchObject({ iso: null, issue: 'missing_date' })
  })
})

describe('the real filing file', () => {
  it('keeps all 19 records, including both S1081 copies', () => {
    expect(records).toHaveLength(19)
    expect(byId('S1081').map((r) => r.filed.iso)).toEqual(['2019-10-29', '2019-10-29'])
    expect(records.map((r) => r.id)).toEqual(filings.filings.map((r) => r.id))
  })

  it('has no conversion issues', () => {
    expect(records.flatMap((r) => r.issues)).toEqual([])
  })

  it('keeps S1239 in lakhs', () => {
    const [{ amounts }] = byId('S1239')
    expect(amounts.revenue).toMatchObject({ inr: 891000, originalAmount: 8.91, originalUnit: 'lakhs' })
    expect(amounts.profit).toMatchObject({ inr: 77000, originalAmount: 0.77, originalUnit: 'lakhs' })
  })

  it('preserves every original record', () => {
    expect(records.map((r) => r.raw)).toEqual(filings.filings)
  })
})

describe('safety', () => {
  it('does not modify the input or the JSON file', () => {
    const textBefore = readFileSync(FILE, 'utf8')
    const input = JSON.parse(textBefore)
    const result = normaliseFilings(input)
    result.records[0].raw.directors.push('Changed')

    expect(input).toEqual(JSON.parse(textBefore))
    expect(readFileSync(FILE, 'utf8')).toBe(textBefore)
  })

  it('shows a missing accounts value as null', () => {
    const [record] = normaliseFilings({ filings: [{ form: 'Accounts', unit: 'lakhs' }] }).records
    expect(record.amounts.revenue.inr).toBeNull()
    expect(record.amounts.profit.inr).toBeNull()
  })

  it.each([null, undefined, {}, { filings: 'x' }])('handles bad input %s', (input) => {
    expect(normaliseFilings(input)).toMatchObject({ records: [], issues: ['invalid_input'] })
  })

  it('handles a record that is not an object', () => {
    expect(normaliseFilings({ filings: [null] }).records[0].issues).toEqual(['invalid_record'])
  })
})