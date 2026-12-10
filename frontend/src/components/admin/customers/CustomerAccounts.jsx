import { Calendar, CreditCard, Wallet } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import EmptyState from '../../common/EmptyState';
import GlassCard from '../../common/GlassCard';
import StatusBadge from '../../common/StatusBadge';

// Displays the grid of bank accounts belonging to a customer in the admin detail view.
export default function CustomerAccounts({ accounts = [] }) {
  return (
    <GlassCard padding="p-6" className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#090909]">
            Customer Accounts ({accounts.length})
          </h2>
          <p className="text-xs text-[#6B7280]">
            All bank accounts linked to this customer and their current operational statuses.
          </p>
        </div>
      </div>

      {accounts.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No accounts found"
          description="This customer has not opened any bank accounts yet."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {accounts.map((account) => (
            <div
              key={account.accountNumber}
              className="flex flex-col justify-between gap-4 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-5 transition-all duration-150 hover:border-[#D1D5DB] hover:bg-white hover:shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
                      Account Number
                    </p>
                    <p className="truncate font-mono text-sm font-semibold tabular-nums text-[#090909]">
                      {account.accountNumber}
                    </p>
                  </div>
                </div>
                <StatusBadge status={account.accountStatus} />
              </div>

              <div>
                <p className="text-xs text-[#6B7280]">Current Balance</p>
                <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-[#090909]">
                  {formatCurrency(account.balance)}
                </p>
              </div>

              {account.createdAt && (
                <div className="flex items-center gap-1.5 border-t border-[#E5E7EB] pt-3 text-xs tabular-nums text-[#6B7280]">
                  <Calendar className="h-3.5 w-3.5 text-[#9CA3AF]" />
                  <span>Opened {formatDateTime(account.createdAt)}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}
