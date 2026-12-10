import { ArrowLeftRight } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import EmptyState from '../common/EmptyState';
import StatusBadge from '../common/StatusBadge';

function formatAccountRef(accountId, accountMap) {
  if (accountId === null || accountId === undefined) {
    return '—';
  }
  if (accountMap && accountMap[accountId]) {
    return accountMap[accountId];
  }
  return `Acct #${accountId}`;
}

// Tabular display of customer transactions with optional account-number lookup mapping.
export default function TransactionTable({
  transactions = [],
  accountMap = {},
  compact = false,
  emptyTitle = 'No transactions found',
  emptyDescription = 'Transactions for your selected account will appear here once processed.',
}) {
  if (!transactions.length) {
    return (
      <EmptyState
        icon={ArrowLeftRight}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white shadow-xs">
      <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
        <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
          <tr>
            <th className="px-4 py-3 font-medium">Transaction ID</th>
            <th className="px-4 py-3 font-medium">Type</th>
            {!compact && <th className="px-4 py-3 font-medium">Source Account</th>}
            {!compact && <th className="px-4 py-3 font-medium">Destination Account</th>}
            <th className="px-4 py-3 font-medium">Amount</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Date & Time</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5E7EB]">
          {transactions.map((tx) => {
            const isFailed = tx.transactionStatus === 'FAILED' || tx.transactionStatus === 'REJECTED';
            const isSuccessCredit =
              tx.transactionStatus === 'SUCCESS' && tx.transactionType === 'DEPOSIT';

            const amountClass = isFailed
              ? 'text-red-600'
              : isSuccessCredit
                ? 'text-emerald-600'
                : 'text-[#090909]';

            return (
              <tr
                key={tx.transactionId || tx.transactionRecordId}
                className="transition-colors hover:bg-[#F8F9FA]"
              >
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4B5563]">
                  {tx.transactionId}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <StatusBadge status={tx.transactionType} showDot={false} />
                </td>
                {!compact && (
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4B5563]">
                    {formatAccountRef(tx.sourceAccountId, accountMap)}
                  </td>
                )}
                {!compact && (
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4B5563]">
                    {formatAccountRef(tx.destinationAccountId, accountMap)}
                  </td>
                )}
                <td className={`whitespace-nowrap px-4 py-3 font-semibold tabular-nums ${amountClass}`}>
                  {isSuccessCredit ? '+' : ''}
                  {formatCurrency(tx.amount)}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <StatusBadge status={tx.transactionStatus} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-[#6B7280]">
                  {formatDateTime(tx.createdAt)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
