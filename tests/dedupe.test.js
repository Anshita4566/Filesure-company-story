import { describe, expect, it } from 'vitest'
import filings from '../src/data/filings.json'
import { dedupeRecords } from '../src/lib/dedupe.js'
import { normaliseFilings } from '../src/lib/normalise.js'

const run = (list) => dedupeRecords(normaliseFilings({ filings: list }).records)
const base = { id: 'T1', form: 'Accounts', filed: '2020-01-05', unit: 'lakhs', revenue: 1, profit: 1 }

describe('the real filing file', () => {
  const result = run(filings.filings)

  it('turns 19 records into 18 with no conflicts', () => {
    expect(result.unique).toHaveLength(18)
    expect(result.duplicates).toHaveLength(1)
    expect(result.conflicts).toEqual([])
  })

  it('explains the S1081 removal', () => {
    expect(result.duplicates[0]).toMatchObject({
      id: 'S1081',
      differences: [{ field: 'filed', kept: '2019-10-29', removed: '29/10/2019' }],
    })
  })

  it('keeps both versions of the revised accounts', () => {
    expect(result.unique.map((r) => r.id)).toEqual(expect.arrayContaining(['S1166', 'S1171']))
  })
})

describe('edge cases', () => {
  it('ignores key order', () => {
    const reordered = Object.fromEntries(Object.entries(base).reverse())
    expect(run([base, reordered]).unique).toHaveLength(1)
  })

  it('keeps and flags the same ID with different values', () => {
    const result = run([base, { ...base, revenue: 2 }])
    expect(result.unique).toHaveLength(2)
    expect(result.conflicts).toEqual([{ id: 'T1', sourceIndexes: [0, 1] }])
  })

  it('does not treat different invalid dates as the same', () => {
    const result = run([{ ...base, filed: 'soon' }, { ...base, filed: 'later' }])
    expect(result.unique).toHaveLength(2)
  })

  it('does not merge different IDs or records without an ID', () => {
    const noId = { ...base }
    delete noId.id
    expect(run([base, { ...base, id: 'T2' }]).unique).toHaveLength(2)
    expect(run([noId, noId]).unique).toHaveLength(2)
  })

  it('leaves its input unchanged', () => {
    const { records } = normaliseFilings(filings)
    const before = structuredClone(records)
    dedupeRecords(records)
    expect(records).toEqual(before)
  })

  it('handles an empty list', () => {
    expect(dedupeRecords()).toEqual({ unique: [], duplicates: [], conflicts: [] })
  })
})