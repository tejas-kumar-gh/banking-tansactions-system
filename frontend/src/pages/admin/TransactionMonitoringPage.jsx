
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Info, RefreshCw, Search } from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts } from '../../services/accountService';
import { getPaginatedTransactionHistory } from '../../services/transactionService';
import { extractApiError } from '../../utils/formatters';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import PrimaryButton from '../../components/common/PrimaryButton';
import SelectField from '../../components/common/SelectField';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import TransactionTable from '../../components/dashboard/TransactionTable';
import DashboardLayout from '../../components/layout/DashboardLayout';

const PAGE_SIZE = 10;

// Paginated transaction monitoring view for inspecting activity across accessible accounts.
export default function TransactionMonitoringPage() {
  const [searchParams] = useSearchParams();
  const { notify } = useNotification();

  const notifyRef = useRef(notify);
  const requestIdRef = useRef(0);

  notifyRef.current = notify;

  const [accounts, setAccounts] = useState([]);
  const [accountsLoaded, setAccountsLoaded] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState('ALL');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Syncs the transaction ID search input when navigated from the navbar search bar.
  useEffect(() => {
    const queryFromUrl = searchParams.get('q');

    if (queryFromUrl !== null) {
      setSearchQuery(queryFromUrl);
    }
  }, [searchParams]);

  // Fetch accessible accounts once on mount with an unmount cancellation guard.
  useEffect(() => {
    let cancelled = false;

    async function loadAccounts() {
      try {
        const accountList = await getMyAccounts();

        if (!cancelled) {
          setAccounts(Array.isArray(accountList) ? accountList : []);
        }
      } catch (err) {
        if (!cancelled) {
          notifyRef.current.error(
            extractApiError(err, 'Failed to fetch accounts.'),
            'Load Failed'
          );
        }
      } finally {
        if (!cancelled) {
          setAccountsLoaded(true);
        }
      }
    }

    loadAccounts();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch one backend page (10 records) per target account, deduplicate transfers, and discard stale responses.
  const fetchMonitorData = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!accountsLoaded) return;

    if (accounts.length === 0) {
      setTransactions([]);
      setTotalElements(0);
      setTotalPages(0);
      setLoading(false);
      return;
    }

    const targets =
      selectedAccount === 'ALL'
        ? accounts
        : accounts.filter(
            (account) => account.accountNumber === selectedAccount
          );

    if (targets.length === 0) {
      setTransactions([]);
      setTotalElements(0);
      setTotalPages(0);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const results = await Promise.all(
        targets.map((account) =>
          getPaginatedTransactionHistory(
            account.accountNumber,
            page,
            PAGE_SIZE
          )
        )
      );

      if (requestId !== requestIdRef.current) return;

      const deduped = new Map();

      results.forEach((result) => {
        (result.content || []).forEach((transaction) => {
          if (transaction?.transactionId) {
            deduped.set(transaction.transactionId, transaction);
          }
        });
      });

      const sortedTransactions = Array.from(deduped.values()).sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );

      setTransactions(sortedTransactions);

      setTotalElements(
        results.reduce(
          (total, result) => total + (result.totalElements || 0),
          0
        )
      );

      setTotalPages(
        Math.max(0, ...results.map((result) => result.totalPages || 0))
      );
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setTransactions([]);
        setTotalElements(0);
        setTotalPages(0);

        notifyRef.current.error(
          extractApiError(err, 'Failed to fetch transaction data.'),
          'Load Failed'
        );
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [accounts, accountsLoaded, page, selectedAccount]);

  // Reloads the current page whenever account selection, page index, or accounts change.
  useEffect(() => {
    fetchMonitorData();

    return () => {
      requestIdRef.current += 1;
    };
  }, [fetchMonitorData]);

  const accountMap = useMemo(() => {
    const map = {};

    accounts.forEach((account) => {
      map[account.accountId] = account.accountNumber;
    });

    return map;
  }, [accounts]);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return transactions.filter((transaction) => {
      if (
        query &&
        !(transaction.transactionId || '').toLowerCase().includes(query)
      ) {
        return false;
      }

      if (
        typeFilter !== 'ALL' &&
        transaction.transactionType !== typeFilter
      ) {
        return false;
      }

      if (
        statusFilter !== 'ALL' &&
        transaction.transactionStatus !== statusFilter
      ) {
        return false;
      }

      return true;
    });
  }, [searchQuery, statusFilter, transactions, typeFilter]);

  const handleAccountChange = (event) => {
    setSelectedAccount(event.target.value);
    setPage(0);
  };

  const handlePreviousPage = () => {
    setPage((currentPage) => Math.max(0, currentPage - 1));
  };

  const handleNextPage = () => {
    setPage((currentPage) =>
      Math.min(totalPages - 1, currentPage + 1)
    );
  };

  return (
    <DashboardLayout
      title="Transaction Monitoring"
      subtitle="Inspect transaction records belonging to your accessible accounts."
      actions={
        <PrimaryButton
          variant="secondary"
          icon={RefreshCw}
          onClick={fetchMonitorData}
          disabled={loading}
        >
          Refresh
        </PrimaryButton>
      }
    >
      <div className="space-y-5">
        <GlassCard padding="p-4">
          <div className="flex items-start gap-3 text-xs leading-relaxed text-[#4B5563]">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFF3EB] text-[#F26522]">
              <Info className="h-4 w-4" />
            </div>

            <p>
              Transaction history is loaded using backend pagination.
              Only 10 records per accessible account are requested at a time.
              Use Admin Reports for system-wide customer transaction lookups.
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
              onChange={(event) => setSearchQuery(event.target.value)}
              icon={Search}
            />

            <SelectField
              label="Owned Account"
              name="selectedAccount"
              value={selectedAccount}
              onChange={handleAccountChange}
              placeholder=""
              options={[
                { value: 'ALL', label: 'All Accessible Accounts' },
                ...accounts.map((account) => ({
                  value: account.accountNumber,
                  label: account.accountNumber,
                })),
              ]}
            />

            <SelectField
              label="Type"
              name="typeFilter"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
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
              onChange={(event) => setStatusFilter(event.target.value)}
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
          <>
            <TransactionTable
              transactions={filtered}
              accountMap={accountMap}
              emptyTitle="No accessible transactions found"
              emptyDescription="No transactions were found on this page matching the selected filters."
            />

            <GlassCard padding="p-4">
              <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="text-sm text-[#6B7280]">
                  Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
                  {' · '}
                  {totalElements.toLocaleString()} total transactions
                </p>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handlePreviousPage}
                    disabled={loading || page === 0}
                    className="rounded-lg border border-[#E5E7EB] px-4 py-2 text-sm font-medium text-[#374151] transition hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    onClick={handleNextPage}
                    disabled={loading || totalPages === 0 || page >= totalPages - 1}
                    className="rounded-lg border border-[#E5E7EB] px-4 py-2 text-sm font-medium text-[#374151] transition hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </GlassCard>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
