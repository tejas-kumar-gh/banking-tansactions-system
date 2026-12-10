import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  FileSpreadsheet,
  Landmark,
  PlusCircle,
  Receipt,
  RefreshCw,
  Send,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts } from '../../services/accountService';
import { getTransactionHistory } from '../../services/transactionService';
import { extractApiError, formatCurrency } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import GlassCard from '../../components/common/GlassCard';
import Modal from '../../components/common/Modal';
import PrimaryButton from '../../components/common/PrimaryButton';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import StatusBadge from '../../components/common/StatusBadge';
import AccountCard from '../../components/dashboard/AccountCard';
import TransactionTable from '../../components/dashboard/TransactionTable';
import TransferModal from '../../components/dashboard/TransferModal';
import DashboardLayout from '../../components/layout/DashboardLayout';

// Primary customer overview displaying combined balances, cash-flow breakdown, accounts, and recent ledger activity.
export default function CustomerDashboard() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [txUnavailable, setTxUnavailable] = useState(false);

  const [txFilter, setTxFilter] = useState('ALL'); // ALL | CREDITS | DEBITS
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferInitialMode, setTransferInitialMode] = useState('IMPS');
  const [actionModal, setActionModal] = useState(null); // 'BILLS' | 'LOAN' | null

  // Fetches customer accounts, then aggregates and deduplicates transaction history across every owned account.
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

  const activeAccountCount = useMemo(
    () => accounts.filter((a) => a.accountStatus === 'ACTIVE').length,
    [accounts]
  );

  const primaryAccount = useMemo(
    () => accounts.find((a) => a.accountStatus === 'ACTIVE') || accounts[0] || null,
    [accounts]
  );

  const accountMap = useMemo(() => {
    const map = {};
    accounts.forEach((acc) => {
      map[acc.accountId] = acc.accountNumber;
    });
    return map;
  }, [accounts]);

  const ownedAccountIdSet = useMemo(
    () => new Set(accounts.map((acc) => acc.accountId)),
    [accounts]
  );

  const recentBeneficiaries = useMemo(() => {
    const seen = new Set();
    transactions.forEach((tx) => {
      if (tx.transactionType === 'TRANSFER' && tx.destinationAccountId) {
        const mapped = accountMap[tx.destinationAccountId];
        if (mapped) seen.add(mapped);
      }
    });
    return Array.from(seen);
  }, [transactions, accountMap]);

  // Group successful transactions by month to render credit vs. debit cash-flow bars.
  const monthlyCashFlow = useMemo(() => {
    const buckets = new Map();

    transactions.forEach((tx) => {
      if (tx.transactionStatus !== 'SUCCESS' || !tx.createdAt) return;
      const date = new Date(tx.createdAt);
      if (Number.isNaN(date.getTime())) return;

      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        year: '2-digit',
      }).format(date);

      if (!buckets.has(key)) {
        buckets.set(key, { key, label, credits: 0, debits: 0 });
      }
      const entry = buckets.get(key);
      const amount = Number(tx.amount || 0);

      const isIncomingTransfer =
        tx.transactionType === 'TRANSFER' &&
        ownedAccountIdSet.has(tx.destinationAccountId) &&
        !ownedAccountIdSet.has(tx.sourceAccountId);

      if (tx.transactionType === 'DEPOSIT' || isIncomingTransfer) {
        entry.credits += amount;
      } else if (tx.transactionType === 'WITHDRAWAL' || tx.transactionType === 'TRANSFER') {
        entry.debits += amount;
      }
    });

    const sortedMonths = Array.from(buckets.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-6);

    const maxValue = sortedMonths.reduce(
      (max, item) => Math.max(max, item.credits, item.debits),
      0
    );

    return { months: sortedMonths, maxValue };
  }, [transactions, ownedAccountIdSet]);

  const filteredRecentTransactions = useMemo(() => {
    const filtered = transactions.filter((tx) => {
      if (txFilter === 'ALL') return true;
      const isCredit =
        tx.transactionType === 'DEPOSIT' ||
        (tx.transactionType === 'TRANSFER' &&
          ownedAccountIdSet.has(tx.destinationAccountId) &&
          !ownedAccountIdSet.has(tx.sourceAccountId));

      if (txFilter === 'CREDITS') return isCredit;
      return !isCredit;
    });
    return filtered.slice(0, 6);
  }, [transactions, txFilter, ownedAccountIdSet]);

  const openTransferDrawer = (mode = 'IMPS') => {
    setTransferInitialMode(mode);
    setTransferModalOpen(true);
  };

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
        {/* Hero Dark Balance Card + Summary */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-[#1E1E1E] bg-[#090909] p-6 text-white shadow-sm lg:col-span-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                    Total Available Balance
                  </span>
                  {primaryAccount && <StatusBadge status={primaryAccount.accountStatus} />}
                </div>
                <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                  {loading ? '—' : formatCurrency(totalBalance)}
                </p>
                <p className="mt-2 text-xs text-neutral-400">
                  Across{' '}
                  <span className="font-semibold tabular-nums text-white">{accounts.length}</span>{' '}
                  account{accounts.length === 1 ? '' : 's'} ({activeAccountCount} active)
                  {primaryAccount && (
                    <>
                      {' '}
                      • Primary:{' '}
                      <span className="font-mono text-neutral-200">
                        {primaryAccount.accountNumber}
                      </span>
                    </>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <PrimaryButton
                  icon={Send}
                  onClick={() => openTransferDrawer('IMPS')}
                  disabled={loading || accounts.length === 0}
                >
                  Transfer Money
                </PrimaryButton>
                <Link to="/deposit">
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#2E2E2E] bg-[#1E1E1E] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2A2A2A]"
                  >
                    <ArrowDownLeft className="h-4 w-4 text-[#F26522]" />
                    <span>Deposit</span>
                  </button>
                </Link>
              </div>
            </div>

            {primaryAccount && (
              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#1E1E1E] pt-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-neutral-400">Primary Account Balance</p>
                  <p className="mt-1 font-semibold tabular-nums text-white">
                    {formatCurrency(primaryAccount.balance)}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-400">Customer ID</p>
                  <p className="mt-1 font-mono font-semibold tabular-nums text-white">
                    #{user?.customerId ?? primaryAccount.customerId ?? '—'}
                  </p>
                </div>
                <div>
                  <p className="text-neutral-400">Ledger Transactions</p>
                  <p className="mt-1 font-semibold tabular-nums text-white">
                    {loading ? '—' : txUnavailable ? 'Unavailable' : transactions.length}
                  </p>
                </div>
              </div>
            )}
          </div>

          <GlassCard padding="p-6" className="flex flex-col justify-between lg:col-span-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-[#6B7280]">
                  Account Operations
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
                  <Wallet className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-lg font-bold text-[#090909]">Direct Banking Controls</p>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                Execute idempotent deposits, withdrawals, or open a new account backed by MySQL
                pessimistic locking.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Link to="/withdraw">
                <PrimaryButton variant="secondary" icon={ArrowUpRight} className="w-full text-xs">
                  Withdraw
                </PrimaryButton>
              </Link>
              <Link to="/accounts">
                <PrimaryButton variant="accent" icon={PlusCircle} className="w-full text-xs">
                  New Account
                </PrimaryButton>
              </Link>
            </div>
          </GlassCard>
        </div>

        {/* Four Quick-Action Cards */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#6B7280]">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => openTransferDrawer('IMPS')}
              className="group flex items-start gap-3.5 rounded-xl border border-[#E5E7EB] bg-white p-4 text-left shadow-xs transition-all hover:border-[#F26522]/40 hover:shadow-sm"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
                <ArrowLeftRight className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#090909] group-hover:text-[#F26522]">
                  NEFT / RTGS / IMPS
                </p>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Send funds to any active account
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActionModal('BILLS')}
              className="group flex items-start gap-3.5 rounded-xl border border-[#E5E7EB] bg-white p-4 text-left shadow-xs transition-all hover:border-[#F26522]/40 hover:shadow-sm"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
                <Receipt className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#090909] group-hover:text-[#F26522]">
                  Pay Bills
                </p>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Utilities, cards & account debits
                </p>
              </div>
            </button>

            <Link
              to="/transactions"
              className="group flex items-start gap-3.5 rounded-xl border border-[#E5E7EB] bg-white p-4 text-left shadow-xs transition-all hover:border-[#F26522]/40 hover:shadow-sm"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#090909] group-hover:text-[#F26522]">
                  Account Statement
                </p>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Inspect complete ledger history
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setActionModal('LOAN')}
              className="group flex items-start gap-3.5 rounded-xl border border-[#E5E7EB] bg-white p-4 text-left shadow-xs transition-all hover:border-[#F26522]/40 hover:shadow-sm"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
                <Landmark className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#090909] group-hover:text-[#F26522]">
                  Loan Origination
                </p>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Credit facilities & account eligibility
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Monthly Cash-Flow Comparison (Tailwind-styled bars from real transactions) */}
        <GlassCard>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#090909]">
                Monthly Cash-Flow Comparison
              </h2>
              <p className="text-xs text-[#6B7280]">
                Successful credits vs. debits aggregated from your real account transaction ledger.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#4B5563]">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
                Credits
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#4B5563]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#090909]" />
                Debits
              </span>
            </div>
          </div>

          {loading ? (
            <SkeletonLoader rows={2} />
          ) : txUnavailable ? (
            <p className="text-sm text-[#6B7280]">
              Cash-flow summary is temporarily unavailable while transaction history cannot load.
            </p>
          ) : monthlyCashFlow.months.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No cash-flow activity yet"
              description="Complete a deposit, withdrawal, or transfer to see monthly credit and debit bars."
            />
          ) : (
            <div className="space-y-4">
              {monthlyCashFlow.months.map((item) => {
                const creditPct =
                  monthlyCashFlow.maxValue > 0
                    ? Math.round((item.credits / monthlyCashFlow.maxValue) * 100)
                    : 0;
                const debitPct =
                  monthlyCashFlow.maxValue > 0
                    ? Math.round((item.debits / monthlyCashFlow.maxValue) * 100)
                    : 0;

                return (
                  <div key={item.key} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#090909]">{item.label}</span>
                      <div className="flex items-center gap-4 tabular-nums">
                        <span className="font-medium text-emerald-600">
                          +{formatCurrency(item.credits)}
                        </span>
                        <span className="font-medium text-[#090909]">
                          -{formatCurrency(item.debits)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F8F9FA]">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                          style={{ width: `${item.credits > 0 ? Math.max(creditPct, 3) : 0}%` }}
                        />
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F8F9FA]">
                        <div
                          className="h-full rounded-full bg-[#090909] transition-all duration-300"
                          style={{ width: `${item.debits > 0 ? Math.max(debitPct, 3) : 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>

        {/* Account Overview */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#090909]">Account Overview</h2>
            <Link
              to="/accounts"
              className="text-xs font-semibold text-[#F26522] transition-colors hover:text-[#D95314]"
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

        {/* Recent Transactions with All / Credits / Debits filter */}
        <section className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-base font-semibold text-[#090909]">Recent Transactions</h2>
              <div
                className="inline-flex rounded-xl border border-[#E5E7EB] bg-white p-1"
                role="tablist"
                aria-label="Filter recent transactions"
              >
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'CREDITS', label: 'Credits' },
                  { id: 'DEBITS', label: 'Debits' },
                ].map((tab) => {
                  const active = txFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTxFilter(tab.id)}
                      className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#090909] text-white'
                          : 'text-[#6B7280] hover:text-[#090909]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <Link
              to="/transactions"
              className="text-xs font-semibold text-[#F26522] transition-colors hover:text-[#D95314]"
            >
              View full history →
            </Link>
          </div>

          {loading ? (
            <SkeletonLoader rows={3} />
          ) : txUnavailable ? (
            <GlassCard>
              <p className="text-sm text-[#6B7280]">
                Transaction history is temporarily unavailable. Please try refreshing.
              </p>
            </GlassCard>
          ) : (
            <TransactionTable
              transactions={filteredRecentTransactions}
              accountMap={accountMap}
              emptyTitle="No matching recent transactions"
              emptyDescription="Once you deposit, withdraw, or transfer funds, matching activity will appear here."
            />
          )}
        </section>
      </div>

      <TransferModal
        isOpen={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        accounts={accounts}
        recentBeneficiaries={recentBeneficiaries}
        initialMode={transferInitialMode}
        onTransferSuccess={loadDashboard}
      />

      <Modal
        isOpen={actionModal === 'BILLS'}
        onClose={() => setActionModal(null)}
        title="Pay Bills"
        subtitle="Settle utility or card obligations using your active bank account."
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4 text-xs leading-relaxed text-[#4B5563]">
            Direct third-party biller APIs are not configured on the backend. To debit an account
            for a payment or send funds to a biller account, use the real Withdraw or Transfer
            endpoints.
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <PrimaryButton
              variant="secondary"
              onClick={() => {
                setActionModal(null);
                navigate('/withdraw');
              }}
              className="flex-1"
            >
              Go to Withdraw
            </PrimaryButton>
            <PrimaryButton
              onClick={() => {
                setActionModal(null);
                openTransferDrawer('NEFT');
              }}
              className="flex-1"
            >
              Transfer to Biller
            </PrimaryButton>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={actionModal === 'LOAN'}
        onClose={() => setActionModal(null)}
        title="Loan Origination"
        subtitle="Newgen Digital Lending & Account Services"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4 text-xs leading-relaxed text-[#4B5563]">
            Loan origination endpoints are not exposed by the current backend service. You can
            manage or open new deposit accounts in{' '}
            <strong className="text-[#090909]">My Accounts</strong> using the real account
            creation API.
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <PrimaryButton
              variant="secondary"
              onClick={() => setActionModal(null)}
              className="flex-1"
            >
              Close
            </PrimaryButton>
            <PrimaryButton
              onClick={() => {
                setActionModal(null);
                navigate('/accounts');
              }}
              className="flex-1"
            >
              Open My Accounts
            </PrimaryButton>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
