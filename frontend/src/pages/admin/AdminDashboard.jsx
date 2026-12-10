import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  Clock,
  CreditCard,
  FileText,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts } from '../../services/accountService';
import { getAdminDashboardSummary } from '../../services/adminDashboardService';
import { extractApiError } from '../../utils/formatters';
import GlassCard from '../../components/common/GlassCard';
import PrimaryButton from '../../components/common/PrimaryButton';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import StatCard from '../../components/dashboard/StatCard';
import DashboardLayout from '../../components/layout/DashboardLayout';

function formatCount(value) {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return '—';
  }
  return new Intl.NumberFormat('en-US').format(num);
}

// Admin overview dashboard displaying system-wide KPIs and admin-owned account breakdowns.
export default function AdminDashboard() {
  const { notify } = useNotification();

  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState('');

  const [myAccounts, setMyAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);

  // Fetches global customer, account, and transaction counts for the KPI cards.
  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const data = await getAdminDashboardSummary();
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid dashboard summary response.');
      }
      setSummary({
        totalCustomers: data.totalCustomers,
        totalAccounts: data.totalAccounts,
        totalTransactions: data.totalTransactions,
        activeAccounts: data.activeAccounts,
        inactiveAccounts: data.inactiveAccounts,
        blockedAccounts: data.blockedAccounts,
      });
    } catch (err) {
      const message = extractApiError(err, 'Failed to load dashboard statistics.');
      setSummary(null);
      setSummaryError(message);
      notify.error(message, 'Load Failed');
    } finally {
      setSummaryLoading(false);
    }
  }, [notify]);

  const loadOwnedAccounts = useCallback(async () => {
    setAccountsLoading(true);
    try {
      const accounts = await getMyAccounts();
      if (Array.isArray(accounts)) {
        setMyAccounts(accounts);
      }
    } catch (err) {
      notify.error(extractApiError(err, 'Failed to load admin overview.'), 'Load Failed');
    } finally {
      setAccountsLoading(false);
    }
  }, [notify]);

  const loadAdminOverview = useCallback(() => {
    loadSummary();
    loadOwnedAccounts();
  }, [loadSummary, loadOwnedAccounts]);

  useEffect(() => {
    loadAdminOverview();
  }, [loadAdminOverview]);

  const activeCount = myAccounts.filter((a) => a.accountStatus === 'ACTIVE').length;
  const inactiveCount = myAccounts.filter((a) => a.accountStatus === 'INACTIVE').length;
  const blockedCount = myAccounts.filter((a) => a.accountStatus === 'BLOCKED').length;

  const statCards = [
    {
      key: 'totalCustomers',
      label: 'Total Customers',
      value: formatCount(summary?.totalCustomers),
      subtext: 'Registered customers',
      icon: Users,
      accent: 'orange',
    },
    {
      key: 'totalAccounts',
      label: 'Total Accounts',
      value: formatCount(summary?.totalAccounts),
      subtext: 'All customer accounts',
      icon: CreditCard,
      accent: 'dark',
    },
    {
      key: 'totalTransactions',
      label: 'Total Transactions',
      value: formatCount(summary?.totalTransactions),
      subtext: 'Processed transactions',
      icon: ArrowLeftRight,
      accent: 'orange',
    },
    {
      key: 'activeAccounts',
      label: 'Active Accounts',
      value: formatCount(summary?.activeAccounts),
      subtext: 'Operational accounts',
      icon: ShieldCheck,
      accent: 'emerald',
    },
    {
      key: 'inactiveAccounts',
      label: 'Inactive Accounts',
      value: formatCount(summary?.inactiveAccounts),
      subtext: 'Dormant or deactivated',
      icon: Clock,
      accent: 'amber',
    },
    {
      key: 'blockedAccounts',
      label: 'Blocked Accounts',
      value: formatCount(summary?.blockedAccounts),
      subtext: 'Restricted accounts',
      icon: Ban,
      accent: 'rose',
    },
  ];

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="System health, benchmark telemetry, and administrative controls."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/customers">
            <PrimaryButton variant="secondary" icon={Users}>
              Customers
            </PrimaryButton>
          </Link>
          <Link to="/admin/reports">
            <PrimaryButton icon={FileText}>Open Reports</PrimaryButton>
          </Link>
          <PrimaryButton
            variant="secondary"
            icon={RefreshCw}
            onClick={loadAdminOverview}
            disabled={summaryLoading || accountsLoading}
          >
            Refresh
          </PrimaryButton>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Dashboard Summary Statistics */}
        {summaryLoading ? (
          <div
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            role="status"
            aria-live="polite"
            aria-label="Loading dashboard statistics"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <GlassCard key={idx} padding="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="h-3 w-28 animate-pulse rounded bg-gray-200" />
                    <div className="h-7 w-16 animate-pulse rounded bg-gray-200" />
                    <div className="h-3 w-24 animate-pulse rounded bg-gray-100" />
                  </div>
                  <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-gray-200" />
                </div>
              </GlassCard>
            ))}
          </div>
        ) : summaryError ? (
          <GlassCard padding="p-5" className="border-red-200 bg-red-50/70">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-sm text-red-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div>
                  <p className="font-semibold text-red-900">Unable to load dashboard statistics</p>
                  <p className="mt-0.5 text-xs text-red-700">{summaryError}</p>
                </div>
              </div>
              <PrimaryButton
                variant="secondary"
                icon={RefreshCw}
                onClick={loadSummary}
                className="self-start text-xs sm:self-auto"
              >
                Retry
              </PrimaryButton>
            </div>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {statCards.map((card) => (
              <StatCard
                key={card.key}
                label={card.label}
                value={card.value}
                subtext={card.subtext}
                icon={card.icon}
                accent={card.accent}
              />
            ))}
          </div>
        )}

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

          {accountsLoading ? (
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
      </div>
    </DashboardLayout>
  );
}
