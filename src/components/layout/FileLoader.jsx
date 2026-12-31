export default function FileLoader({ message, skipped, custom, onFile, onReset }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 text-sm sm:px-8">
      <div className="flex flex-wrap items-center gap-3">
        <label className="cursor-pointer rounded border border-slate-300 bg-white px-3 py-2 font-semibold focus-within:ring-2">
          Load another filings file
          <input
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => {
              onFile(e.target.files[0])
              e.target.value = ''
            }}
          />
        </label>
        {custom && <button type="button" onClick={onReset} className="underline">Back to sample company</button>}
      </div>
      {message && <p role="alert" className="mt-2 text-red-700">{message}</p>}
      {skipped.length > 0 && (
        <div role="status" className="mt-2 text-warning">
          <p>{skipped.length} record(s) were skipped and are not in the figures.</p>
          <ul>{skipped.slice(0, 5).map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      )}
    </div>
  )
}
