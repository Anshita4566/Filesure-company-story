
import { formatINR, formatPercent } from './format.js'

const insight = (id, title, text, sourceIds) => ({ id, title, text, sourceIds: [...new Set(sourceIds)] })
const list = (items) => new Intl.ListFormat('en', { type: 'conjunction' }).format(items)

const byDate = (records, form) =>
  records.filter((r) => r.form === form).sort((a, b) => (a.filed.iso ?? '').localeCompare(b.filed.iso ?? ''))

function financialInsights(series) {
  const known = series.filter((r) => r.revenue !== null)
  const found = []
  const latest = known.at(-1)
  if (!latest) return found

  const profit =
    latest.profit === null ? 'Profit is not available.'
    : `It reported a ${latest.profit < 0 ? 'loss' : 'profit'} of ${formatINR(Math.abs(latest.profit))}.`
  found.push(insight('latest', 'Latest accounts in this file',
    `In FY${latest.financialYear}, revenue was ${formatINR(latest.revenue)}. ${profit}`, latest.sourceIds))

  const first = known[0]
  if (first !== latest) {
    found.push(insight('long_term', 'Change over time',
      `Filed revenue was ${formatINR(first.revenue)} in FY${first.financialYear} and ${formatINR(latest.revenue)} in FY${latest.financialYear}. The years in between did not all rise.`,
      [...first.sourceIds, ...latest.sourceIds]))
    // Do not claim there were falls unless there were.
    const steady = known.every((r, i) => i === 0 || r.revenue >= known[i - 1].revenue)
    if (steady) found.at(-1).text = found.at(-1).text.replace(' The years in between did not all rise.', '')
  }

  const losses = series.filter((r) => r.profit !== null && r.profit < 0)
  if (losses.length) {
    found.push(insight('losses', 'Loss-making years',
      `A loss was filed for ${list(losses.map((r) => `FY${r.financialYear} (${formatINR(Math.abs(r.profit))})`))}.`,
      losses.flatMap((r) => r.sourceIds)))
  }

  const margins = series.filter((r) => r.margin !== null && !r.flagged)
  if (margins.length > 1) {
    const best = margins.reduce((a, b) => (b.margin > a.margin ? b : a))
    found.push(insight('margin', 'Highest profit margin',
      `Excluding flagged years, the highest margin was ${formatPercent(best.margin)} in FY${best.financialYear}.`,
      margins.flatMap((r) => r.sourceIds)))
  }

  for (const row of series.filter((r) => r.flagged)) {
    const neighbours = series.filter((r) => Math.abs(series.indexOf(r) - series.indexOf(row)) === 1)
    found.push(insight(`unusual_${row.financialYear}`, 'A figure that needs checking',
      `FY${row.financialYear} revenue was filed as ${formatINR(row.revenue)}, far out of line with nearby years. Treat it as unverified.`,
      [row, ...neighbours].flatMap((r) => r.sourceIds)))
  }

  series.forEach((row, i) => {
    if (row.status !== 'missing') return
    // A gap has no filing of its own, so cite the accounts on either side.
    const around = [series[i - 1], series[i + 1]].filter(Boolean)
    found.push(insight(`gap_${row.financialYear}`, 'A missing year',
      `There are no accounts for FY${row.financialYear} in this file, so no figure or growth rate is shown for it.`,
      around.flatMap((r) => r.sourceIds)))
  })
  return found
}

function peopleInsights(records) {
  const found = []
  const start = byDate(records, 'Incorporation')[0]
  const changes = records
    .filter((r) => r.form === 'Director joined' || r.form === 'Director left')
    .sort((a, b) => (a.filed.iso ?? '').localeCompare(b.filed.iso ?? ''))

  if (start && changes.length) {
    const directors = new Set(start.raw.directors ?? [])
    for (const change of changes) {
      if (change.form === 'Director joined') directors.add(change.raw.name)
      else directors.delete(change.raw.name)
    }
    const events = changes.map(
      (r) => `${r.raw.name} ${r.form === 'Director joined' ? 'joined' : 'left'} (filed ${r.filed.iso ?? 'date unknown'})`)
    found.push(insight('directors', 'Director changes',
      `${list(events)}. Based on these filings, the directors are ${list([...directors])}.`,
      [start.id, ...changes.map((r) => r.id)]))
  }

  const returns = records
    .filter((r) => r.form === 'Annual return' && Number.isFinite(r.raw.shareholders))
    .sort((a, b) => a.financialYear.localeCompare(b.financialYear))
  if (returns.length > 1) {
    const [first, last] = [returns[0], returns.at(-1)]
    found.push(insight('shareholders', 'Shareholders',
      `The FY${first.financialYear} return shows ${first.raw.shareholders} shareholders and the FY${last.financialYear} return shows ${last.raw.shareholders}.`,
      [first.id, last.id]))
  }

  for (const r of byDate(records, 'Share allotment')) {
    found.push(insight(`allotment_${r.id}`, 'Share allotment',
      `A filing dated ${r.filed.iso ?? 'unknown'} shows ${r.raw.shares?.toLocaleString('en-IN') ?? 'an unstated number of'} shares allotted, raising ${formatINR(r.amounts.raised_inr?.inr)}.`,
      [r.id]))
  }
  return found
}

function loanInsights(records, issues) {
  const disputed = new Set(issues.filter((i) => i.code === 'loan_sequence').flatMap((i) => i.sourceIds))

  return byDate(records, 'Loan registered').map((r) => {
    const repayments = byDate(records, 'Loan repaid').filter(
      (p) => p.raw.lender === r.raw.lender && p.raw.amount_inr === r.raw.amount_inr)
    const status = disputed.has(r.id) ? 'The repayment sequence is suspicious, so repayment is unconfirmed.'
      : repayments.length ? 'A repayment filing follows.'
      : 'No repayment filing is in this file.'
    return insight(`loan_${r.id}`, 'Loan',
      `A loan of ${formatINR(r.amounts.amount_inr?.inr)} from ${r.raw.lender} was filed on ${r.filed.iso ?? 'an unknown date'}. ${status}`,
      [r.id, ...repayments.map((p) => p.id)])
  })
}

export function buildInsights({ series = [], records = [], issues = [] }) {
  return [...financialInsights(series), ...peopleInsights(records), ...loanInsights(records, issues)]
}