import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import GlassCard from '../common/GlassCard';
import { formatInteger, formatMs, formatTps, hasNumericValue } from './formatMetric';

export default function ExecutionStatusBanner({
  isRunning,
  runningTransactionCount,
  runError,
  onClearRunError,
  liveResult,
  latestSavedRun,
  selectedWorkers,
}) {
  if (!isRunning && !runError && !liveResult) {
    return null;
  }

  const liveFields = liveResult
    ? [
        hasNumericValue(liveResult.totalTransactions) && {
          label: 'Total Transactions',
          value: formatInteger(liveResult.totalTransactions),
        },
        hasNumericValue(liveResult.successCount) && {
          label: 'Successful Transactions',
          value: formatInteger(liveResult.successCount),
          tone: 'text-emerald-300',
        },
        hasNumericValue(liveResult.failedCount) && {
          label: 'Failed Transactions',
          value: formatInteger(liveResult.failedCount),
          tone: Number(liveResult.failedCount) > 0 ? 'text-rose-300' : 'text-[#F8FAFC]',
        },
        hasNumericValue(liveResult.rejectedCount) && {
          label: 'Rejected Count',
          value: formatInteger(liveResult.rejectedCount),
        },
        hasNumericValue(liveResult.technicalErrorCount) && {
          label: 'Technical Errors',
          value: formatInteger(liveResult.technicalErrorCount),
        },
        hasNumericValue(liveResult.durationMs) && {
          label: 'Execution Time',
          value: formatMs(liveResult.durationMs),
        },
        hasNumericValue(liveResult.throughput) && {
          label: 'Throughput (TPS)',
          value: formatTps(liveResult.throughput),
          tone: 'text-[#22D3EE]',
        },
        hasNumericValue(liveResult.averageDurationMs) && {
          label: 'Average Latency',
          value: formatMs(liveResult.averageDurationMs, 2),
        },
        hasNumericValue(liveResult.minimumDurationMs) && {
          label: 'Minimum Latency',
          value: formatMs(liveResult.minimumDurationMs),
        },
        hasNumericValue(liveResult.maximumDurationMs) && {
          label: 'Maximum Latency',
          value: formatMs(liveResult.maximumDurationMs),
        },
        hasNumericValue(liveResult.peakActiveThreads) && {
          label: 'Peak Active Threads',
          value: formatInteger(liveResult.peakActiveThreads),
        },
        hasNumericValue(liveResult.peakQueueSize) && {
          label: 'Peak Queue Size',
          value: formatInteger(liveResult.peakQueueSize),
        },
        hasNumericValue(liveResult.peakDbConnections) && {
          label: 'Peak DB Connections',
          value: formatInteger(liveResult.peakDbConnections),
        },
        hasNumericValue(liveResult.peakIdleConnections) && {
          label: 'Peak Idle Connections',
          value: formatInteger(liveResult.peakIdleConnections),
        },
        hasNumericValue(liveResult.peakPendingThreads) && {
          label: 'Peak Pending Threads',
          value: formatInteger(liveResult.peakPendingThreads),
        },
      ].filter(Boolean)
    : [];

  const actualServerWorkers = latestSavedRun?.workerCount;
  const workerMismatch =
    hasNumericValue(actualServerWorkers) && Number(actualServerWorkers) !== selectedWorkers;

  return (
    <div className="space-y-4">
      {isRunning && (
        <GlassCard
          className="border-[#22D3EE]/35 bg-[#22D3EE]/[0.08]"
          padding="p-4"
        >
          <div role="status" aria-live="polite" className="flex items-start gap-3">
            <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#22D3EE]" />
            <div>
              <p className="text-sm font-semibold text-[#F8FAFC]">
                Performance test is currently running...
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                Executing{' '}
                <strong className="text-[#F8FAFC]">
                  {formatInteger(runningTransactionCount)}
                </strong>{' '}
                transactions on the backend via{' '}
                <code className="rounded bg-white/10 px-1 py-0.5 text-[#22D3EE]">
                  POST /api/performance/run
                </code>
                . Duplicate submissions are disabled until the server completes and returns metrics.
              </p>
            </div>
          </div>
        </GlassCard>
      )}

      {runError && !isRunning && (
        <GlassCard
          className="border-rose-400/35 bg-rose-500/[0.08]"
          padding="p-4"
        >
          <div role="alert" className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
              <div>
                <p className="text-sm font-semibold text-rose-200">Performance Test Failed</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-100/90">{runError}</p>
              </div>
            </div>
            {onClearRunError && (
              <button
                type="button"
                onClick={onClearRunError}
                aria-label="Dismiss error message"
                className="rounded-lg p-1 text-rose-200/80 transition-colors hover:bg-white/10 hover:text-rose-100"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </GlassCard>
      )}

      {liveResult && !isRunning && (
        <GlassCard
          className="border-emerald-400/30 bg-emerald-500/[0.07]"
          padding="p-5"
        >
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
              <div>
                <p className="text-sm font-semibold text-emerald-200">
                  Performance Test Completed — Backend Response
                </p>
                <p className="mt-0.5 text-xs text-[#CBD5E1]">
                  Direct response returned by{' '}
                  <code className="rounded bg-white/10 px-1 py-0.5 text-[#F8FAFC]">
                    POST /api/performance/run
                  </code>
                  . Saved results and comparisons have been refreshed.
                </p>
              </div>
            </div>
            {hasNumericValue(actualServerWorkers) && (
              <span className="inline-flex items-center self-start rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-[#F8FAFC]">
                Server Worker Pool Used: {actualServerWorkers}
              </span>
            )}
          </div>

          {workerMismatch && (
            <p className="mt-3 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              Note: You had selected {selectedWorkers}{' '}
              {selectedWorkers === 1 ? 'Worker' : 'Workers'} in the UI, and the backend executed
              this run using its configured{' '}
              <strong>{actualServerWorkers}</strong> worker threads (
              <code>banking.executor.threads</code>).
            </p>
          )}

          {liveFields.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {liveFields.map((field) => (
                <div
                  key={field.label}
                  className="rounded-xl border border-white/10 bg-[#0B1220]/55 px-3 py-2.5"
                >
                  <p className="text-[11px] text-[#94A3B8]">{field.label}</p>
                  <p className={`mt-1 text-sm font-semibold ${field.tone || 'text-[#F8FAFC]'}`}>
                    {field.value}
                  </p>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}
    </div>
  );
}
