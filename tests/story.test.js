import { expect, it } from 'vitest'
import filings from '../src/data/filings.json'
import { buildStory } from '../src/lib/buildStory.js'

it('keeps every original record for the audit trail', () => {
  expect(buildStory(filings, '2026-12-30').originals).toEqual(filings.filings)
})
