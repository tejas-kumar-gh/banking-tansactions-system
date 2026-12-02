import { Server } from 'lucide-react';
import EmptyState from '../common/EmptyState';
import GlassCard from '../common/GlassCard';
import SkeletonLoader from '../common/SkeletonLoader';
import { formatInteger, formatMs, formatTps, hasNumericValue } from './formatMetric';

const TARGET_WORKER_COUNTS = [1, 5, 10, 20];

export default function WorkerComparisonTable({ comparisons, loading, selectedWorkers }) {
  const recordedWorkerSet = new Set(
    comparisons
      .filter((row) => hasNumericValue(row.workerCount))
      .map((row) => Number(row.workerCount))
  );

  // Determine best throughput and lowest average latency across returned runs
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
          <Server className="mt-0.5 h-5 w-5 shrink-0 text-[#22D3EE]" />
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">
              Worker Thread Performance Comparison
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Compares latest completed runs per worker configuration and transaction volume from{' '}
              <code>GET /api/performance/compare</code>.
            </p>
          </div>
        </div>

        {/* Coverage status for 1, 5, 10, and 20 workers */}
        <div className="flex flex-wrap items-center gap-2">
          {TARGET_WORKER_COUNTS.map((count) => {
            const exists = recordedWorkerSet.has(count);
            const isSelected = selectedWorkers === count;
            return (
              <span
                key={count}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  exists
                    ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/10 bg-white/[0.04] text-[#94A3B8]'
                } ${isSelected ? 'ring-1 ring-[#22D3EE]/60' : ''}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    exists ? 'bg-emerald-400' : 'bg-slate-500'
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
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="min-w-full divide-y divide-white/10 text-left text-sm">
            <thead className="bg-white/[0.04] text-xs uppercase tracking-wider text-[#94A3B8]">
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
            <tbody className="divide-y divide-white/10">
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
                    className={`transition-colors hover:bg-white/[0.04] ${
                      matchesSelected ? 'bg-[#3B82F6]/[0.06]' : ''
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#F8FAFC]">
                      <span>
                        {hasNumericValue(row.workerCount)
                          ? `${row.workerCount} ${Number(row.workerCount) === 1 ? 'Worker' : 'Workers'}`
                          : '—'}
                      </span>
                      {matchesSelected && (
                        <span className="ml-2 rounded-md border border-[#22D3EE]/35 bg-[#22D3EE]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#22D3EE]">
                          Selected
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                      {formatInteger(row.totalTransactions)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                      {formatMs(row.durationMs)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#22D3EE]">
                      {formatTps(row.throughputTps)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                      {formatMs(row.averageDurationMs, 2)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-emerald-300">
                      {formatInteger(row.successCount)}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 ${
                        Number(row.failedCount) > 0 ? 'text-rose-300' : 'text-[#CBD5E1]'
                      }`}
                    >
                      {formatInteger(row.failedCount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isBestTps && (
                          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-300">
                            Highest TPS
                          </span>
                        )}
                        {isLowestLatency && (
                          <span className="rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/15 px-2 py-0.5 font-medium text-[#22D3EE]">
                            Lowest Latency
                          </span>
                        )}
                        {!isBestTps && !isLowestLatency && (
                          <span className="text-[#94A3B8]">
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
