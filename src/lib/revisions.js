

const isRevision = (record) =>
  String(record.raw?.note ?? '').trim().toLowerCase() === 'revised'


function pickOfficial(versions) {
  if (versions.length === 1) return versions[0]

  const revisions = versions
    .filter((r) => isRevision(r) && r.filed.iso)
    .sort((a, b) => b.filed.iso.localeCompare(a.filed.iso))
  const latest = revisions[0]
  if (!latest) return null

  const isLatest = versions.every(
    (r) => r === latest || (r.filed.iso && r.filed.iso < latest.filed.iso),
  )
  return isLatest ? latest : null
}

function compareAmounts(previous, official) {
  return ['revenue', 'profit'].map((field) => {
    const before = previous.amounts[field]?.inr ?? null
    const after = official.amounts[field]?.inr ?? null
    const change = before === null || after === null ? null : after - before
    return { field, before, after, change }
  })
}

export function applyRevisions(records = []) {
  const byYear = new Map()
  const unassigned = [] // accounts that do not say which year they cover

  for (const record of records) {
    if (record.form !== 'Accounts') continue
    if (!record.financialYear) {
      unassigned.push(record)
      continue
    }
    if (!byYear.has(record.financialYear)) byYear.set(record.financialYear, [])
    byYear.get(record.financialYear).push(record)
  }

  const years = [...byYear.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([financialYear, list]) => {
      const versions = [...list].sort((a, b) =>
        (a.filed.iso ?? '').localeCompare(b.filed.iso ?? ''),
      )
      const official = pickOfficial(versions)
      const superseded = official ? versions.filter((r) => r !== official) : []
      const previous = superseded.at(-1)

      return {
        financialYear,
        status: !official ? 'unresolved' : previous ? 'revised' : 'single',
        official,
        superseded,
        versions,
        changes: previous ? compareAmounts(previous, official) : [],
        sourceIds: versions.map((r) => r.id),
      }
    })

  return { years, unassigned }
}