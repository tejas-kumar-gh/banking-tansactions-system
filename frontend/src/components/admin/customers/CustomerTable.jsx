import { Eye, Mail, Phone, Users } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatters';
import EmptyState from '../../common/EmptyState';
import PrimaryButton from '../../common/PrimaryButton';
import StatusBadge from '../../common/StatusBadge';

// Responsive admin customer directory rendering a desktop table and mobile cards with account breakdowns.
export default function CustomerTable({
  customers = [],
  onViewCustomer,
  emptyTitle = 'No customers found',
  emptyDescription = 'There are no registered customers matching your criteria.',
  emptyAction = null,
}) {
  if (!customers.length) {
    return (
      <EmptyState
        icon={Users}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <>
      {/* Desktop / Tablet Table */}
      <div className="hidden overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white shadow-xs md:block">
        <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
          <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
            <tr>
              <th className="px-4 py-3 font-medium">Customer ID</th>
              <th className="px-4 py-3 font-medium">Customer Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Account Number(s)</th>
              <th className="px-4 py-3 font-medium">Balance(s)</th>
              <th className="px-4 py-3 font-medium">Account Status</th>
              <th className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {customers.map((customer) => {
              const accounts = customer.accounts || [];

              return (
                <tr
                  key={customer.customerId}
                  onClick={() => onViewCustomer(customer.customerId)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onViewCustomer(customer.customerId);
                    }
                  }}
                  tabIndex={0}
                  className="cursor-pointer transition-colors hover:bg-[#F8F9FA] focus:bg-[#F8F9FA] focus:outline-none"
                >
                  <td className="whitespace-nowrap px-4 py-3.5 align-top font-mono text-xs font-semibold tabular-nums text-[#F26522]">
                    #{customer.customerId}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="font-medium text-[#090909]">
                      {customer.fullName || '—'}
                    </div>
                    {accounts.length > 1 && (
                      <span className="mt-1 inline-block rounded-md bg-[#FFF3EB] px-1.5 py-0.5 text-[11px] font-medium text-[#D95314]">
                        {accounts.length} accounts
                      </span>
                    )}
                  </td>

                  <td className="max-w-[210px] truncate px-4 py-3.5 align-top text-xs text-[#4B5563]">
                    {customer.email || '—'}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs tabular-nums text-[#4B5563]">
                    {customer.phone || '—'}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 align-top">
                    {accounts.length === 0 ? (
                      <span className="text-xs text-[#9CA3AF]">No accounts</span>
                    ) : (
                      <div className="space-y-1.5">
                        {accounts.map((acc) => (
                          <div
                            key={acc.accountNumber}
                            className="flex h-6 items-center font-mono text-xs font-medium text-[#090909]"
                          >
                            {acc.accountNumber}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 align-top">
                    {accounts.length === 0 ? (
                      <span className="text-xs text-[#9CA3AF]">—</span>
                    ) : (
                      <div className="space-y-1.5">
                        {accounts.map((acc) => (
                          <div
                            key={acc.accountNumber}
                            className="flex h-6 items-center text-xs font-semibold tabular-nums text-[#090909]"
                          >
                            {formatCurrency(acc.balance)}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 align-top">
                    {accounts.length === 0 ? (
                      <span className="inline-flex h-6 items-center rounded-full border border-[#E5E7EB] bg-gray-100 px-2.5 text-xs font-medium text-gray-600">
                        NONE
                      </span>
                    ) : (
                      <div className="space-y-1.5">
                        {accounts.map((acc) => (
                          <div key={acc.accountNumber} className="flex h-6 items-center">
                            <StatusBadge status={acc.accountStatus} />
                          </div>
                        ))}
                      </div>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                    <PrimaryButton
                      variant="secondary"
                      icon={Eye}
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewCustomer(customer.customerId);
                      }}
                      className="px-3 py-1.5 text-xs"
                    >
                      View Details
                    </PrimaryButton>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List */}
      <div className="space-y-3 md:hidden">
        {customers.map((customer) => {
          const accounts = customer.accounts || [];
          return (
            <div
              key={customer.customerId}
              onClick={() => onViewCustomer(customer.customerId)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onViewCustomer(customer.customerId);
                }
              }}
              className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs transition-colors hover:border-[#D1D5DB] hover:bg-[#F8F9FA]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#F26522]">
                      #{customer.customerId}
                    </span>
                    <h3 className="truncate text-sm font-semibold text-[#090909]">
                      {customer.fullName || '—'}
                    </h3>
                  </div>
                  <div className="mt-1.5 space-y-1 text-xs text-[#6B7280]">
                    <p className="flex items-center gap-1.5 truncate">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
                      <span className="truncate">{customer.email || '—'}</span>
                    </p>
                    <p className="flex items-center gap-1.5 tabular-nums">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
                      <span>{customer.phone || '—'}</span>
                    </p>
                  </div>
                </div>

                <PrimaryButton
                  variant="secondary"
                  icon={Eye}
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewCustomer(customer.customerId);
                  }}
                  className="shrink-0 px-2.5 py-1.5 text-xs"
                >
                  Details
                </PrimaryButton>
              </div>

              <div className="mt-3 border-t border-[#E5E7EB] pt-3">
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
                  Accounts ({accounts.length})
                </p>
                {accounts.length === 0 ? (
                  <p className="text-xs text-[#9CA3AF]">No bank accounts opened</p>
                ) : (
                  <div className="space-y-2">
                    {accounts.map((acc) => (
                      <div
                        key={acc.accountNumber}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-medium text-[#090909]">
                            {acc.accountNumber}
                          </p>
                          <p className="text-xs font-semibold tabular-nums text-[#090909]">
                            {formatCurrency(acc.balance)}
                          </p>
                        </div>
                        <StatusBadge status={acc.accountStatus} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
