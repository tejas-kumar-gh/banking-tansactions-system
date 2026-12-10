import SkeletonLoader from './SkeletonLoader';

// Accessible skeleton placeholder supporting rows, table, and profile layout variants.
export default function LoadingState({
  variant = 'rows',
  rows = 5,
  label = '',
  className = '',
}) {
  if (variant === 'profile') {
    return (
      <div
        className={`space-y-6 ${className}`}
        role="status"
        aria-live="polite"
        aria-label={label || 'Loading customer details'}
      >
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center gap-4 border-b border-[#E5E7EB] pb-5">
            <div className="h-14 w-14 shrink-0 animate-pulse rounded-xl bg-gray-200" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-48 animate-pulse rounded-lg bg-gray-200" />
              <div className="h-3.5 w-32 animate-pulse rounded-lg bg-gray-100" />
            </div>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-xl border border-[#E5E7EB] bg-gray-100"
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-xl border border-[#E5E7EB] bg-white p-5"
            >
              <div className="h-4 w-36 rounded bg-gray-200" />
              <div className="mt-4 h-7 w-28 rounded bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div
        className={`overflow-hidden rounded-xl border border-[#E5E7EB] bg-white ${className}`}
        role="status"
        aria-live="polite"
        aria-label={label || 'Loading table data'}
      >
        <div className="border-b border-[#E5E7EB] bg-[#F8F9FA] px-4 py-3">
          <div className="h-3.5 w-48 animate-pulse rounded bg-gray-200" />
        </div>
        <div className="divide-y divide-[#E5E7EB] p-4">
          <SkeletonLoader rows={rows} />
        </div>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" aria-label={label || 'Loading'}>
      <SkeletonLoader rows={rows} className={className} />
    </div>
  );
}
