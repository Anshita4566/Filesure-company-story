import SourceTags from '../shared/SourceTags.jsx'

// People and loan facts are already shown in the overview.
const SHOWN_IN_OVERVIEW = /^(directors|shareholders|allotment_|loan_)/

export default function Insights({ story }) {
  return (
    <section aria-labelledby="insights-title" className="space-y-6">
      <h2 id="insights-title" className="text-xl font-semibold">Business insights</h2>
      <ul className="grid gap-4 md:grid-cols-2">
        {story.insights.filter((i) => !SHOWN_IN_OVERVIEW.test(i.id)).map((item) => (
          <li key={item.id} className="rounded bg-white p-4">
            <h3 className="font-semibold">{item.title}</h3>
            <p className="mt-1 text-sm">{item.text}</p>
            <SourceTags ids={item.sourceIds} />
          </li>
        ))}
      </ul>
    </section>
  )
}
