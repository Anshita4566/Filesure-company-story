import FinancialPerformance from './components/financials/FinancialPerformance.jsx'
import Insights from './components/insights/Insights.jsx'
import Nav from './components/layout/Nav.jsx'
import DataQuality from './components/quality/DataQuality.jsx'
import Header from './components/layout/Header.jsx'
import Overview from './components/overview/Overview.jsx'
import Timeline from './components/timeline/Timeline.jsx'
import filings from './data/filings.json'
import { buildStory } from './lib/buildStory.js'

const today = new Date().toISOString().slice(0, 10)
const story = buildStory(filings, today)

export default function App() {
  return (
    <>
      <Header company={story.company} note={story.note} />
      <Nav />
      <main className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-8">
        <Overview story={story} />
        <FinancialPerformance story={story} />
        <Timeline story={story} />
        <Insights story={story} />
        <DataQuality story={story} />
      </main>
    </>
  )
}
