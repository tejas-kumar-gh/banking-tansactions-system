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
    <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/[0.02]">
      <table className="min-w-full divide-y divide-white/10 text-left text-sm">
        <thead className="bg-white/[0.04] text-xs uppercase tracking-wider text-[#94A3B8]">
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
        <tbody className="divide-y divide-white/10">
          {transactions.map((tx) => (
            <tr
              key={tx.transactionId || tx.transactionRecordId}
              className="transition-colors hover:bg-white/[0.04]"
            >
              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#CBD5E1]">
                {tx.transactionId}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <StatusBadge status={tx.transactionType} showDot={false} />
              </td>
              {!compact && (
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#CBD5E1]">
                  {formatAccountRef(tx.sourceAccountId, accountMap)}
                </td>
              )}
              {!compact && (
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#CBD5E1]">
                  {formatAccountRef(tx.destinationAccountId, accountMap)}
                </td>
              )}
              <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#F8FAFC]">
                {formatCurrency(tx.amount)}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <StatusBadge status={tx.transactionStatus} />
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-xs text-[#94A3B8]">
                {formatDateTime(tx.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
