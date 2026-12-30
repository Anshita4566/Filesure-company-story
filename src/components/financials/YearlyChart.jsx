import { Bar, BarChart, CartesianGrid, Rectangle, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatINR } from '../../lib/format.js'

const tick = (row) =>
  `${row.financialYear.slice(2)}${row.flagged ? ' ⚠' : row[row.field] === null ? ' n/a' : ''}`

export default function YearlyChart({ title, rows, field, color }) {
  // null stays null, so a missing year has no bar rather than a zero bar.
  const data = rows.map((row) => ({ ...row, field, label: tick({ ...row, field }) }))
  const fill = (row) => (row.flagged ? '#A85D00' : row[field] < 0 ? '#B91C1C' : color)

  return (
    <figure className="min-w-0 rounded bg-white p-4">
      <figcaption className="font-semibold">{title} (₹ lakh)</figcaption>
      <div className="mt-3 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 12, left: 0, right: 8 }}>
            <CartesianGrid vertical={false} stroke="#E2E8F0" />
            <XAxis dataKey="label" interval={0} angle={-45} textAnchor="end" height={60} tick={{ fontSize: 12 }} />
            <YAxis width={48} tick={{ fontSize: 12 }} tickFormatter={(v) => (v / 100000).toLocaleString('en-IN')} />
            <ReferenceLine y={0} stroke="#64748B" />
            <Tooltip cursor={false} formatter={(v) => [formatINR(v), title]} />
            <Bar dataKey={field} shape={(props) => <Rectangle {...props} fill={fill(props.payload)} />} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}
