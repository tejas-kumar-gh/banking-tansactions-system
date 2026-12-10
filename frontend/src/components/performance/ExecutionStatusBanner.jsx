import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import GlassCard from '../common/GlassCard';
import { formatInteger, formatMs, formatTps, hasNumericValue } from './formatMetric';

// Displays live benchmark progress, execution errors, or immediate server-returned performance metrics.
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
          tone: 'text-emerald-600',
        },
        hasNumericValue(liveResult.failedCount) && {
          label: 'Failed Transactions',
          value: formatInteger(liveResult.failedCount),
          tone: Number(liveResult.failedCount) > 0 ? 'text-red-600' : 'text-[#090909]',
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
          tone: 'text-[#F26522]',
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
        <GlassCard className="border-[#F26522]/30 bg-[#FFF3EB]" padding="p-4">
          <div role="status" aria-live="polite" className="flex items-start gap-3">
            <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#F26522]" />
            <div>
              <p className="text-sm font-semibold text-[#090909]">
                Performance test is currently running...
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                Executing{' '}
                <strong className="tabular-nums text-[#090909]">
                  {formatInteger(runningTransactionCount)}
                </strong>{' '}
                transactions on the backend via{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[#090909]">
                  POST /api/performance/run
                </code>
                . Duplicate submissions are disabled until the server completes and returns metrics.
              </p>
            </div>
          </div>
        </GlassCard>
      )}

      {runError && !isRunning && (
        <GlassCard className="border-red-200 bg-red-50" padding="p-4">
          <div role="alert" className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-900">Performance Test Failed</p>
                <p className="mt-1 text-xs leading-relaxed text-red-700">{runError}</p>
              </div>
            </div>
            {onClearRunError && (
              <button
                type="button"
                onClick={onClearRunError}
                aria-label="Dismiss error message"
                className="rounded-lg p-1 text-red-700 transition-colors hover:bg-red-100"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </GlassCard>
      )}

      {liveResult && !isRunning && (
        <GlassCard className="border-emerald-200 bg-emerald-50" padding="p-5">
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="text-sm font-semibold text-[#090909]">
                  Performance Test Completed — Backend Response
                </p>
                <p className="mt-0.5 text-xs text-[#4B5563]">
                  Direct response returned by{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[#090909]">
                    POST /api/performance/run
                  </code>
                  . Saved results and comparisons have been refreshed.
                </p>
              </div>
            </div>
            {hasNumericValue(actualServerWorkers) && (
              <span className="inline-flex items-center self-start rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs font-medium text-[#090909]">
                Server Worker Pool Used: {actualServerWorkers}
              </span>
            )}
          </div>

          {workerMismatch && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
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
                  className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2.5"
                >
                  <p className="text-[11px] text-[#6B7280]">{field.label}</p>
                  <p
                    className={`mt-1 text-sm font-semibold tabular-nums ${
                      field.tone || 'text-[#090909]'
                    }`}
                  >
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
