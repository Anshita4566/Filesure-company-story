// Checks an uploaded file before it reaches the pipeline. Bad records are
// skipped with a reason; nothing is repaired or guessed.
export const MAX_BYTES = 1_000_000
const MAX_RECORDS = 500

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const isText = (v) => typeof v === 'string' && v.trim() !== ''
const optional = (v, test) => v === undefined || v === null || test(v)

function isFinancialYear(v) {
  const match = typeof v === 'string' && /^(\d{4})-(\d{2})$/.exec(v)
  if (!match) return false
  const start = Number(match[1])
  return start >= 1950 && start <= 2100 && Number(match[2]) === (start + 1) % 100
}

function problemWith(r) {
  if (!isObject(r)) return 'is not a record'
  if (!isText(r.id) || !isText(r.form)) return 'has no id or form'
  if (!optional(r.financial_year, isFinancialYear)) return 'has an invalid financial year'
  if (r.form === 'Annual return' && !r.financial_year) return 'has no financial year'
  if (!optional(r.directors, (d) => Array.isArray(d) && d.every(isText))) return 'has an invalid director list'
  if (!optional(r.name, isText) || !optional(r.lender, isText)) return 'has an invalid name'
  if (!optional(r.shares, Number.isFinite) || !optional(r.shareholders, Number.isFinite)) return 'has an invalid count'
  return null
}

export function readFilings(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    return { error: 'This file is not valid JSON.' }
  }
  if (!isObject(data) || !Array.isArray(data.filings)) {
    return { error: 'The file needs a "filings" list.' }
  }
  if (!data.filings.length) return { error: 'The file has no filings, so there is no story to show.' }
  if (data.filings.length > MAX_RECORDS) return { error: `The file has more than ${MAX_RECORDS} filings.` }

  const skipped = []
  const filings = data.filings.filter((record, index) => {
    const problem = problemWith(record)
    if (problem) skipped.push(`Record ${index + 1} ${problem}.`)
    return !problem
  })
  if (!filings.length) return { error: 'No filing in this file could be read.', skipped }

  const company = isText(data.company) ? data.company : null
  const note = isText(data.note) ? data.note : null
  return { data: { company, note, filings }, skipped }
}
