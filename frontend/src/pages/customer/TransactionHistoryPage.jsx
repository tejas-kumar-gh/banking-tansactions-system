import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw, Search } from 'lucide-react';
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

// Filterable customer transaction ledger supporting search by ID, account, type, status, and sort order.
export default function TransactionHistoryPage() {
  const [searchParams] = useSearchParams();
  const { notify } = useNotification();

  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(searchParams.get('account') || 'ALL');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState('DESC');

  useEffect(() => {
    const queryFromUrl = searchParams.get('q');
    if (queryFromUrl !== null) {
      setSearchQuery(queryFromUrl);
    }
  }, [searchParams]);

  // Fetch transaction histories for selected or all owned accounts and deduplicate shared transfers by transactionId.
  const fetchData = useCallback(async () => {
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
      notify.error(extractApiError(err, 'Unable to load transaction history.'), 'Load Failed');
    } finally {
      setLoading(false);
    }
  }, [notify, selectedAccount]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const accountMap = useMemo(() => {
    const map = {};
    accounts.forEach((acc) => {
      map[acc.accountId] = acc.accountNumber;
    });
    return map;
  }, [accounts]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return transactions
      .filter((tx) => {
        if (q && !(tx.transactionId || '').toLowerCase().includes(q)) {
          return false;
        }
        if (typeFilter !== 'ALL' && tx.transactionType !== typeFilter) {
          return false;
        }
        if (statusFilter !== 'ALL' && tx.transactionStatus !== statusFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return sortOrder === 'ASC' ? timeA - timeB : timeB - timeA;
      });
  }, [searchQuery, sortOrder, statusFilter, transactions, typeFilter]);

  return (
    <DashboardLayout
      title="Transaction History"
      subtitle="Search, filter, and inspect every deposit, withdrawal, and transfer on your accounts."
      actions={
        <PrimaryButton variant="secondary" icon={RefreshCw} onClick={fetchData} disabled={loading}>
          Refresh
        </PrimaryButton>
      }
    >
      <div className="space-y-5">
        <GlassCard padding="p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <InputField
              label="Search Transaction ID"
              name="searchQuery"
              placeholder="UUID or partial ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={Search}
            />

            <SelectField
              label="Account"
              name="selectedAccount"
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              placeholder=""
              options={[
                { value: 'ALL', label: 'All My Accounts' },
                ...accounts.map((acc) => ({
                  value: acc.accountNumber,
                  label: acc.accountNumber,
                })),
              ]}
            />

            <SelectField
              label="Transaction Type"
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

            <SelectField
              label="Sort By Date"
              name="sortOrder"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              placeholder=""
              options={[
                { value: 'DESC', label: 'Newest First' },
                { value: 'ASC', label: 'Oldest First' },
              ]}
            />
          </div>
        </GlassCard>

        {loading ? (
          <SkeletonLoader rows={5} />
        ) : (
          <TransactionTable
            transactions={filteredTransactions}
            accountMap={accountMap}
            emptyTitle="No matching transactions"
            emptyDescription="Try clearing your filters or create a new deposit, withdrawal, or transfer."
          />
        )}
      </div>
    </DashboardLayout>
  );
}
