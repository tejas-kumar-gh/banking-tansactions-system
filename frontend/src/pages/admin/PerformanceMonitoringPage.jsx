import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Clock,
  Cpu,
  Database,
  Play,
  RefreshCw,
  Server,
  Zap,
} from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import {
  compareWorkerPerformance,
  getPerformanceResults,
  runPerformanceBenchmark,
} from '../../services/performanceService';
import { extractApiError, formatDateTime } from '../../utils/formatters';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import PrimaryButton from '../../components/common/PrimaryButton';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import StatusBadge from '../../components/common/StatusBadge';
import StatCard from '../../components/dashboard/StatCard';
import DashboardLayout from '../../components/layout/DashboardLayout';

// Legacy performance monitoring dashboard displaying latest metrics, worker comparison, and manual benchmark trigger.
export default function PerformanceMonitoringPage() {
  const { notify } = useNotification();

  const [results, setResults] = useState([]);
  const [comparisons, setComparisons] = useState([]);
  const [loading, setLoading] = useState(true);

  const [transactionCount, setTransactionCount] = useState('100');
  const [countError, setCountError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [runningBenchmark, setRunningBenchmark] = useState(false);
  const [lastLiveRun, setLastLiveRun] = useState(null);

  // Loads all saved benchmark runs and worker-tier comparison data in parallel.
  const fetchPerformanceData = useCallback(async () => {
    setLoading(true);
    try {
      const [allRes, compareRes] = await Promise.all([
        getPerformanceResults(),
        compareWorkerPerformance(),
      ]);
      setResults(Array.isArray(allRes) ? allRes : []);
      setComparisons(Array.isArray(compareRes) ? compareRes : []);
    } catch (err) {
      notify.error(
        extractApiError(err, 'Failed to load performance benchmark metrics.'),
        'Load Failed'
      );
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchPerformanceData();
  }, [fetchPerformanceData]);

  const latest = results[0] || null;

  const handleOpenBenchmarkConfirm = (e) => {
    e.preventDefault();
    if (runningBenchmark) return;

    const count = Number(transactionCount);
    if (!Number.isInteger(count) || count <= 0) {
      setCountError('Enter a positive whole number of transactions.');
      return;
    }

    setCountError('');
    setConfirmOpen(true);
  };

  const handleRunBenchmark = async () => {
    if (runningBenchmark) return;
    setRunningBenchmark(true);

    try {
      const metrics = await runPerformanceBenchmark(Number(transactionCount));
      setLastLiveRun(metrics);
      notify.success(
        `Benchmark completed: ${metrics.totalTransactions} transactions at ${Number(
          metrics.throughput || 0
        ).toFixed(2)} TPS.`,
        'Benchmark Finished'
      );
      setConfirmOpen(false);
      await fetchPerformanceData();
    } catch (err) {
      notify.error(extractApiError(err, 'Performance benchmark failed.'), 'Benchmark Failed');
      setConfirmOpen(false);
    } finally {
      setRunningBenchmark(false);
    }
  };

  return (
    <DashboardLayout
      title="Performance Monitoring"
      subtitle="Multi-threaded ExecutorService throughput, latency, and HikariCP connection pool metrics."
      actions={
        <PrimaryButton
          variant="secondary"
          icon={RefreshCw}
          onClick={fetchPerformanceData}
          disabled={loading}
        >
          Refresh Metrics
        </PrimaryButton>
      }
    >
      <div className="space-y-6">
        {loading ? (
          <SkeletonLoader rows={2} />
        ) : latest ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Worker Threads"
              value={latest.workerCount}
              subtext={`Peak active: ${latest.peakActiveThreads} • Queue cap: ${latest.queueCapacity}`}
              icon={Cpu}
              accent="orange"
            />
            <StatCard
              label="Transactions (Latest)"
              value={latest.totalTransactions}
              subtext={`Success: ${latest.successCount} • Failed: ${latest.failedCount}`}
              icon={Activity}
              accent="dark"
            />
            <StatCard
              label="Throughput"
              value={`${latest.throughputTps} TPS`}
              subtext={`Total duration: ${latest.durationMs} ms`}
              icon={Zap}
              accent="orange"
            />
            <StatCard
              label="Average Latency"
              value={`${latest.averageDurationMs} ms`}
              subtext={`Min: ${latest.minimumDurationMs} ms • Max: ${latest.maximumDurationMs} ms`}
              icon={Clock}
              accent="emerald"
            />
          </div>
        ) : null}

        <GlassCard>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <h2 className="text-base font-semibold text-[#090909]">
                Run Deposit Benchmark (Manual Trigger)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                Executes <code>POST /api/performance/run</code> across configured test accounts
                using the backend ExecutorService worker pool. Benchmarks are only run when you
                explicitly submit this form.
              </p>
            </div>

            <form
              onSubmit={handleOpenBenchmarkConfirm}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
              noValidate
            >
              <InputField
                label="Transaction Count"
                name="transactionCount"
                type="number"
                min="1"
                step="1"
                value={transactionCount}
                onChange={(e) => {
                  setTransactionCount(e.target.value);
                  if (countError) setCountError('');
                }}
                error={countError}
                className="w-full sm:w-44"
              />
              <PrimaryButton
                type="submit"
                icon={Play}
                loading={runningBenchmark}
                className="w-full sm:w-auto"
              >
                Run Benchmark
              </PrimaryButton>
            </form>
          </div>

          {lastLiveRun && (
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs sm:grid-cols-4">
              <div>
                <span className="text-[#6B7280]">Live Run Total:</span>{' '}
                <strong className="tabular-nums text-[#090909]">
                  {lastLiveRun.totalTransactions}
                </strong>
              </div>
              <div>
                <span className="text-[#6B7280]">Succeeded / Failed:</span>{' '}
                <strong className="tabular-nums text-emerald-700">
                  {lastLiveRun.successCount} / {lastLiveRun.failedCount}
                </strong>
              </div>
              <div>
                <span className="text-[#6B7280]">Execution Time:</span>{' '}
                <strong className="tabular-nums text-[#090909]">{lastLiveRun.durationMs} ms</strong>
              </div>
              <div>
                <span className="text-[#6B7280]">Throughput:</span>{' '}
                <strong className="tabular-nums text-[#F26522]">
                  {Number(lastLiveRun.throughput || 0).toFixed(2)} TPS
                </strong>
              </div>
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#090909]">
                Worker Configuration Comparison
              </h2>
              <p className="text-xs text-[#6B7280]">
                Latest completed runs grouped by worker count and transaction volume (
                <code>GET /api/performance/compare</code>).
              </p>
            </div>
          </div>

          {loading ? (
            <SkeletonLoader rows={3} />
          ) : comparisons.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No comparison data available"
              description="Recorded benchmark runs will appear here for worker-count comparison."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
              <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
                <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Workers</th>
                    <th className="px-4 py-3 font-medium">Transactions</th>
                    <th className="px-4 py-3 font-medium">Success / Failed</th>
                    <th className="px-4 py-3 font-medium">Duration</th>
                    <th className="px-4 py-3 font-medium">TPS</th>
                    <th className="px-4 py-3 font-medium">Avg Latency</th>
                    <th className="px-4 py-3 font-medium">Peak DB Conns</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  {comparisons.map((row) => (
                    <tr key={row.runId} className="hover:bg-[#F8F9FA]">
                      <td className="px-4 py-3 font-semibold tabular-nums text-[#090909]">
                        {row.workerCount} threads
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#4B5563]">
                        {row.totalTransactions}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums">
                        <span className="font-medium text-emerald-600">{row.successCount}</span> /{' '}
                        <span className="font-medium text-red-600">{row.failedCount}</span>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#4B5563]">{row.durationMs} ms</td>
                      <td className="px-4 py-3 font-semibold tabular-nums text-[#F26522]">
                        {row.throughputTps}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#4B5563]">
                        {row.averageDurationMs} ms
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[#6B7280]">
                        {row.peakDbActiveConnections} / {row.dbMaxPoolSize}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#090909]">All Performance Test Runs</h2>
              <p className="text-xs text-[#6B7280]">
                Complete execution history from <code>GET /api/performance/results</code>.
              </p>
            </div>
          </div>

          {loading ? (
            <SkeletonLoader rows={4} />
          ) : results.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No benchmark runs recorded"
              description="Trigger a manual benchmark above to measure multi-threaded throughput."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
              <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
                <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Run</th>
                    <th className="px-4 py-3 font-medium">Workers</th>
                    <th className="px-4 py-3 font-medium">Total</th>
                    <th className="px-4 py-3 font-medium">Success</th>
                    <th className="px-4 py-3 font-medium">Failed</th>
                    <th className="px-4 py-3 font-medium">Duration</th>
                    <th className="px-4 py-3 font-medium">TPS</th>
                    <th className="px-4 py-3 font-medium">Avg Latency</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Completed At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  {results.map((run) => (
                    <tr key={run.runId} className="hover:bg-[#F8F9FA]">
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-[#090909]">{run.runName}</p>
                        <p className="font-mono text-[11px] tabular-nums text-[#6B7280]">
                          Run #{run.runId}
                        </p>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#4B5563]">{run.workerCount}</td>
                      <td className="px-4 py-3 tabular-nums text-[#4B5563]">
                        {run.totalTransactions}
                      </td>
                      <td className="px-4 py-3 font-medium tabular-nums text-emerald-600">
                        {run.successCount}
                      </td>
                      <td className="px-4 py-3 font-medium tabular-nums text-red-600">
                        {run.failedCount}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#4B5563]">{run.durationMs} ms</td>
                      <td className="px-4 py-3 font-semibold tabular-nums text-[#F26522]">
                        {run.throughputTps}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#4B5563]">
                        {run.averageDurationMs} ms
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={run.testStatus} />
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
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleRunBenchmark}
        loading={runningBenchmark}
        title="Run Performance Benchmark"
        message="This will submit concurrent deposit transactions to the backend ExecutorService and record metrics in MySQL."
        confirmLabel="Start Benchmark"
        details={[{ label: 'Transaction Count', value: transactionCount }]}
      />
    </DashboardLayout>
  );
}
