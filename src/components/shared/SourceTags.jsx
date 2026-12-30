export default function SourceTags({ ids }) {
  return (
    <p className="mt-2 text-xs text-slate-500">
      Source filing{ids.length > 1 ? 's' : ''}: {ids.join(', ')}
    </p>
  )
}
