export default function Header({ company, note }) {
  return (
    <header className="bg-ink px-4 py-6 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl font-semibold sm:text-3xl">{company ?? 'Unnamed company'}</h1>
        <p className="mt-1 text-sm text-slate-300">A company’s story, told from its filings. {note}</p>
      </div>
    </header>
  )
}
