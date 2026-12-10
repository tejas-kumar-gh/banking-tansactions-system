import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  History,
  RefreshCw,
} from 'lucide-react';
import { useNotification } from '../../../hooks/useNotification';
import { getAdminCustomerTransactions } from '../../../services/adminCustomerService';
import { extractApiError, formatCurrency, formatDateTime } from '../../../utils/formatters';
import EmptyState from '../../common/EmptyState';
import GlassCard from '../../common/GlassCard';
import LoadingState from '../../common/LoadingState';
import Pagination from '../../common/Pagination';
import PrimaryButton from '../../common/PrimaryButton';
import StatusBadge from '../../common/StatusBadge';

const PAGE_SIZE = 20;

// Classifies each transaction as Deposit, Withdrawal, Incoming, Outgoing, or Self Transfer
// by comparing source and destination account numbers against the customer's owned accounts.
function resolveTransactionClassification(tx, ownedAccountSet) {
  const type = (tx.transactionType || '').toUpperCase();

  if (type === 'DEPOSIT') {
    return {
      label: 'Deposit',
      direction: 'credit',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: ArrowDownLeft,
    };
  }

  if (type === 'WITHDRAWAL') {
    return {
      label: 'Withdrawal',
      direction: 'debit',
      badgeClass: 'bg-[#FFF3EB] text-[#D95314] border-[#F26522]/25',
      icon: ArrowUpRight,
    };
  }

  if (type === 'TRANSFER') {
    const isSourceOwned = Boolean(
      tx.sourceAccountNumber && ownedAccountSet.has(tx.sourceAccountNumber)
    );
    const isDestOwned = Boolean(
      tx.destinationAccountNumber && ownedAccountSet.has(tx.destinationAccountNumber)
    );

    if (isSourceOwned && isDestOwned) {
      return {
        label: 'Self Transfer',
        direction: 'neutral',
        badgeClass: 'bg-slate-100 text-[#090909] border-[#E5E7EB]',
        icon: ArrowLeftRight,
      };
    }

    if (isDestOwned) {
      return {
        label: 'Incoming Transfer',
        direction: 'credit',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: ArrowDownLeft,
      };
    }

    if (isSourceOwned) {
      return {
        label: 'Outgoing Transfer',
        direction: 'debit',
        badgeClass: 'bg-[#FFF3EB] text-[#D95314] border-[#F26522]/25',
        icon: ArrowUpRight,
      };
    }

    return {
      label: 'Transfer',
      direction: 'neutral',
      badgeClass: 'bg-slate-100 text-[#090909] border-[#E5E7EB]',
      icon: ArrowLeftRight,
    };
  }

  return {
    label: type || 'UNKNOWN',
    direction: 'neutral',
    badgeClass: 'bg-gray-100 text-gray-700 border-[#E5E7EB]',
    icon: ArrowLeftRight,
  };
}

