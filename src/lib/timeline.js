// Groups filings by financial year. Accounts and returns go under the year they
// report on; other events go under the year of their filed date.
import { formatINR } from './format.js'
import { financialYearOf } from './metrics.js'

function describe(r) {
  const raw = r.raw
  const money = (field) => formatINR(r.amounts[field]?.inr)
  switch (r.form) {
    case 'Incorporation':
      return `Directors: ${raw.directors?.join(', ') ?? 'not stated'}. Capital: ${money('capital_inr')}.`
    case 'Accounts': return `Revenue: ${money('revenue')}. Profit: ${money('profit')}.`
    case 'Annual return': return `Shareholders: ${raw.shareholders ?? 'not stated'}.`
    case 'Share allotment':
      return `${raw.shares?.toLocaleString('en-IN') ?? 'Unstated'} shares, raising ${money('raised_inr')}.`
    case 'Loan registered':
    case 'Loan repaid': return `${raw.lender ?? 'Lender not stated'}: ${money('amount_inr')}.`
    case 'Director joined':
    case 'Director left': return raw.name ?? 'Name not stated'
    default: return 'No further details.'
  }
}

function flagsFor(record, { years, issues, duplicates }) {
  const flags = []
  const has = (code) => issues.some((i) => i.code === code && i.sourceIds.includes(record.id))
  if (has('loan_sequence')) flags.push('Loan dates are suspicious')
  if (has('unusual_movement')) flags.push('Figure needs checking')
  if (duplicates.some((d) => d.id === record.id)) flags.push('Duplicate copy counted once')

  const year = years.find((y) => y.status === 'revised' && y.sourceIds.includes(record.id))
  if (year) {
    flags.push(year.official.id === record.id
      ? 'Revised version, used in figures'
      : `Replaced by ${year.official.id}`)
  }
  return flags
}

export function buildTimeline(story) {
  const groups = new Map(
    [...story.series.map((r) => r.financialYear), ...story.notInFile].map((fy) => [fy, []]),
  )
  for (const r of story.records) {
    const fy = r.financialYear ?? (r.filed.iso ? financialYearOf(r.filed.iso) : 'Date unknown')
    if (!groups.has(fy)) groups.set(fy, [])
    groups.get(fy).push({
      id: r.id, form: r.form, date: r.filed.iso,
      detail: describe(r), flags: flagsFor(r, story),
    })
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([financialYear, events]) => ({
      financialYear,
      hasAccounts: events.some((e) => e.form === 'Accounts'),
      events: events.sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '')),
    }))
}
