

const INR_PER_UNIT = { rupees: 1, lakhs: 100_000, crores: 10_000_000 }


const MONEY_FIELDS_BY_FORM = {
  Incorporation: ['capital_inr'],
  Accounts: ['revenue', 'profit'],
  'Share allotment': ['raised_inr'],
  'Loan registered': ['amount_inr'],
  'Loan repaid': ['amount_inr'],
}

const DATE_PATTERNS = [
  { format: 'YYYY-MM-DD', regex: /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/ },
  { format: 'DD/MM/YYYY', regex: /^(?<day>\d{2})\/(?<month>\d{2})\/(?<year>\d{4})$/ },
]

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)


function isRealDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function normaliseDate(value) {
  const result = { original: value ?? null, iso: null, format: null, issue: null }

  if (value === undefined || value === null || value === '') {
    return { ...result, issue: 'missing_date' }
  }
  if (typeof value !== 'string') return { ...result, issue: 'invalid_date' }

  for (const { format, regex } of DATE_PATTERNS) {
    const parts = value.match(regex)?.groups
    if (!parts) continue

    const { year, month, day } = parts
    if (!isRealDate(Number(year), Number(month), Number(day))) break
    return { ...result, iso: `${year}-${month}-${day}`, format }
  }
  return { ...result, issue: 'invalid_date' }
}

export function normaliseAmount(value, unit) {
  const result = {
    inr: null,
    originalAmount: value ?? null,
    originalUnit: unit ?? null,
    issue: null,
  }

  if (value === undefined || value === null || value === '') {
    return { ...result, issue: 'missing_amount' }
  }
  
  if (!Number.isFinite(value)) return { ...result, issue: 'invalid_amount' }
  if (unit === undefined || unit === null || unit === '') {
    return { ...result, issue: 'missing_unit' }
  }
  if (!Object.hasOwn(INR_PER_UNIT, unit)) return { ...result, issue: 'unknown_unit' }

  
  const inr = Math.round(value * INR_PER_UNIT[unit] * 100) / 100
  return { ...result, inr }
}

export function normaliseRecord(record, sourceIndex) {
  if (!isPlainObject(record)) {
    return {
      sourceIndex, id: null, form: null, financialYear: null,
      filed: normaliseDate(null), amounts: {},
      raw: structuredClone(record), issues: ['invalid_record'],
    }
  }

  const amounts = {}
  for (const field of MONEY_FIELDS_BY_FORM[record.form] ?? []) {
    
    const unit = field.endsWith('_inr') ? 'rupees' : record.unit
    amounts[field] = normaliseAmount(record[field], unit)
  }

  const filed = normaliseDate(record.filed)
  const issues = [
    filed.issue && `filed:${filed.issue}`,
    ...Object.entries(amounts).map(([field, a]) => a.issue && `${field}:${a.issue}`),
  ].filter(Boolean)

  return {
    sourceIndex, 
    id: record.id ?? null,
    form: record.form ?? null,
    financialYear: record.financial_year ?? null,
    filed,
    amounts,
    raw: structuredClone(record), 
    issues,
  }
}

export function normaliseFilings(data) {
  const isValid = isPlainObject(data) && Array.isArray(data.filings)
  return {
    company: data?.company ?? null,
    note: data?.note ?? null,
    records: isValid ? data.filings.map(normaliseRecord) : [],
    issues: isValid ? [] : ['invalid_input'],
  }
}