// Paginated admin view of all transactions across a customer's accounts, including failure reasons.
export default function CustomerTransactionHistory({ customerId, accounts = [] }) {
  const { notify } = useNotification();

  const [transactions, setTransactions] = useState([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const ownedAccountSet = useMemo(
    () => new Set(accounts.map((acc) => acc.accountNumber).filter(Boolean)),
    [accounts]
  );

  // Fetches one page of transactions for the target customer.
  const loadTransactions = useCallback(
    async (targetCustomerId, targetPage) => {
      if (!targetCustomerId) return;
      setLoading(true);
      setError('');
      try {
        const data = await getAdminCustomerTransactions(
          targetCustomerId,
          targetPage,
          PAGE_SIZE
        );
        setTransactions(Array.isArray(data) ? data : []);
      } catch (err) {
        const message = extractApiError(err, 'Failed to load customer transaction history.');
        setError(message);
        notify.error(message, 'Transaction History Error');
      } finally {
        setLoading(false);
      }
    },
    [notify]
  );

  // Reset pagination to page 0 whenever the inspected customer changes.
  useEffect(() => {
    setPage(0);
  }, [customerId]);

  // Load the current page whenever customerId or page changes.
  useEffect(() => {
    loadTransactions(customerId, page);
  }, [customerId, page, loadTransactions]);

  return (
    <GlassCard padding="p-6" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#090909]">
            Customer Transaction History
          </h2>
          <p className="text-xs text-[#6B7280]">
            Incoming and outgoing transactions across all accounts owned by this customer.
          </p>
        </div>

        <PrimaryButton
          variant="secondary"
          icon={RefreshCw}
          onClick={() => loadTransactions(customerId, page)}
          disabled={loading}
          className="self-start text-xs sm:self-auto"
        >
          Refresh
        </PrimaryButton>
      </div>

      {/* Classification Legend */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
        <span className="font-medium text-[#4B5563]">Types:</span>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
          <ArrowDownLeft className="h-3 w-3" /> Deposit / Incoming Transfer
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#F26522]/25 bg-[#FFF3EB] px-2.5 py-0.5 text-[11px] font-medium text-[#D95314]">
          <ArrowUpRight className="h-3 w-3" /> Withdrawal / Outgoing Transfer
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-[#090909]">
          <ArrowLeftRight className="h-3 w-3" /> Self Transfer
        </span>
      </div>

      {loading ? (
        <LoadingState variant="table" rows={5} label="Loading customer transactions" />
      ) : error ? (
        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <PrimaryButton
            variant="secondary"
            icon={RefreshCw}
            onClick={() => loadTransactions(customerId, page)}
            className="self-start text-xs sm:self-auto"
          >
            Retry
          </PrimaryButton>
        </div>
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={History}
          title={page === 0 ? 'No transactions found' : 'No more transactions'}
          description={
            page === 0
              ? 'This customer has no recorded deposits, withdrawals, or transfers yet.'
              : 'There are no transactions on this page.'
          }
          action={
            page > 0 ? (
              <PrimaryButton
                variant="secondary"
                onClick={() => setPage(0)}
                className="text-xs"
              >
                Back to First Page
              </PrimaryButton>
            ) : null
          }
        />
      ) : (
        <>
          {/* Desktop / Tablet Table */}
          <div className="hidden overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white md:block">
            <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
              <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3 font-medium">Transaction ID</th>
                  <th className="px-4 py-3 font-medium">Transaction Type</th>
                  <th className="px-4 py-3 font-medium">Source Account</th>
                  <th className="px-4 py-3 font-medium">Destination Account</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Transaction Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {transactions.map((tx, index) => {
                  const classification = resolveTransactionClassification(tx, ownedAccountSet);
                  const TypeIcon = classification.icon;
                  const statusUpper = (tx.transactionStatus || '').toUpperCase();
                  const isFailed = statusUpper === 'FAILED' || statusUpper === 'REJECTED';
                  const isCredit = !isFailed && classification.direction === 'credit';
                  const isDebit = !isFailed && classification.direction === 'debit';

                  const amountColor = isFailed
                    ? 'text-red-600'
                    : isCredit
                      ? 'text-emerald-600'
                      : 'text-[#090909]';

                  const amountPrefix = isCredit ? '+' : isDebit ? '-' : '';

                  return (
                    <tr
                      key={`${tx.transactionId || 'tx'}-${index}`}
                      className="transition-colors hover:bg-[#F8F9FA]"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4B5563]">
                        {tx.transactionId || '—'}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${classification.badgeClass}`}
                        >
                          <TypeIcon className="h-3.5 w-3.5" />
                          {classification.label}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4B5563]">
                        {tx.sourceAccountNumber || '—'}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4B5563]">
                        {tx.destinationAccountNumber || '—'}
                      </td>

                      <td
                        className={`whitespace-nowrap px-4 py-3 font-semibold tabular-nums ${amountColor}`}
                      >
                        {amountPrefix}
                        {formatCurrency(tx.amount)}
                      </td>

                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          <StatusBadge status={tx.transactionStatus} />
                          {tx.failureReason && (
                            <p className="max-w-xs text-[11px] leading-snug text-red-600">
                              {tx.failureReason}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-[#6B7280]">
                        {formatDateTime(tx.transactionDate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="space-y-3 md:hidden">
            {transactions.map((tx, index) => {
              const classification = resolveTransactionClassification(tx, ownedAccountSet);
              const TypeIcon = classification.icon;
              const statusUpper = (tx.transactionStatus || '').toUpperCase();
              const isFailed = statusUpper === 'FAILED' || statusUpper === 'REJECTED';
              const isCredit = !isFailed && classification.direction === 'credit';
              const isDebit = !isFailed && classification.direction === 'debit';

              return (
                <div
                  key={`${tx.transactionId || 'tx'}-${index}`}
                  className="space-y-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${classification.badgeClass}`}
                    >
                      <TypeIcon className="h-3 w-3" />
                      {classification.label}
                    </span>
                    <StatusBadge status={tx.transactionStatus} />
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#6B7280] truncate">
                      {tx.transactionId || '—'}
                    </span>
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        isFailed
                          ? 'text-red-600'
                          : isCredit
                            ? 'text-emerald-600'
                            : 'text-[#090909]'
                      }`}
                    >
                      {isCredit ? '+' : isDebit ? '-' : ''}
                      {formatCurrency(tx.amount)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-[#E5E7EB] pt-2 text-[11px] text-[#4B5563]">
                    <div>
                      <span className="block text-[#6B7280]">Source</span>
                      <span className="font-mono">{tx.sourceAccountNumber || '—'}</span>
                    </div>
                    <div>
                      <span className="block text-[#6B7280]">Destination</span>
                      <span className="font-mono">{tx.destinationAccountNumber || '—'}</span>
                    </div>
                  </div>

                  {tx.failureReason && (
                    <p className="text-[11px] text-red-600">{tx.failureReason}</p>
                  )}

                  <p className="text-[11px] tabular-nums text-[#6B7280]">
                    {formatDateTime(tx.transactionDate)}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )}

      {(transactions.length > 0 || page > 0) && !loading && !error && (
        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          itemCount={transactions.length}
          loading={loading}
          onPageChange={setPage}
          itemLabel="transaction"
        />
      )}
    </GlassCard>
  );
}
