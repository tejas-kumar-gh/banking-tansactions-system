import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Database,
  Info,
  RefreshCw,
  ShieldAlert,
  Users,
  Zap,
} from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts } from '../../services/accountService';
import { checkDatabaseHealth } from '../../services/healthService';
import { getPerformanceResults } from '../../services/performanceService';
import { extractApiError, formatDateTime } from '../../utils/formatters';
import GlassCard from '../../components/common/GlassCard';
import PrimaryButton from '../../components/common/PrimaryButton';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import StatusBadge from '../../components/common/StatusBadge';
import StatCard from '../../components/dashboard/StatCard';
import DashboardLayout from '../../components/layout/DashboardLayout';

export default function AdminDashboard() {
  const { notify } = useNotification();

  const [dbHealth, setDbHealth] = useState(null);
  const [myAccounts, setMyAccounts] = useState([]);
  const [perfResults, setPerfResults] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAdminOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [healthRes, accountsRes, perfRes] = await Promise.allSettled([
        checkDatabaseHealth(),
        getMyAccounts(),
        getPerformanceResults(),
      ]);

      if (healthRes.status === 'fulfilled') {
        setDbHealth(healthRes.value);
      }
      if (accountsRes.status === 'fulfilled' && Array.isArray(accountsRes.value)) {
        setMyAccounts(accountsRes.value);
      }
      if (perfRes.status === 'fulfilled' && Array.isArray(perfRes.value)) {
        setPerfResults(perfRes.value);
      }
    } catch (err) {
      notify.error(extractApiError(err, 'Failed to load admin overview.'), 'Load Failed');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadAdminOverview();
  }, [loadAdminOverview]);

  const latestRun = perfResults[0] || null;
  const activeCount = myAccounts.filter((a) => a.accountStatus === 'ACTIVE').length;
  const inactiveCount = myAccounts.filter((a) => a.accountStatus === 'INACTIVE').length;
  const blockedCount = myAccounts.filter((a) => a.accountStatus === 'BLOCKED').length;

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="System health, benchmark telemetry, and administrative controls."
      actions={
        <PrimaryButton variant="secondary" icon={RefreshCw} onClick={loadAdminOverview} disabled={loading}>
          Refresh
        </PrimaryButton>
      }
    >
      <div className="space-y-6">
        {/* API Availability Notice */}
        <GlassCard className="border-sky-400/25 bg-sky-500/[0.06]" padding="p-4">
          <div className="flex items-start gap-3 text-xs leading-relaxed text-[#CBD5E1]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
            <div>
              <span className="font-semibold text-[#F8FAFC]">Backend API Scope:</span>{' '}
              The current Spring Boot backend provides{' '}
              <code className="rounded bg-white/10 px-1 py-0.5 text-[#22D3EE]">
                GET /api/accounts/my-accounts
              </code>
              ,{' '}
              <code className="rounded bg-white/10 px-1 py-0.5 text-[#22D3EE]">
                PATCH /api/accounts/{'{accountNumber}'}/status
              </code>
              ,{' '}
              <code className="rounded bg-white/10 px-1 py-0.5 text-[#22D3EE]">
                GET /api/health/db
              </code>
              , and{' '}
              <code className="rounded bg-white/10 px-1 py-0.5 text-[#22D3EE]">
                /api/performance/*
              </code>
              . System-wide cross-customer account/transaction listing endpoints are not exposed by
              the backend, so global totals are not fabricated.
            </div>
          </div>
        </GlassCard>

        {/* System & Benchmark Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Database Status"
            value={loading ? '—' : dbHealth?.status || 'Unavailable'}
            subtext={dbHealth?.database ? `${dbHealth.database} JDBC Pool` : 'Health check'}
            icon={Database}
            accent="emerald"
          />
          <StatCard
            label="Benchmark Runs"
            value={loading ? '—' : perfResults.length}
            subtext={
              latestRun
                ? `Latest: ${latestRun.workerCount} workers`
                : 'No recorded benchmark runs'
            }
            icon={Activity}
            accent="blue"
          />
          <StatCard
            label="Latest Throughput"
            value={
              loading
                ? '—'
                : latestRun?.throughputTps !== undefined
                  ? `${Number(latestRun.throughputTps).toFixed(2)} TPS`
                  : 'Unavailable'
            }
            subtext={
              latestRun ? `${latestRun.totalTransactions} txns processed` : 'Run data unavailable'
            }
            icon={Zap}
            accent="cyan"
          />
          <StatCard
            label="Global Accounts"
            value="Unavailable"
            subtext="No global list endpoint in backend"
            icon={Users}
            accent="purple"
          />
        </div>

        {/* Own-Account Status Breakdown (only from /api/accounts/my-accounts) */}
        <GlassCard>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Admin-Owned Account Breakdown
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Reflects accounts returned by <code>GET /api/accounts/my-accounts</code> for your
                authenticated user.
              </p>
            </div>
            <Link to="/admin/accounts">
              <PrimaryButton variant="secondary" icon={ShieldAlert} className="text-xs">
                Manage Account Status
              </PrimaryButton>
            </Link>
          </div>

          {loading ? (
            <SkeletonLoader rows={2} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
                <p className="text-xs text-[#94A3B8]">Total Owned</p>
                <p className="mt-1 text-xl font-bold text-[#F8FAFC]">{myAccounts.length}</p>
              </div>
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3.5">
                <p className="text-xs text-emerald-300">Active</p>
                <p className="mt-1 text-xl font-bold text-emerald-200">{activeCount}</p>
              </div>
              <div className="rounded-xl border border-amber-400/20 bg-amber-500/[0.06] p-3.5">
                <p className="text-xs text-amber-300">Inactive</p>
                <p className="mt-1 text-xl font-bold text-amber-200">{inactiveCount}</p>
              </div>
              <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.06] p-3.5">
                <p className="text-xs text-rose-300">Blocked</p>
                <p className="mt-1 text-xl font-bold text-rose-200">{blockedCount}</p>
              </div>
            </div>
          )}
        </GlassCard>

        {/* Recent Performance Runs Table */}
        <GlassCard>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">Recent Benchmark Runs</h2>
              <p className="text-xs text-[#94A3B8]">
                Historical multi-threaded benchmark results from <code>GET /api/performance/results</code>
              </p>
            </div>
            <Link
              to="/admin/performance"
              className="text-xs font-medium text-[#22D3EE] hover:text-[#60A5FA]"
            >
              Open Performance Monitor →
            </Link>
          </div>

          {loading ? (
            <SkeletonLoader rows={3} />
          ) : perfResults.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">No performance test runs recorded yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="min-w-full divide-y divide-white/10 text-left text-sm">
                <thead className="bg-white/[0.04] text-xs uppercase tracking-wider text-[#94A3B8]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Run ID</th>
                    <th className="px-4 py-3 font-medium">Run Name</th>
                    <th className="px-4 py-3 font-medium">Workers</th>
                    <th className="px-4 py-3 font-medium">Total Txns</th>
                    <th className="px-4 py-3 font-medium">Throughput</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Completed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {perfResults.slice(0, 5).map((run) => (
                    <tr key={run.runId} className="hover:bg-white/[0.04]">
                      <td className="px-4 py-3 font-mono text-xs text-[#CBD5E1]">#{run.runId}</td>
                      <td className="px-4 py-3 text-[#F8FAFC]">{run.runName}</td>
                      <td className="px-4 py-3 text-[#CBD5E1]">{run.workerCount}</td>
                      <td className="px-4 py-3 text-[#CBD5E1]">{run.totalTransactions}</td>
                      <td className="px-4 py-3 font-semibold text-[#22D3EE]">
                        {run.throughputTps} TPS
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={run.testStatus} />
                      </td>
                      <td className="px-4 py-3 text-xs text-[#94A3B8]">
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
    </DashboardLayout>
  );
}
