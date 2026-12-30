

const SEVERITY_ORDER = { high: 0, medium: 1, info: 2 }
const UNUSUAL_RATIO = 10

const startYear = (fy) => {
  const match = /^(\d{4})-\d{2}$/.exec(fy ?? '')
  return match ? Number(match[1]) : null
}
const fyLabel = (year) => `${year}-${String(year + 1).slice(-2)}`
const range = (from, to) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i)

const issue = (code, severity, title, detail, handling, sourceIds = []) =>
  ({ code, severity, title, detail, handling, sourceIds })

function checkRecords({ records, duplicates, conflicts, unassigned }) {
  const found = []

  for (const d of duplicates) {
    found.push(issue('duplicate', 'medium', 'Duplicate filing',
      `${d.id} appears more than once with the same content.`,
      'Counted once. The removed copy stays in the audit trail.', [d.id]))
  }
  for (const c of conflicts) {
    found.push(issue('id_conflict', 'high', 'One ID, different content',
      `${c.id} has versions that disagree.`, 'All versions are kept for review.', [c.id]))
  }
  for (const r of records.filter((r) => r.issues.length)) {
    found.push(issue('invalid_value', 'high', 'Missing or unreadable value',
      r.issues.join(', '), 'Shown as not available, never as zero.', [r.id]))
  }
  for (const r of unassigned) {
    found.push(issue('no_financial_year', 'high', 'Accounts without a financial year',
      `${r.id} does not say which year it covers.`, 'Left out of yearly figures.', [r.id]))
  }

  // Duplicates are included here, so a removed copy's date format is still reported.
  const otherFormat = [...records.map((r) => r.raw), ...duplicates.map((d) => d.removedRecord)]
    .filter((raw) => String(raw?.filed).includes('/'))
  if (otherFormat.length) {
    found.push(issue('date_format', 'info', 'Mixed date formats',
      `${otherFormat.length} record(s) use DD/MM/YYYY.`,
      'Converted to YYYY-MM-DD. The original text is preserved.', otherFormat.map((r) => r.id)))
  }

  const accounts = records.filter((r) => r.form === 'Accounts')
  const units = [...new Set(accounts.map((r) => r.raw.unit).filter(Boolean))]
  if (units.length > 1) {
    found.push(issue('mixed_units', 'info', 'Mixed money units',
      `Accounts use ${units.join(', ')}.`,
      'Converted to rupees using each filing’s stated unit.', accounts.map((r) => r.id)))
  }

  // IDs such as S1129 are compared by their number.
  const ordered = records
    .filter((r) => r.filed.iso && /\d+/.test(r.id ?? ''))
    .sort((a, b) => Number(a.id.match(/\d+/)[0]) - Number(b.id.match(/\d+/)[0]))
  const outOfOrder = ordered.filter((r, i) => i > 0 && r.filed.iso < ordered[i - 1].filed.iso)
  if (outOfOrder.length) {
    found.push(issue('id_order', 'info', 'IDs are not in date order',
      `${outOfOrder.length} filing(s) are dated earlier than the ID before them.`,
      'Filed dates are used as written.', outOfOrder.map((r) => r.id)))
  }
  return found
}

