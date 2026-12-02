import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  History,
  PlusCircle,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts } from '../../services/accountService';
import { getTransactionHistory } from '../../services/transactionService';
import { extractApiError, formatCurrency } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import GlassCard from '../../components/common/GlassCard';
import PrimaryButton from '../../components/common/PrimaryButton';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import AccountCard from '../../components/dashboard/AccountCard';
import StatCard from '../../components/dashboard/StatCard';
import TransactionTable from '../../components/dashboard/TransactionTable';
import DashboardLayout from '../../components/layout/DashboardLayout';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const { notify } = useNotification();

  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [txUnavailable, setTxUnavailable] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setTxUnavailable(false);

    try {
      const accountList = await getMyAccounts();
      const safeAccounts = Array.isArray(accountList) ? accountList : [];
      setAccounts(safeAccounts);

      if (safeAccounts.length === 0) {
        setTransactions([]);
        return;
      }

      try {
        const historyResults = await Promise.all(
          safeAccounts.map((acc) => getTransactionHistory(acc.accountNumber))
        );
        const dedupedMap = new Map();
        historyResults.flat().forEach((tx) => {
          if (tx && tx.transactionId) {
            dedupedMap.set(tx.transactionId, tx);
          }
        });

        const sorted = Array.from(dedupedMap.values()).sort((a, b) => {
          const timeA = new Date(a.createdAt || 0).getTime();
          const timeB = new Date(b.createdAt || 0).getTime();
          return timeB - timeA;
        });

        setTransactions(sorted);
      } catch {
        setTxUnavailable(true);
        setTransactions([]);
      }
    } catch (err) {
      notify.error(extractApiError(err, 'Could not load your banking dashboard.'), 'Load Failed');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalBalance = useMemo(
    () => accounts.reduce((sum, acc) => sum + Number(acc.balance || 0), 0),
    [accounts]
  );

  const accountMap = useMemo(() => {
    const map = {};
    accounts.forEach((acc) => {
      map[acc.accountId] = acc.accountNumber;
    });
    return map;
  }, [accounts]);

  const recentTransactions = useMemo(() => transactions.slice(0, 6), [transactions]);

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle={`Welcome back${user?.fullName ? `, ${user.fullName}` : ''}. Manage your accounts and transactions.`}
      actions={
        <PrimaryButton variant="secondary" icon={RefreshCw} onClick={loadDashboard} disabled={loading}>
          Refresh
        </PrimaryButton>
      }
    >
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label="Total Balance"
            value={loading ? '—' : formatCurrency(totalBalance)}
            subtext={`Across ${accounts.length} account${accounts.length === 1 ? '' : 's'}`}
            icon={Wallet}
            accent="cyan"
          />
          <StatCard
            label="My Accounts"
            value={loading ? '—' : accounts.length}
            subtext={`${accounts.filter((a) => a.accountStatus === 'ACTIVE').length} active`}
            icon={PlusCircle}
            accent="blue"
          />
          <StatCard
            label="Total Transactions"
            value={loading ? '—' : txUnavailable ? 'Unavailable' : transactions.length}
            subtext={
              txUnavailable
                ? 'Could not retrieve history'
                : 'Loaded from your account ledgers'
            }
            icon={History}
            accent="purple"
          />
        </div>

        {/* Quick Actions */}
        <GlassCard padding="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">Quick Actions</h2>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Execute idempotent deposits, withdrawals, and instant transfers.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap">
              <Link to="/deposit">
                <PrimaryButton icon={ArrowDownLeft} className="w-full sm:w-auto">
                  Deposit
                </PrimaryButton>
              </Link>
              <Link to="/withdraw">
                <PrimaryButton variant="secondary" icon={ArrowUpRight} className="w-full sm:w-auto">
                  Withdraw
                </PrimaryButton>
              </Link>
              <Link to="/transfer">
                <PrimaryButton variant="accent" icon={ArrowLeftRight} className="w-full sm:w-auto">
                  Transfer
                </PrimaryButton>
              </Link>
            </div>
          </div>
        </GlassCard>

        {/* Account Overview */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F8FAFC]">Account Overview</h2>
            <Link
              to="/accounts"
              className="text-xs font-medium text-[#22D3EE] transition-colors hover:text-[#60A5FA]"
            >
              Manage all accounts →
            </Link>
          </div>

          {loading ? (
            <SkeletonLoader rows={2} />
          ) : accounts.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No bank accounts yet"
              description="Open your first account to start depositing, withdrawing, and transferring funds."
              action={
                <Link to="/accounts">
                  <PrimaryButton icon={PlusCircle}>Create Account</PrimaryButton>
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {accounts.map((acc) => (
                <AccountCard
                  key={acc.accountId || acc.accountNumber}
                  account={acc}
                  customerEmail={user?.email}
                />
              ))}
            </div>
          )}
        </section>

        {/* Recent Transactions */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F8FAFC]">Recent Transactions</h2>
            <Link
              to="/transactions"
              className="text-xs font-medium text-[#22D3EE] transition-colors hover:text-[#60A5FA]"
            >
              View full history →
            </Link>
          </div>

          {loading ? (
            <SkeletonLoader rows={3} />
          ) : txUnavailable ? (
            <GlassCard>
              <p className="text-sm text-[#94A3B8]">
                Transaction history is temporarily unavailable. Please try refreshing.
              </p>
            </GlassCard>
          ) : (
            <TransactionTable
              transactions={recentTransactions}
              accountMap={accountMap}
              emptyTitle="No recent transactions"
              emptyDescription="Once you deposit, withdraw, or transfer funds, your recent activity will appear here."
            />
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
