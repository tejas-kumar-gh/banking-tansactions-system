import { ChevronLeft, ChevronRight } from 'lucide-react';
import PrimaryButton from './PrimaryButton';

// Page navigation bar supporting both known-total and cursor/page-size boundary pagination.
export default function Pagination({
  page = 0,
  pageSize = 20,
  itemCount = 0,
  totalItems = null,
  hasNext = null,
  loading = false,
  onPageChange,
  itemLabel = 'record',
  className = '',
}) {
  const hasKnownTotal = typeof totalItems === 'number' && totalItems >= 0;
  const totalPages = hasKnownTotal ? Math.max(1, Math.ceil(totalItems / pageSize)) : null;

  const canGoPrev = !loading && page > 0;
  const canGoNext = !loading && (
    hasNext !== null
      ? Boolean(hasNext)
      : totalPages !== null
        ? page + 1 < totalPages
        : itemCount >= pageSize
  );

  const startItem = itemCount === 0 ? 0 : page * pageSize + 1;
  const endItem = page * pageSize + itemCount;

  return (
    <div
      className={`flex flex-col gap-3 border-t border-[#E5E7EB] pt-4 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <p className="text-xs tabular-nums text-[#6B7280]">
        Page <span className="font-semibold text-[#090909]">{page + 1}</span>
        {totalPages !== null && (
          <span>
            {' '}
            of <span className="font-semibold text-[#090909]">{totalPages}</span>
          </span>
        )}
        {!loading && (
          <span>
            {' '}
            •{' '}
            {hasKnownTotal
              ? totalItems === 0
                ? `0 ${itemLabel}s`
                : `Showing ${startItem}–${endItem} of ${totalItems} ${itemLabel}${
                    totalItems === 1 ? '' : 's'
                  }`
              : `Showing ${itemCount} ${itemLabel}${itemCount === 1 ? '' : 's'}`}
          </span>
        )}
      </p>

      <div className="flex items-center gap-2">
        <PrimaryButton
          variant="secondary"
          icon={ChevronLeft}
          onClick={() => onPageChange(Math.max(0, page - 1))}
          disabled={!canGoPrev}
          aria-label="Previous page"
          className="px-3 py-2 text-xs"
        >
          Previous
        </PrimaryButton>
        <PrimaryButton
          variant="secondary"
          onClick={() => onPageChange(page + 1)}
          disabled={!canGoNext}
          aria-label="Next page"
          className="px-3 py-2 text-xs"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" />
        </PrimaryButton>
      </div>
    </div>
  );
}
