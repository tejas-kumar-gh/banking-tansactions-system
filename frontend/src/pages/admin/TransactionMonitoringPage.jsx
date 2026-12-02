import { useCallback, useEffect, useMemo, useState } from 'react';
import { Info, RefreshCw, Search } from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts } from '../../services/accountService';
import { getTransactionHistory } from '../../services/transactionService';
import { extractApiError } from '../../utils/formatters';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import PrimaryButton from '../../components/common/PrimaryButton';
import SelectField from '../../components/common/SelectField';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import TransactionTable from '../../components/dashboard/TransactionTable';
import DashboardLayout from '../../components/layout/DashboardLayout';

export default function TransactionMonitoringPage() {
  const { notify } = useNotification();

  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('ALL');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchMonitorData = useCallback(async () => {
    setLoading(true);
    try {
      const accountList = await getMyAccounts();
      const safeAccounts = Array.isArray(accountList) ? accountList : [];
      setAccounts(safeAccounts);

      if (safeAccounts.length === 0) {
        setTransactions([]);
        return;
      }

      const targets =
        selectedAccount !== 'ALL'
          ? safeAccounts.filter((a) => a.accountNumber === selectedAccount)
          : safeAccounts;

      const results = await Promise.all(
        targets.map((acc) => getTransactionHistory(acc.accountNumber))
      );

      const deduped = new Map();
      results.flat().forEach((tx) => {
        if (tx && tx.transactionId) {
          deduped.set(tx.transactionId, tx);
        }
      });

      setTransactions(Array.from(deduped.values()));
    } catch (err) {
      notify.error(extractApiError(err, 'Failed to fetch transaction data.'), 'Load Failed');
    } finally {
      setLoading(false);
    }
  }, [notify, selectedAccount]);

  useEffect(() => {
    fetchMonitorData();
  }, [fetchMonitorData]);

  const accountMap = useMemo(() => {
    const map = {};
    accounts.forEach((acc) => {
      map[acc.accountId] = acc.accountNumber;
    });
    return map;
  }, [accounts]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (q && !(tx.transactionId || '').toLowerCase().includes(q)) return false;
        if (typeFilter !== 'ALL' && tx.transactionType !== typeFilter) return false;
        if (statusFilter !== 'ALL' && tx.transactionStatus !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [searchQuery, statusFilter, transactions, typeFilter]);

  return (
    <DashboardLayout
      title="Transaction Monitoring"
      subtitle="Inspect available transaction ledgers exposed by the backend."
      actions={
        <PrimaryButton variant="secondary" icon={RefreshCw} onClick={fetchMonitorData} disabled={loading}>
          Refresh
        </PrimaryButton>
      }
    >
      <div className="space-y-5">
        <GlassCard className="border-sky-400/25 bg-sky-500/[0.06]" padding="p-4">
          <div className="flex items-start gap-3 text-xs leading-relaxed text-[#CBD5E1]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
            <p>
              The backend transaction history endpoint (
              <code className="rounded bg-white/10 px-1 py-0.5 text-[#22D3EE]">
                GET /api/transactions/history/{'{accountNumber}'}
              </code>
              ) enforces ownership for the authenticated user and no global{' '}
              <code className="rounded bg-white/10 px-1 py-0.5 text-[#22D3EE]">
                GET /api/transactions
              </code>{' '}
              endpoint exists. Only transactions for accounts owned by your signed-in account are
              available here.
            </p>
          </div>
        </GlassCard>

        <GlassCard padding="p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <InputField
              label="Search Transaction ID"
              name="searchQuery"
              placeholder="Transaction UUID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={Search}
            />

            <SelectField
              label="Owned Account"
              name="selectedAccount"
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              placeholder=""
              options={[
                { value: 'ALL', label: 'All Accessible Accounts' },
                ...accounts.map((acc) => ({
                  value: acc.accountNumber,
                  label: acc.accountNumber,
                })),
              ]}
            />

            <SelectField
              label="Type"
              name="typeFilter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              placeholder=""
              options={[
                { value: 'ALL', label: 'All Types' },
                { value: 'DEPOSIT', label: 'DEPOSIT' },
                { value: 'WITHDRAWAL', label: 'WITHDRAWAL' },
                { value: 'TRANSFER', label: 'TRANSFER' },
              ]}
            />

            <SelectField
              label="Status"
              name="statusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              placeholder=""
              options={[
                { value: 'ALL', label: 'All Statuses' },
                { value: 'SUCCESS', label: 'SUCCESS' },
                { value: 'FAILED', label: 'FAILED' },
                { value: 'REJECTED', label: 'REJECTED' },
                { value: 'PENDING', label: 'PENDING' },
              ]}
            />
          </div>
        </GlassCard>

        {loading ? (
          <SkeletonLoader rows={4} />
        ) : (
          <TransactionTable
            transactions={filtered}
            accountMap={accountMap}
            emptyTitle="No accessible transactions found"
            emptyDescription="Your admin user does not own accounts with transactions, or none match the current filters."
          />
        )}
      </div>
    </DashboardLayout>
  );
}
