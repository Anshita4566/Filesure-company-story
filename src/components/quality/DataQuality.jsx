import SourceTags from '../shared/SourceTags.jsx'

const SEVERITY = {
  high: ['High', 'border-red-700'],
  medium: ['Medium', 'border-warning'],
  info: ['Info', 'border-slate-400'],
}

const Json = ({ value }) => (
  <pre className="mt-2 overflow-x-auto rounded bg-page p-3 text-xs">{JSON.stringify(value, null, 2)}</pre>
)

export default function DataQuality({ story }) {
  const { issues, duplicates, originals, records } = story
  return (
    <section aria-labelledby="quality-title" className="space-y-6">
      <div>
        <h2 id="quality-title" className="text-xl font-semibold">Data quality report</h2>
        <p className="mt-1 text-sm text-slate-600">
          {originals.length} records received, {records.length} used after removing exact copies.
        </p>
      </div>

      <ul className="space-y-3">
        {issues.map((i, index) => (
          <li key={index} className={`border-l-4 bg-white p-4 text-sm ${SEVERITY[i.severity][1]}`}>
            <h3 className="font-semibold">{SEVERITY[i.severity][0]}: {i.title}</h3>
            <p className="mt-1">{i.detail}</p>
            <p className="mt-1"><span className="font-semibold">How it is handled:</span> {i.handling}</p>
            {i.sourceIds.length > 0 && <SourceTags ids={i.sourceIds} />}
          </li>
        ))}
      </ul>

      <h3 className="font-semibold">Audit trail</h3>
      {duplicates.map((d) => (
        <details key={d.removedIndex} className="rounded bg-white p-4 text-sm">
          <summary className="cursor-pointer font-semibold">
            Removed copy of {d.id} (record {d.removedIndex + 1} in the file)
          </summary>
          <p className="mt-2">
            Kept record {d.keptIndex + 1}.{' '}
            {d.differences.map((x) => `${x.field}: kept ${x.kept}, removed ${x.removed}`).join('; ')}
          </p>
          <Json value={d.removedRecord} />
        </details>
      ))}
      <details className="rounded bg-white p-4 text-sm">
        <summary className="cursor-pointer font-semibold">All {originals.length} original records</summary>
        {originals.map((raw, index) => <Json key={index} value={raw} />)}
      </details>
    </section>
  )
}
