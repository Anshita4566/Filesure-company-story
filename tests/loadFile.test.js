import { describe, expect, it } from 'vitest'
import filings from '../src/data/filings.json'
import { buildStory } from '../src/lib/buildStory.js'
import { readFilings } from '../src/lib/loadFile.js'
import { buildTimeline } from '../src/lib/timeline.js'

const read = (value) => readFilings(JSON.stringify(value))

describe('uploaded files', () => {
  it('accepts the sample file in full', () => {
    expect(read(filings)).toMatchObject({ skipped: [], data: { filings: filings.filings } })
  })

  it.each(['', 'not json', '{}', '[]', '{"filings":[]}', '{"filings":[null]}'])('rejects %s', (text) => {
    expect(readFilings(text).error).toBeTruthy()
  })

  it('skips records that used to crash the page', () => {
    const result = read({ filings: [
      filings.filings[0], null,
      { id: 'r', form: 'Annual return', shareholders: 2 },
      { id: 'd', form: 'Incorporation', directors: 'x' },
      { id: 'y', form: 'Accounts', financial_year: '9999-00' },
    ] })
    expect(result.skipped).toHaveLength(4)
    expect(() => buildTimeline(buildStory(result.data, '2026-12-31'))).not.toThrow()
  })

  it('rejects a very long list', () => {
    expect(read({ filings: Array(501).fill(filings.filings[0]) }).error).toMatch('500')
  })
})
