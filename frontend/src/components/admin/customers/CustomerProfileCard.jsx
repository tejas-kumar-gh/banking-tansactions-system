import { Calendar, Hash, Mail, Phone, User, Wallet } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../../../utils/formatters';
import GlassCard from '../../common/GlassCard';
import StatusBadge from '../../common/StatusBadge';

// Displays customer contact details, account count, and combined balance in the admin detail view.
export default function CustomerProfileCard({ customer }) {
  if (!customer) {
    return null;
  }

  const accounts = customer.accounts || [];
  const activeAccountsCount = accounts.filter((acc) => acc.accountStatus === 'ACTIVE').length;

  return (
    <GlassCard padding="p-6" className="space-y-5">
      <div className="flex flex-col gap-4 border-b border-[#E5E7EB] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
            <User className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="truncate text-lg font-semibold text-[#090909]">
                {customer.fullName || `Customer #${customer.customerId}`}
              </h2>
              <StatusBadge status="CUSTOMER" showDot={false} />
            </div>
            <p className="mt-1 font-mono text-xs tabular-nums text-[#6B7280]">
              Customer ID: #{customer.customerId}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
              Total Accounts
            </p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-[#090909]">
              {accounts.length}{' '}
              <span className="text-xs font-normal text-[#6B7280]">
                ({activeAccountsCount} active)
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-[#1E1E1E] bg-[#090909] px-4 py-2.5 text-white">
            <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              <Wallet className="h-3 w-3 text-[#F26522]" />
              <span>Combined Balance</span>
            </p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-white">
              {formatCurrency(customer.totalBalance ?? 0)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#6B7280]">
            <Hash className="h-3.5 w-3.5 text-[#F26522]" />
            <span>Customer ID</span>
          </div>
          <p className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#090909]">
            #{customer.customerId}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#6B7280]">
            <User className="h-3.5 w-3.5 text-[#F26522]" />
            <span>Full Name</span>
          </div>
          <p className="mt-1.5 truncate text-sm font-medium text-[#090909]">
            {customer.fullName || '—'}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#6B7280]">
            <Mail className="h-3.5 w-3.5 text-[#F26522]" />
            <span>Email Address</span>
          </div>
          <p className="mt-1.5 truncate text-sm font-medium text-[#090909]" title={customer.email}>
            {customer.email || '—'}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#6B7280]">
            <Phone className="h-3.5 w-3.5 text-[#F26522]" />
            <span>Phone Number</span>
          </div>
          <p className="mt-1.5 text-sm font-medium tabular-nums text-[#090909]">
            {customer.phone || '—'}
          </p>
        </div>

        {customer.registrationDate && (
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4 sm:col-span-2 lg:col-span-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#6B7280]">
              <Calendar className="h-3.5 w-3.5 text-[#F26522]" />
              <span>Registration Date</span>
            </div>
            <p className="mt-1.5 text-sm font-medium tabular-nums text-[#090909]">
              {formatDateTime(customer.registrationDate)}
            </p>
          </div>
        )}
      </div>
    </GlassCard>
  );
}
