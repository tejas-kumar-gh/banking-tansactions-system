import { Server } from 'lucide-react';
import EmptyState from '../common/EmptyState';
import GlassCard from '../common/GlassCard';
import SkeletonLoader from '../common/SkeletonLoader';
import { formatInteger, formatMs, formatTps, hasNumericValue } from './formatMetric';

const TARGET_WORKER_COUNTS = [1, 5, 10, 20];

// Side-by-side comparison table highlighting highest TPS and lowest latency across worker counts.
export default function WorkerComparisonTable({ comparisons, loading, selectedWorkers }) {
  const recordedWorkerSet = new Set(
    comparisons
      .filter((row) => hasNumericValue(row.workerCount))
      .map((row) => Number(row.workerCount))
  );

  let bestTps = null;
  let lowestAvgLatency = null;

  if (comparisons.length > 1) {
    comparisons.forEach((row) => {
      if (hasNumericValue(row.throughputTps)) {
        const tps = Number(row.throughputTps);
        if (bestTps === null || tps > bestTps) {
          bestTps = tps;
        }
      }
      if (hasNumericValue(row.averageDurationMs)) {
        const avg = Number(row.averageDurationMs);
        if (lowestAvgLatency === null || avg < lowestAvgLatency) {
          lowestAvgLatency = avg;
        }
      }
    });
  }

  return (
    <GlassCard>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
            <Server className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#090909]">
              Worker Thread Performance Comparison
            </h2>
            <p className="text-xs text-[#6B7280]">
              Compares latest completed runs per worker configuration and transaction volume from{' '}
              <code>GET /api/performance/compare</code>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {TARGET_WORKER_COUNTS.map((count) => {
            const exists = recordedWorkerSet.has(count);
            const isSelected = selectedWorkers === count;
            return (
              <span
                key={count}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  exists
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#6B7280]'
                } ${isSelected ? 'ring-1 ring-[#F26522]' : ''}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    exists ? 'bg-emerald-600' : 'bg-gray-400'
                  }`}
                />
                {count} {count === 1 ? 'Worker' : 'Workers'}: {exists ? 'Recorded' : 'No run'}
              </span>
            );
          })}
        </div>
      </div>

      {loading ? (
        <SkeletonLoader rows={3} />
      ) : comparisons.length === 0 ? (
        <EmptyState
          icon={Server}
          title="No comparison runs available"
          description="Completed test runs for 1, 5, 10, or 20 worker threads will appear here once recorded by the backend."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
          <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
            <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
              <tr>
                <th className="px-4 py-3 font-medium">Worker Count</th>
                <th className="px-4 py-3 font-medium">Transactions</th>
                <th className="px-4 py-3 font-medium">Total Execution Time</th>
                <th className="px-4 py-3 font-medium">Throughput</th>
                <th className="px-4 py-3 font-medium">Average Latency</th>
                <th className="px-4 py-3 font-medium">Successful</th>
                <th className="px-4 py-3 font-medium">Failed</th>
                <th className="px-4 py-3 font-medium">Performance Indicator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] bg-white">
              {comparisons.map((row) => {
                const isBestTps =
                  bestTps !== null &&
                  hasNumericValue(row.throughputTps) &&
                  Number(row.throughputTps) === bestTps;
                const isLowestLatency =
                  lowestAvgLatency !== null &&
                  hasNumericValue(row.averageDurationMs) &&
                  Number(row.averageDurationMs) === lowestAvgLatency;
                const matchesSelected = Number(row.workerCount) === selectedWorkers;

                return (
                  <tr
                    key={row.runId ?? `${row.workerCount}-${row.totalTransactions}`}
                    className={`transition-colors hover:bg-[#F8F9FA] ${
                      matchesSelected ? 'bg-[#FFF3EB]/50' : ''
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-[#090909]">
                      <span>
                        {hasNumericValue(row.workerCount)
                          ? `${row.workerCount} ${Number(row.workerCount) === 1 ? 'Worker' : 'Workers'}`
                          : '—'}
                      </span>
                      {matchesSelected && (
                        <span className="ml-2 rounded-md border border-[#F26522]/30 bg-[#FFF3EB] px-1.5 py-0.5 text-[10px] font-medium text-[#F26522]">
                          Selected
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#4B5563]">
                      {formatInteger(row.totalTransactions)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#4B5563]">
                      {formatMs(row.durationMs)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-[#F26522]">
                      {formatTps(row.throughputTps)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#4B5563]">
                      {formatMs(row.averageDurationMs, 2)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums text-emerald-600">
                      {formatInteger(row.successCount)}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 font-medium tabular-nums ${
                        Number(row.failedCount) > 0 ? 'text-red-600' : 'text-[#4B5563]'
                      }`}
                    >
                      {formatInteger(row.failedCount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isBestTps && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                            Highest TPS
                          </span>
                        )}
                        {isLowestLatency && (
                          <span className="rounded-full border border-[#F26522]/25 bg-[#FFF3EB] px-2 py-0.5 font-medium text-[#F26522]">
                            Lowest Latency
                          </span>
                        )}
                        {!isBestTps && !isLowestLatency && (
                          <span className="text-[#6B7280]">
                            {comparisons.length === 1 ? 'Baseline run' : 'Completed'}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </GlassCard>
  );
}
