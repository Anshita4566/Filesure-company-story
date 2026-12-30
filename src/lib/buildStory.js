// Runs the whole pipeline once, so screens only have to display results.
import { runChecks } from './checks.js'
import { dedupeRecords } from './dedupe.js'
import { buildInsights } from './insights.js'
import { calculateMetrics } from './metrics.js'
import { normaliseFilings } from './normalise.js'
import { applyRevisions } from './revisions.js'

export function buildStory(rawData, asOf) {
  const { company, note, records: all } = normaliseFilings(rawData)
  const { unique: records, duplicates, conflicts } = dedupeRecords(all)
  const { years, unassigned } = applyRevisions(records)
  const issues = runChecks({ records, duplicates, conflicts, years, unassigned }, { asOf })
  const series = calculateMetrics({ years, issues, records })
  const insights = buildInsights({ series, records, issues })
  const notInFile = issues
    .filter((i) => i.code === 'accounts_not_in_file')
    .map((i) => i.title.match(/\d{4}-\d{2}/)[0])

  const originals = all.map((r) => r.raw)

  return { company, note, originals, records, duplicates, years, issues, series, insights, notInFile }
}
