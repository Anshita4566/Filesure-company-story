import { useState } from 'react'
import FileLoader from './components/layout/FileLoader.jsx'
import { MAX_BYTES, readFilings } from './lib/loadFile.js'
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
const sample = { story: buildStory(filings, today), skipped: [], custom: false }

export default function App() {
  const [view, setView] = useState(sample)
  const [message, setMessage] = useState('')
  const { story } = view

  async function loadFile(file) {
    if (!file) return
    if (file.size > MAX_BYTES) return setMessage('The file is larger than 1 MB.')
    try {
      const { data, skipped = [], error } = readFilings(await file.text())
      // On an error the current company stays on screen.
      if (error) return setMessage(`${error} ${skipped.slice(0, 3).join(' ')}`)
      setView({ story: buildStory(data, today), skipped, custom: true })
      setMessage('')
    } catch {
      setMessage('This file could not be read.')
    }
  }

  return (
    <>
      <Header company={story.company} note={story.note} />
      <Nav />
      <FileLoader
        message={message}
        skipped={view.skipped}
        custom={view.custom}
        onFile={loadFile}
        onReset={() => { setView(sample); setMessage('') }}
      />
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
