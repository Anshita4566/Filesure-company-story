import { formatINR, formatPercent } from '../../lib/format.js'
import YearlyChart from './YearlyChart.jsx'

const REASONS = {
  no_previous_year: 'First year',
  current_not_available: 'No figure',
  previous_not_available: 'No previous year',
  current_flagged: 'Figure flagged',
  previous_flagged: 'Previous year flagged',
}
const HEADINGS = ['Year', 'Revenue', 'Profit', 'Margin', 'Revenue growth', 'Source']

export default function FinancialPerformance({ story }) {
  const { series, notInFile, issues, years } = story
  const rows = [...series, ...notInFile.map((financialYear) => ({
    financialYear, revenue: null, profit: null, margin: null, revenueGrowth: null,
    growthUnavailableReason: 'current_not_available', sourceIds: [],
  }))]
  const unusual = issues.filter((i) => i.code === 'unusual_movement')
  const revised = years.filter((y) => y.status === 'revised')

  return (
    <section aria-labelledby="financial-title" className="space-y-6">
      <h2 id="financial-title" className="text-xl font-semibold">Financial performance</h2>
      <div className="grid gap-6 lg:grid-cols-2">
        <YearlyChart title="Revenue" rows={rows} field="revenue" color="#2457C5" />
        <YearlyChart title="Profit or loss" rows={rows} field="profit" color="#167A5B" />
      </div>
      <p className="text-sm text-slate-600">n/a means no figure is in this file. ⚠ marks a figure that needs checking.</p>

      {unusual.map((i) => (
        <div key={i.sourceIds[0]} className="border-l-4 border-warning bg-white p-4 text-sm">
          <p className="font-semibold">{i.title} ({i.sourceIds.join(', ')})</p>
          <p>{i.detail} {i.handling}</p>
          {i.unverifiedHypothesis && (
            <p className="mt-2 text-slate-600">
              Unverified hypothesis, not official data: if the unit were crores, revenue would be ₹{(i.unverifiedHypothesis.revenueInr / 100000).toLocaleString('en-IN')} lakh. It is not used in any chart or calculation.
            </p>
          )}
        </div>
      ))}

      <div className="overflow-x-auto rounded bg-white">
        <table className="w-full min-w-[40rem] text-left text-sm tabular-nums">
          <thead>
            <tr>{HEADINGS.map((h) => <th key={h} scope="col" className="p-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.financialYear} className="border-t border-slate-200">
                <th scope="row" className="p-3">FY{r.financialYear}{r.flagged && ' ⚠'}</th>
                <td className="p-3">{formatINR(r.revenue)}</td>
                <td className="p-3">{formatINR(r.profit)}</td>
                <td className="p-3">{formatPercent(r.margin)}</td>
                <td className="p-3">
                  {r.revenueGrowth === null ? REASONS[r.growthUnavailableReason] : formatPercent(r.revenueGrowth)}
                  {r.partYearBase && ' (part-year base)'}
                </td>
                <td className="p-3">{r.sourceIds.join(', ') || 'None'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {revised.map((y) => (
        <p key={y.financialYear} className="text-sm">
          FY{y.financialYear} was revised by {y.official.id}, replacing {y.superseded.map((r) => r.id).join(', ')}:{' '}
          {y.changes.map((c) => `${c.field} ${formatINR(c.before)} → ${formatINR(c.after)}`).join('; ')}.
        </p>
      ))}
    </section>
  )
}
