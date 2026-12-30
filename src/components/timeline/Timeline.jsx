import { AlertTriangle, Banknote, Building2, FileText, PieChart, Users } from 'lucide-react'
import { buildTimeline } from '../../lib/timeline.js'

const ICONS = {
  Incorporation: Building2,
  'Director joined': Users,
  'Director left': Users,
  'Share allotment': PieChart,
  'Loan registered': Banknote,
  'Loan repaid': Banknote,
}

export default function Timeline({ story }) {
  return (
    <section aria-labelledby="timeline-title" className="space-y-6">
      <div>
        <h2 id="timeline-title" className="text-xl font-semibold">Company timeline</h2>
        <p className="mt-1 text-sm text-slate-600">
          Dates show when a document was filed, which may differ from when the event happened.
        </p>
      </div>
      <ol className="space-y-4">
        {buildTimeline(story).map((year) => (
          <li key={year.financialYear} className="grid gap-3 rounded bg-white p-4 sm:grid-cols-[9rem_1fr]">
            <div>
              <h3 className="font-semibold">FY{year.financialYear}</h3>
              {!year.hasAccounts && <p className="text-xs text-warning">No accounts in this file</p>}
            </div>
            <ul className="space-y-3 border-l-2 border-slate-200 pl-4">
              {year.events.map((event) => {
                const Icon = ICONS[event.form] ?? FileText
                return (
                  <li key={event.id} className="flex gap-3">
                    <Icon size={18} className="mt-0.5 shrink-0 text-revenue" aria-hidden="true" />
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold">{event.form}</p>
                      <p>{event.detail}</p>
                      <p className="text-xs text-slate-500">
                        Filed {event.date ?? 'date not available'}, filing {event.id}
                      </p>
                      {event.flags.map((flag) => (
                        <p key={flag} className="mt-1 flex items-center gap-1 text-xs text-warning">
                          <AlertTriangle size={12} aria-hidden="true" /> {flag}
                        </p>
                      ))}
                    </div>
                  </li>
                )
              })}
              {!year.events.length && <li className="text-sm text-slate-500">No filings in this file.</li>}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  )
}
