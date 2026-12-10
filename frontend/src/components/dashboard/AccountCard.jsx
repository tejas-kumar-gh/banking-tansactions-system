import { CreditCard } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import GlassCard from '../common/GlassCard';
import StatusBadge from '../common/StatusBadge';

// Card displaying a customer account's number, status badge, formatted balance, and optional actions.
export default function AccountCard({ account, customerEmail = null, actions = null }) {
  return (
    <GlassCard hover padding="p-5" className="flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
              Account Number
            </p>
            <p className="font-mono text-sm font-semibold tabular-nums text-[#090909]">
              {account.accountNumber}
            </p>
          </div>
        </div>
        <StatusBadge status={account.accountStatus} />
      </div>

      <div>
        <p className="text-xs text-[#6B7280]">Available Balance</p>
        <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-[#090909]">
          {formatCurrency(account.balance)}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3 text-xs text-[#6B7280]">
        <span className="tabular-nums">Customer ID: #{account.customerId}</span>
        {customerEmail && <span className="max-w-[180px] truncate">{customerEmail}</span>}
        {account.accountId && <span className="tabular-nums">Acct ID: #{account.accountId}</span>}
      </div>

      {actions && <div className="flex flex-wrap gap-2 pt-1">{actions}</div>}
    </GlassCard>
  );
}