function checkYears({ records, years }, asOf) {
  const found = []
  for (const y of years) {
    if (y.status === 'revised') {
      found.push(issue('revised_accounts', 'medium', `Revised accounts for FY${y.financialYear}`,
        `${y.official.id} replaces ${y.superseded.map((r) => r.id).join(', ')}.`,
        'The revision is used. Earlier versions stay visible.', y.sourceIds))
    }
    if (y.status === 'unresolved') {
      found.push(issue('unresolved_versions', 'high', `Conflicting accounts for FY${y.financialYear}`,
        'The official version cannot be determined.', 'No figure is chosen.', y.sourceIds))
    }
    // The first version shows when the year was originally filed.
    const first = y.versions[0]
    const start = startYear(y.financialYear)
    if (start !== null && first.filed.iso > `${start + 1}-12-31`) {
      found.push(issue('late_filing', 'info', `Late-looking accounts for FY${y.financialYear}`,
        `Filed on ${first.filed.iso}. This may not be an error.`, 'Used as filed.', [first.id]))
    }
  }

  const accountYears = years.map((y) => startYear(y.financialYear)).filter((y) => y !== null)
  if (!accountYears.length) return found
  const first = Math.min(...accountYears)
  const last = Math.max(...accountYears)

  for (const year of range(first, last).filter((y) => !accountYears.includes(y))) {
    found.push(issue('missing_accounts', 'high', `No accounts for FY${fyLabel(year)}`,
      'There is a gap between years that have accounts.',
      'Shown as a gap, never as zero.'))
  }

  // A year counts as due once 31 October after its end has passed.
  if (asOf) {
    for (const year of range(last + 1, Number(asOf.slice(0, 4)) - 1)) {
      if (asOf <= `${year + 1}-10-31`) continue
      found.push(issue('accounts_not_in_file', 'medium', `FY${fyLabel(year)} is not in this file`,
        'This does not prove that the accounts were never filed.', 'Shown as not available.'))
    }
  }

  const returned = records.filter((r) => r.form === 'Annual return').map((r) => startYear(r.financialYear))
  const missing = range(first, last).filter((y) => !returned.includes(y))
  if (missing.length) {
    found.push(issue('missing_returns', 'medium', 'Annual returns not in this file',
      `None for FY${missing.map(fyLabel).join(', FY')}.`, 'Shareholder counts are not estimated.'))
  }
  return found
}

function checkLoans({ records }) {
  const registered = records.filter((r) => r.form === 'Loan registered')

  return records.filter((r) => r.form === 'Loan repaid').flatMap((repaid) => {
    // Loans are matched by lender and amount; the file has no loan reference.
    const matches = registered.filter(
      (r) => r.raw.lender === repaid.raw.lender && r.raw.amount_inr === repaid.raw.amount_inr,
    )
    if (matches.some((r) => r.filed.iso && repaid.filed.iso && r.filed.iso <= repaid.filed.iso)) return []

    const title = matches.length ? 'Repayment dated before registration' : 'Repayment without a matching loan'
    const dates = matches.map((r) => `${r.id} registered on ${r.filed.iso}`).join(', ')
    return [issue('loan_sequence', 'high', title,
      `${repaid.id} repayment filed on ${repaid.filed.iso}. ${dates}`.trim(),
      'Dates are unchanged. Repayment status is unconfirmed.',
      [...matches.map((r) => r.id), repaid.id])]
  })
}

function checkMovements({ years }) {
  const series = years
    .map((y) => ({ year: y, revenue: y.official?.amounts.revenue?.inr }))
    .filter((p) => p.revenue > 0)
  if (series.length < 3) return []

  return series.flatMap((point, i) => {
    // Compare with the two nearest years: both sides, or two at either end.
    const start = Math.min(Math.max(i - 1, 0), series.length - 3)
    const others = series.slice(start, start + 3).filter((p) => p !== point)
    const low = others.every((p) => p.revenue / point.revenue >= UNUSUAL_RATIO)
    const high = others.every((p) => point.revenue / p.revenue >= UNUSUAL_RATIO)
    if (!low && !high) return []

    const record = point.year.official
    const found = issue('unusual_movement', 'high',
      `Unusual revenue in FY${point.year.financialYear}`,
      `Revenue is at least ${UNUSUAL_RATIO} times ${low ? 'lower' : 'higher'} than in the nearby years.`,
      'The filed value is official. It needs verification against the source.', [record.id])

    // Offered for information only. Nothing else may use it in a calculation.
    if (low && record.raw.unit === 'lakhs') {
      found.unverifiedHypothesis = {
        assumedUnit: 'crores',
        revenueInr: point.revenue * 100,
        profitInr: record.amounts.profit.inr === null ? null : record.amounts.profit.inr * 100,
      }
    }
    return [found]
  })
}

export function runChecks(data, { asOf } = {}) {
  return [
    ...checkRecords(data),
    ...checkYears(data, asOf),
    ...checkLoans(data),
    ...checkMovements(data),
  ].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
}