import { CreditCard } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import GlassCard from '../common/GlassCard';
import StatusBadge from '../common/StatusBadge';

export default function AccountCard({ account, customerEmail = null, actions = null }) {
  return (
    <GlassCard hover padding="p-5" className="flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3B82F6]/30 bg-gradient-to-br from-[#3B82F6]/20 to-[#22D3EE]/15 text-[#22D3EE]">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[#94A3B8]">Account Number</p>
            <p className="font-mono text-sm font-semibold text-[#F8FAFC]">
              {account.accountNumber}
            </p>
          </div>
        </div>
        <StatusBadge status={account.accountStatus} />
      </div>

      <div>
        <p className="text-xs text-[#94A3B8]">Available Balance</p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-[#F8FAFC]">
          {formatCurrency(account.balance)}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-[#94A3B8]">
        <span>Customer ID: #{account.customerId}</span>
        {customerEmail && <span className="truncate max-w-[180px]">{customerEmail}</span>}
        {account.accountId && <span>Acct ID: #{account.accountId}</span>}
      </div>

      {actions && <div className="flex flex-wrap gap-2 pt-1">{actions}</div>}
    </GlassCard>
  );
}
