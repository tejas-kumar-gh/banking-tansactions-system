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

export default function ProfilePage() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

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
          <div className="flex items-center gap-4 border-b border-white/10 pb-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#3B82F6]/35 bg-gradient-to-br from-[#3B82F6]/25 to-[#22D3EE]/15 text-[#22D3EE]">
              <User className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">
                {user?.fullName || user?.email || `Customer #${user?.customerId}`}
              </h2>
              <div className="mt-1 flex items-center gap-2">
                <StatusBadge status={user?.role || 'CUSTOMER'} showDot={false} />
                <span className="text-xs text-[#94A3B8]">Customer ID: #{user?.customerId ?? '—'}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#94A3B8]">
                <User className="h-3.5 w-3.5 text-[#22D3EE]" />
                <span>Full Name</span>
              </div>
              <p className="mt-1.5 text-sm font-medium text-[#F8FAFC]">
                {user?.fullName || (
                  <span className="text-[#94A3B8]">Unavailable from login API</span>
                )}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#94A3B8]">
                <Mail className="h-3.5 w-3.5 text-[#22D3EE]" />
                <span>Email Address</span>
              </div>
              <p className="mt-1.5 text-sm font-medium text-[#F8FAFC]">
                {user?.email || '—'}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#94A3B8]">
                <Phone className="h-3.5 w-3.5 text-[#22D3EE]" />
                <span>Phone Number</span>
              </div>
              <p className="mt-1.5 text-sm font-medium text-[#F8FAFC]">
                {user?.phone || (
                  <span className="text-[#94A3B8]">Unavailable from login API</span>
                )}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#94A3B8]">
                <Shield className="h-3.5 w-3.5 text-[#22D3EE]" />
                <span>Customer ID</span>
              </div>
              <p className="mt-1.5 font-mono text-sm font-medium text-[#F8FAFC]">
                #{user?.customerId ?? '—'}
              </p>
            </div>
          </div>

          {(!user?.fullName || !user?.phone) && (
            <p className="text-xs text-[#94A3B8]">
              Note: Full name and phone are returned during registration; the backend login response
              provides your JWT email, role, and customer ID without a separate profile lookup endpoint.
            </p>
          )}
        </GlassCard>

        <GlassCard className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Wallet className="h-5 w-5 text-[#22D3EE]" />
            <h3 className="text-base font-semibold text-[#F8FAFC]">Account Overview</h3>
          </div>

          {loading ? (
            <SkeletonLoader rows={3} />
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-xs text-[#94A3B8]">Total Accounts</p>
                <p className="mt-1 text-xl font-bold text-[#F8FAFC]">{accounts.length}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-xs text-[#94A3B8]">Combined Balance</p>
                <p className="mt-1 text-xl font-bold text-[#22D3EE]">
                  {formatCurrency(totalBalance)}
                </p>
              </div>
              {accounts.map((acc) => (
                <div
                  key={acc.accountId || acc.accountNumber}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-mono font-medium text-[#F8FAFC]">{acc.accountNumber}</p>
                    <p className="text-[#94A3B8]">{formatCurrency(acc.balance)}</p>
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
