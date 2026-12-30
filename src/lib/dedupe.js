
function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value !== null && typeof value === 'object') {
    const entries = Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
    return `{${entries.join(',')}}`
  }
  return JSON.stringify(value) ?? 'undefined'
}


const fingerprint = (record) =>
  stableStringify({ ...record.raw, filed: record.filed.iso ?? record.raw.filed })

function listDifferences(kept, removed) {
  const fields = new Set([...Object.keys(kept.raw), ...Object.keys(removed.raw)])
  return [...fields]
    .filter((f) => stableStringify(kept.raw[f]) !== stableStringify(removed.raw[f]))
    .map((field) => ({ field, kept: kept.raw[field], removed: removed.raw[field] }))
}


function groupBy(records, getKey) {
  const groups = new Map()
  for (const record of records) {
    const key = getKey(record)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(record)
  }
  return [...groups.values()]
}

export function dedupeRecords(records = []) {
  const unique = []
  const duplicates = [] 
  const conflicts = [] 

  
  for (const group of groupBy(records, (r) => r.id ?? r)) {
    const versions = groupBy(group, fingerprint)

    for (const copies of versions) {
      
      const kept = copies.find((r) => r.filed.format === 'YYYY-MM-DD') ?? copies[0]
      unique.push(kept)

      for (const removed of copies) {
        if (removed === kept) continue
        duplicates.push({
          id: kept.id,
          keptIndex: kept.sourceIndex,
          removedIndex: removed.sourceIndex,
          differences: listDifferences(kept, removed),
          removedRecord: structuredClone(removed.raw),
        })
      }
    }

    if (versions.length > 1) {
      conflicts.push({ id: group[0].id, sourceIndexes: group.map((r) => r.sourceIndex) })
    }
  }

  unique.sort((a, b) => a.sourceIndex - b.sourceIndex)
  return { unique, duplicates, conflicts }
}