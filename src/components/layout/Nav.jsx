const LINKS = [
  ['overview', 'Overview'],
  ['financial', 'Financials'],
  ['timeline', 'Timeline'],
  ['insights', 'Insights'],
  ['quality', 'Quality'],
]

export default function Nav() {
  return (
    <nav aria-label="Sections" className="sticky top-0 z-10 border-b border-slate-200 bg-white">
      <ul className="mx-auto flex max-w-6xl justify-between px-4 sm:justify-start sm:gap-x-6 sm:px-8">
        {LINKS.map(([id, label]) => (
          <li key={id}>
            <a href={`#${id}-title`} className="block py-3 text-sm font-semibold hover:text-revenue">{label}</a>
          </li>
        ))}
      </ul>
    </nav>
  )
}