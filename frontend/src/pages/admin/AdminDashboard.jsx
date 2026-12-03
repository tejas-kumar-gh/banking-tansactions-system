import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Database,
  FileText,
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
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/reports">
            <PrimaryButton icon={FileText}>Open Reports</PrimaryButton>
          </Link>
          <PrimaryButton variant="secondary" icon={RefreshCw} onClick={loadAdminOverview} disabled={loading}>
            Refresh
          </PrimaryButton>
        </div>
      }
    >
      <div className="space-y-6">
        {/* API Availability Notice */}
        <GlassCard className="border-[#E5E7EB] bg-white" padding="p-4">
          <div className="flex items-start gap-3 text-xs leading-relaxed text-[#4B5563]">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFF3EB] text-[#F26522]">
              <Info className="h-4 w-4" />
            </div>
            <div>
              <span className="font-semibold text-[#090909]">Backend API Scope:</span>{' '}
              The Spring Boot backend provides{' '}
              <code className="rounded bg-[#F8F9FA] px-1.5 py-0.5 font-mono text-[#090909]">
                GET /api/accounts/my-accounts
              </code>
              ,{' '}
              <code className="rounded bg-[#F8F9FA] px-1.5 py-0.5 font-mono text-[#090909]">
                PATCH /api/accounts/{'{accountNumber}'}/status
              </code>
              ,{' '}
              <code className="rounded bg-[#F8F9FA] px-1.5 py-0.5 font-mono text-[#090909]">
                GET /api/health/db
              </code>
              ,{' '}
              <code className="rounded bg-[#F8F9FA] px-1.5 py-0.5 font-mono text-[#090909]">
                /api/performance/*
              </code>
              , and{' '}
              <code className="rounded bg-[#F8F9FA] px-1.5 py-0.5 font-mono text-[#090909]">
                /api/admin/reports/*
              </code>
              .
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
            accent="orange"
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
            accent="orange"
          />
          <StatCard
            label="Global Accounts"
            value="Unavailable"
            subtext="Use Admin Reports for volume metrics"
            icon={Users}
            accent="dark"
          />
        </div>

        {/* Own-Account Status Breakdown */}
        <GlassCard>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#090909]">
                Admin-Owned Account Breakdown
              </h2>
              <p className="text-xs text-[#6B7280]">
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
              <div className="rounded-xl border border-[#1E1E1E] bg-[#090909] p-3.5 text-white">
                <p className="text-xs text-neutral-400">Total Owned</p>
                <p className="mt-1 text-xl font-bold tabular-nums">{myAccounts.length}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                <p className="text-xs font-medium text-emerald-700">Active</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-emerald-900">
                  {activeCount}
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
                <p className="text-xs font-medium text-amber-700">Inactive</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-amber-900">
                  {inactiveCount}
                </p>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5">
                <p className="text-xs font-medium text-red-700">Blocked</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-red-900">
                  {blockedCount}
                </p>
              </div>
            </div>
          )}
        </GlassCard>

        {/* Recent Performance Runs Table */}
        <GlassCard>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#090909]">Recent Benchmark Runs</h2>
              <p className="text-xs text-[#6B7280]">
                Historical multi-threaded benchmark results from <code>GET /api/performance/results</code>
              </p>
            </div>
            <Link
              to="/admin/performance"
              className="text-xs font-semibold text-[#F26522] hover:text-[#D95314]"
            >
              Open Performance Monitor →
            </Link>
          </div>

          {loading ? (
            <SkeletonLoader rows={3} />
          ) : perfResults.length === 0 ? (
            <p className="text-sm text-[#6B7280]">No performance test runs recorded yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
              <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
                <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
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
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  {perfResults.slice(0, 5).map((run) => (
                    <tr key={run.runId} className="hover:bg-[#F8F9FA]">
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#4B5563]">
                        #{run.runId}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#090909]">{run.runName}</td>
                      <td className="px-4 py-3 tabular-nums text-[#4B5563]">{run.workerCount}</td>
                      <td className="px-4 py-3 tabular-nums text-[#4B5563]">
                        {run.totalTransactions}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums text-[#F26522]">
                        {run.throughputTps} TPS
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={run.testStatus} />
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[#6B7280]">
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
