import { useEffect, useState } from 'react';
import { Mail, Phone, Shield, User, Wallet } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts } from '../../services/accountService';
import { extractApiError, formatCurrency } from '../../utils/formatters';
import GlassCard from '../../components/common/GlassCard';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import StatusBadge from '../../components/common/StatusBadge';
import DashboardLayout from '../../components/layout/DashboardLayout';

// Customer profile page displaying JWT identity claims and a live account balance summary.
export default function ProfilePage() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load accounts with an unmount guard so async updates never run after navigation away.
  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await getMyAccounts();
        if (active) {
          setAccounts(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) {
          notify.error(extractApiError(err, 'Could not load account summary.'), 'Load Failed');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [notify]);

  const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance || 0), 0);

  return (
    <DashboardLayout
      title="Customer Profile"
      subtitle="View your authenticated identity details and account summary."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassCard className="space-y-5 lg:col-span-2">
          <div className="flex items-center gap-4 border-b border-[#E5E7EB] pb-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
              <User className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#090909]">
                {user?.fullName || user?.email || `Customer #${user?.customerId}`}
              </h2>
              <div className="mt-1 flex items-center gap-2">
                <StatusBadge status={user?.role || 'CUSTOMER'} showDot={false} />
                <span className="text-xs tabular-nums text-[#6B7280]">
                  Customer ID: #{user?.customerId ?? '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#6B7280]">
                <User className="h-3.5 w-3.5 text-[#F26522]" />
                <span>Full Name</span>
              </div>
              <p className="mt-1.5 text-sm font-medium text-[#090909]">
                {user?.fullName || (
                  <span className="text-[#6B7280]">Unavailable from login API</span>
                )}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#6B7280]">
                <Mail className="h-3.5 w-3.5 text-[#F26522]" />
                <span>Email Address</span>
              </div>
              <p className="mt-1.5 text-sm font-medium text-[#090909]">
                {user?.email || '—'}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#6B7280]">
                <Phone className="h-3.5 w-3.5 text-[#F26522]" />
                <span>Phone Number</span>
              </div>
              <p className="mt-1.5 text-sm font-medium text-[#090909]">
                {user?.phone || (
                  <span className="text-[#6B7280]">Unavailable from login API</span>
                )}
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#6B7280]">
                <Shield className="h-3.5 w-3.5 text-[#F26522]" />
                <span>Customer ID</span>
              </div>
              <p className="mt-1.5 font-mono text-sm font-medium tabular-nums text-[#090909]">
                #{user?.customerId ?? '—'}
              </p>
            </div>
          </div>

          {(!user?.fullName || !user?.phone) && (
            <p className="text-xs text-[#6B7280]">
              Note: Full name and phone are returned during registration; the backend login response
              provides your JWT email, role, and customer ID without a separate profile lookup endpoint.
            </p>
          )}
        </GlassCard>

        <GlassCard className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF3EB] text-[#F26522]">
              <Wallet className="h-4 w-4" />
            </div>
            <h3 className="text-base font-semibold text-[#090909]">Account Overview</h3>
          </div>

          {loading ? (
            <SkeletonLoader rows={3} />
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
                <p className="text-xs text-[#6B7280]">Total Accounts</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[#090909]">
                  {accounts.length}
                </p>
              </div>
              <div className="rounded-xl border border-[#1E1E1E] bg-[#090909] p-4 text-white">
                <p className="text-xs text-neutral-400">Combined Balance</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-white">
                  {formatCurrency(totalBalance)}
                </p>
              </div>
              {accounts.map((acc) => (
                <div
                  key={acc.accountId || acc.accountNumber}
                  className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-mono font-medium text-[#090909]">{acc.accountNumber}</p>
                    <p className="tabular-nums text-[#6B7280]">{formatCurrency(acc.balance)}</p>
                  </div>
                  <StatusBadge status={acc.accountStatus} />
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}
