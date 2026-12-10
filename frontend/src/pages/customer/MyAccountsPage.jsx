import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, History, RefreshCw, Wallet } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts } from '../../services/accountService';
import { extractApiError } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import PrimaryButton from '../../components/common/PrimaryButton';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import AccountCard from '../../components/dashboard/AccountCard';
import CreateAccountForm from '../../components/forms/CreateAccountForm';
import DashboardLayout from '../../components/layout/DashboardLayout';

// Customer account directory combining new account creation with quick links to deposit, withdraw, and history.
export default function MyAccountsPage() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMyAccounts();
      setAccounts(Array.isArray(data) ? data : []);
    } catch (err) {
      notify.error(extractApiError(err, 'Failed to fetch accounts.'), 'Load Failed');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  return (
    <DashboardLayout
      title="My Accounts"
      subtitle="View your existing bank accounts or open a new account."
      actions={
        <PrimaryButton variant="secondary" icon={RefreshCw} onClick={fetchAccounts} disabled={loading}>
          Refresh
        </PrimaryButton>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <CreateAccountForm onAccountCreated={fetchAccounts} />
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold tabular-nums text-[#090909]">
              Your Accounts ({accounts.length})
            </h2>
          </div>

          {loading ? (
            <SkeletonLoader rows={3} />
          ) : accounts.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No accounts found"
              description="Use the form on the left to open your first bank account."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {accounts.map((acc) => (
                <AccountCard
                  key={acc.accountId || acc.accountNumber}
                  account={acc}
                  customerEmail={user?.email}
                  actions={
                    <>
                      <Link to={`/deposit?account=${encodeURIComponent(acc.accountNumber)}`}>
                        <PrimaryButton variant="secondary" icon={ArrowDownLeft} className="px-3 py-1.5 text-xs">
                          Deposit
                        </PrimaryButton>
                      </Link>
                      <Link to={`/withdraw?account=${encodeURIComponent(acc.accountNumber)}`}>
                        <PrimaryButton variant="secondary" icon={ArrowUpRight} className="px-3 py-1.5 text-xs">
                          Withdraw
                        </PrimaryButton>
                      </Link>
                      <Link to={`/transactions?account=${encodeURIComponent(acc.accountNumber)}`}>
                        <PrimaryButton variant="secondary" icon={History} className="px-3 py-1.5 text-xs">
                          History
                        </PrimaryButton>
                      </Link>
                    </>
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
