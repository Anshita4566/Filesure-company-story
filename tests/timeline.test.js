import { describe, expect, it } from 'vitest'
import filings from '../src/data/filings.json'
import { buildStory } from '../src/lib/buildStory.js'
import { buildTimeline } from '../src/lib/timeline.js'

const timeline = buildTimeline(buildStory(filings, '2026-12-30'))
const year = (fy) => timeline.find((y) => y.financialYear === fy)
const event = (id) => timeline.flatMap((y) => y.events).find((e) => e.id === id)

describe('timeline', () => {
  it('lists each of the 18 unique filings once, over 10 years', () => {
    expect(timeline).toHaveLength(10)
    expect(timeline.flatMap((y) => y.events)).toHaveLength(18)
  })

  it('shows director changes in the year with no accounts', () => {
    expect(year('2020-21').hasAccounts).toBe(false)
    expect(year('2020-21').events.map((e) => e.id)).toEqual(['S1130', 'S1131'])
  })

  it('flags both loan records and keeps their dates', () => {
    expect(event('S1190')).toMatchObject({ date: '2019-06-30', flags: ['Loan dates are suspicious'] })
    expect(event('S1102').flags).toContain('Loan dates are suspicious')
  })

  it('shows both revision versions', () => {
    expect(event('S1166').flags).toEqual(['Replaced by S1171'])
    expect(event('S1171').flags).toEqual(['Revised version, used in figures'])
  })

  it('keeps an empty year visible', () => {
    expect(year('2025-26').events).toEqual([])
  })
})
