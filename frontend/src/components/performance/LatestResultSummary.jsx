import { Activity, Clock, Cpu, Zap } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';
import EmptyState from '../common/EmptyState';
import GlassCard from '../common/GlassCard';
import SkeletonLoader from '../common/SkeletonLoader';
import StatusBadge from '../common/StatusBadge';
import StatCard from '../dashboard/StatCard';
import { formatInteger, formatMs, formatTps, hasNumericValue } from './formatMetric';

export default function LatestResultSummary({ latestRun, loading }) {
  return (
    <GlassCard>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">Latest Test Result Summary</h2>
          <p className="text-xs text-[#94A3B8]">
            Most recent saved performance test record from{' '}
            <code>GET /api/performance/results</code>.
          </p>
        </div>

        {latestRun && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
            {hasNumericValue(latestRun.runId) && (
              <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[#CBD5E1]">
                Run #{latestRun.runId}
              </span>
            )}
            {latestRun.testStatus && <StatusBadge status={latestRun.testStatus} />}
            {latestRun.completedAt && (
              <span>Completed {formatDateTime(latestRun.completedAt)}</span>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <SkeletonLoader rows={2} />
      ) : !latestRun ? (
        <EmptyState
          icon={Activity}
          title="No saved test results yet"
          description="Click Run Performance Test above to execute a benchmark and view recorded metrics here."
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Worker Threads"
              value={hasNumericValue(latestRun.workerCount) ? formatInteger(latestRun.workerCount) : '—'}
              subtext={
                hasNumericValue(latestRun.peakActiveThreads)
                  ? `Peak active threads: ${formatInteger(latestRun.peakActiveThreads)}`
                  : null
              }
              icon={Cpu}
              accent="purple"
            />
            <StatCard
              label="Total Transactions"
              value={formatInteger(latestRun.totalTransactions)}
              subtext={`Success: ${formatInteger(latestRun.successCount)} • Failed: ${formatInteger(
                latestRun.failedCount
              )}`}
              icon={Activity}
              accent="blue"
            />
            <StatCard
              label="Throughput (TPS)"
              value={formatTps(latestRun.throughputTps)}
              subtext={`Execution time: ${formatMs(latestRun.durationMs)}`}
              icon={Zap}
              accent="cyan"
            />
            <StatCard
              label="Average Latency"
              value={formatMs(latestRun.averageDurationMs, 2)}
              subtext={`Min: ${formatMs(latestRun.minimumDurationMs)} • Max: ${formatMs(
                latestRun.maximumDurationMs
              )}`}
              icon={Clock}
              accent="emerald"
            />
          </div>

          {latestRun.runName && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs text-[#94A3B8]">
              <span>
                Run Name: <strong className="text-[#F8FAFC]">{latestRun.runName}</strong>
              </span>
              {hasNumericValue(latestRun.successRate) && (
                <span>
                  Success Rate:{' '}
                  <strong className="text-emerald-300">{Number(latestRun.successRate).toFixed(2)}%</strong>
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </GlassCard>
  );
}
