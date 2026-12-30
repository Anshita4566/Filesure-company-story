import { AlertTriangle, CircleDashed, TrendingDown, TrendingUp } from 'lucide-react'

function describe(row) {
  if (row.flagged) return { label: 'Check figure', Icon: AlertTriangle, style: 'border-warning text-warning' }
  if (row.revenue === null) return { label: 'No accounts', Icon: CircleDashed, style: 'border-dashed text-slate-500' }
  if (row.profit === null) return { label: 'Profit unknown', Icon: CircleDashed, style: 'text-slate-500' }
  if (row.profit < 0) return { label: 'Loss', Icon: TrendingDown, style: 'border-red-700 text-red-700' }
  return { label: 'Profit', Icon: TrendingUp, style: 'border-profit text-profit' }
}

export default function YearStrip({ series, notInFile }) {
  const rows = [
    ...series,
    ...notInFile.map((financialYear) => ({ financialYear, revenue: null })),
  ]
  return (
    <ol aria-label="Accounts by financial year" className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-10">
      {rows.map((row) => {
        const { label, Icon, style } = describe(row)
        return (
          <li key={row.financialYear} className={`rounded border-2 bg-white p-2 ${style}`}>
            <p className="text-sm font-semibold tabular-nums text-ink">FY{row.financialYear}</p>
            <p className="mt-1 flex items-center gap-1 text-xs">
              <Icon size={14} aria-hidden="true" /> {label}
            </p>
          </li>
        )
      })}
    </ol>
  )
}
