const bar = 'animate-pulse rounded-md bg-slate-100'

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-sm">
      <div className="h-20 animate-pulse bg-slate-100" />
      <div className="space-y-3 p-5">
        <div className={`${bar} h-4 w-20`} />
        <div className={`${bar} h-5 w-3/4`} />
        <div className={`${bar} h-4 w-1/2`} />
        <div className={`${bar} mt-4 h-10 w-full`} />
      </div>
    </div>
  )
}

function RowSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm">
      <div className="flex-1 space-y-3">
        <div className={`${bar} h-5 w-1/3`} />
        <div className={`${bar} h-4 w-1/2`} />
      </div>
      <div className={`${bar} h-8 w-24`} />
    </div>
  )
}

/**
 * Loading indicator announced to screen readers through role="status". With `skeleton`
 * ("cards" or "rows") it also sketches the shape of the content that is on its way.
 */
export default function PageLoader({ label = 'Loading…', skeleton }) {
  return (
    <div>
      <div role="status" className={`flex items-center justify-center gap-3 text-slate-500 ${skeleton ? 'py-4' : 'min-h-[40vh]'}`}>
        <span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-brand-100 border-t-brand-600" />
        {label}
      </div>
      {skeleton === 'cards' && (
        <div aria-hidden="true" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <CardSkeleton key={i} />)}
        </div>
      )}
      {skeleton === 'rows' && (
        <div aria-hidden="true" className="space-y-4">
          {[0, 1, 2].map((i) => <RowSkeleton key={i} />)}
        </div>
      )}
    </div>
  )
}
