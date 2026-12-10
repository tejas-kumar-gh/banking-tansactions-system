import { Database, RefreshCw } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';
import EmptyState from '../common/EmptyState';
import GlassCard from '../common/GlassCard';
import PrimaryButton from '../common/PrimaryButton';
import SkeletonLoader from '../common/SkeletonLoader';
import StatusBadge from '../common/StatusBadge';
import { formatInteger, formatMs, formatTps, hasNumericValue } from './formatMetric';

// Chronological table of saved benchmark runs showing worker count, TPS, and latency bounds.
export default function PerformanceHistoryTable({ results, loading, onRefresh }) {
  return (
    <GlassCard>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#090909]">Previous Test History</h2>
            <p className="text-xs text-[#6B7280]">
              Saved performance test runs ordered newest first from{' '}
              <code>GET /api/performance/results</code>.
            </p>
          </div>
        </div>

        <PrimaryButton
          variant="secondary"
          icon={RefreshCw}
          onClick={onRefresh}
          disabled={loading}
          className="self-start sm:self-auto"
        >
          Refresh Results
        </PrimaryButton>
      </div>

      {loading ? (
        <SkeletonLoader rows={4} />
      ) : results.length === 0 ? (
        <EmptyState
          icon={Database}
          title="No previous performance tests found"
          description="Run a performance test above to store and inspect historical benchmark results."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
          <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
            <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
              <tr>
                <th className="px-4 py-3 font-medium">Run</th>
                <th className="px-4 py-3 font-medium">Workers</th>
                <th className="px-4 py-3 font-medium">Total Txns</th>
                <th className="px-4 py-3 font-medium">Successful</th>
                <th className="px-4 py-3 font-medium">Failed</th>
                <th className="px-4 py-3 font-medium">Execution Time</th>
                <th className="px-4 py-3 font-medium">Throughput (TPS)</th>
                <th className="px-4 py-3 font-medium">Avg Latency</th>
                <th className="px-4 py-3 font-medium">Min Latency</th>
                <th className="px-4 py-3 font-medium">Max Latency</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Completed At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] bg-white">
              {results.map((run, idx) => (
                <tr key={run.runId ?? idx} className="transition-colors hover:bg-[#F8F9FA]">
                  <td className="px-4 py-3">
                    <p className="text-xs font-medium text-[#090909]">
                      {run.runName || 'Performance Run'}
                    </p>
                    {hasNumericValue(run.runId) && (
                      <p className="font-mono text-[11px] tabular-nums text-[#6B7280]">
                        Run #{run.runId}
                      </p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#4B5563]">
                    {hasNumericValue(run.workerCount) ? formatInteger(run.workerCount) : '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#4B5563]">
                    {formatInteger(run.totalTransactions)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums text-emerald-600">
                    {formatInteger(run.successCount)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 font-medium tabular-nums ${
                      Number(run.failedCount) > 0 ? 'text-red-600' : 'text-[#4B5563]'
                    }`}
                  >
                    {formatInteger(run.failedCount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#4B5563]">
                    {formatMs(run.durationMs)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-[#F26522]">
                    {formatTps(run.throughputTps)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#4B5563]">
                    {formatMs(run.averageDurationMs, 2)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#4B5563]">
                    {formatMs(run.minimumDurationMs)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#4B5563]">
                    {formatMs(run.maximumDurationMs)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {run.testStatus ? <StatusBadge status={run.testStatus} /> : '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-[#6B7280]">
                    {formatDateTime(run.completedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </GlassCard>
  );
}
