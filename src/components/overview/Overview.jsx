import { formatINR } from '../../lib/format.js'
import SourceTags from '../shared/SourceTags.jsx'
import YearStrip from './YearStrip.jsx'

const FACT_IDS = /^(directors|shareholders|allotment_|loan_)/

export default function Overview({ story }) {
  const { series, records, insights, issues, notInFile } = story
  const latest = series.findLast((r) => r.revenue !== null)
  const incorporation = records.find((r) => r.form === 'Incorporation')
  const serious = issues.filter((i) => i.severity === 'high').length
  const figures = latest && [
    ['Revenue', latest.revenue],
    [latest.profit < 0 ? 'Loss' : 'Profit', latest.profit === null ? null : Math.abs(latest.profit)],
  ]

  return (
    <section aria-labelledby="overview-title" className="space-y-6">
      <h2 id="overview-title" className="text-xl font-semibold">Company overview</h2>
      <YearStrip series={series} notInFile={notInFile} />

      {serious > 0 && (
        <p role="status" className="border-l-4 border-warning bg-white p-4 text-sm">
          {serious} serious data issue{serious > 1 ? 's' : ''} found. Read figures together with their flags.
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-[2fr_3fr]">
        <div className="rounded bg-white p-5">
          {latest ? (
            <>
              <h3 className="font-semibold">Latest accounts, FY{latest.financialYear}</h3>
              <dl className="mt-4 space-y-4">
                {figures.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm text-slate-500">{label}</dt>
                    <dd className="text-3xl font-semibold tabular-nums">{formatINR(value)}</dd>
                  </div>
                ))}
              </dl>
              {latest.flagged && <p className="mt-3 text-sm text-warning">These figures need checking.</p>}
              <SourceTags ids={latest.sourceIds} />
            </>
          ) : (
            <p>No accounts are available in this file.</p>
          )}
          {incorporation && (
            <p className="mt-4 border-t border-slate-200 pt-4 text-sm">
              Incorporation filed on {incorporation.filed.iso ?? 'an unknown date'} ({incorporation.id}).
            </p>
          )}
        </div>

        <ul className="divide-y divide-slate-200 rounded bg-white px-5">
          {insights.filter((i) => FACT_IDS.test(i.id)).map((item) => (
            <li key={item.id} className="py-4">
              <h3 className="font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm">{item.text}</p>
              <SourceTags ids={item.sourceIds} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
