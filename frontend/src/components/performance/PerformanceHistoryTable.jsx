import { Database, RefreshCw } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';
import EmptyState from '../common/EmptyState';
import GlassCard from '../common/GlassCard';
import PrimaryButton from '../common/PrimaryButton';
import SkeletonLoader from '../common/SkeletonLoader';
import StatusBadge from '../common/StatusBadge';
import { formatInteger, formatMs, formatTps, hasNumericValue } from './formatMetric';

export default function PerformanceHistoryTable({ results, loading, onRefresh }) {
  return (
    <GlassCard>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-[#A78BFA]" />
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">Previous Test History</h2>
            <p className="text-xs text-[#94A3B8]">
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
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="min-w-full divide-y divide-white/10 text-left text-sm">
            <thead className="bg-white/[0.04] text-xs uppercase tracking-wider text-[#94A3B8]">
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
            <tbody className="divide-y divide-white/10">
              {results.map((run, idx) => (
                <tr key={run.runId ?? idx} className="transition-colors hover:bg-white/[0.04]">
                  <td className="px-4 py-3">
                    <p className="text-xs font-medium text-[#F8FAFC]">
                      {run.runName || 'Performance Run'}
                    </p>
                    {hasNumericValue(run.runId) && (
                      <p className="font-mono text-[11px] text-[#94A3B8]">Run #{run.runId}</p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                    {hasNumericValue(run.workerCount) ? formatInteger(run.workerCount) : '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                    {formatInteger(run.totalTransactions)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-emerald-300">
                    {formatInteger(run.successCount)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 ${
                      Number(run.failedCount) > 0 ? 'text-rose-300' : 'text-[#CBD5E1]'
                    }`}
                  >
                    {formatInteger(run.failedCount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                    {formatMs(run.durationMs)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#22D3EE]">
                    {formatTps(run.throughputTps)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                    {formatMs(run.averageDurationMs, 2)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                    {formatMs(run.minimumDurationMs)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[#CBD5E1]">
                    {formatMs(run.maximumDurationMs)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {run.testStatus ? <StatusBadge status={run.testStatus} /> : '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-[#94A3B8]">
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
