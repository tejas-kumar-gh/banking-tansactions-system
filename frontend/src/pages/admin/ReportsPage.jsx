import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  History,
  RefreshCw,
  Search,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import {
  getCustomerTransactionHistoryReport,
  getDailyTransactionAmounts,
  getFailedTransactionsByReason,
  getHighActivityAccounts,
  getTopAccounts,
  searchReportCustomers,
} from '../../services/reportService';
import { extractApiError } from '../../utils/formatters';
import EmptyState from '../../components/common/EmptyState';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import PrimaryButton from '../../components/common/PrimaryButton';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import StatusBadge from '../../components/common/StatusBadge';
import DashboardLayout from '../../components/layout/DashboardLayout';

const PAGE_SIZE = 20;

const REPORT_TABS = [
  { id: 'top-accounts', label: 'Top 10 Accounts', icon: Trophy },
  { id: 'failed-transactions', label: 'Failed Transactions', icon: AlertTriangle },
  { id: 'daily-transactions', label: 'Daily Transactions', icon: CalendarDays },
  { id: 'high-activity', label: 'High-Activity Accounts', icon: Flame },
  { id: 'customer-history', label: 'Customer Transaction History', icon: History },
];

const CATEGORY_BADGE_STYLES = [
  'bg-red-50 text-red-700 border-red-200',
  'bg-amber-50 text-amber-700 border-amber-200',
  'bg-sky-50 text-sky-700 border-sky-200',
  'bg-[#FFF3EB] text-[#D95314] border-[#F26522]/25',
  'bg-gray-100 text-gray-700 border-[#E5E7EB]',
];

function formatINR(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '—';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

function formatReportDate(value) {
  if (!value) {
    return '—';
  }
  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value).trim());
  const date = isoDateMatch
    ? new Date(Number(isoDateMatch[1]), Number(isoDateMatch[2]) - 1, Number(isoDateMatch[3]))
    : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date);
}

function formatReportDateTime(value) {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

function getCategoryBadgeClass(category) {
  const normalized = String(category || '').trim().toUpperCase();
  if (!normalized) {
    return 'bg-gray-100 text-gray-700 border-[#E5E7EB]';
  }
  if (normalized.includes('BALANCE') || normalized.includes('LIMIT') || normalized.includes('FUNDS')) {
    return CATEGORY_BADGE_STYLES[1];
  }
  if (normalized.includes('SYSTEM') || normalized.includes('INTERNAL') || normalized.includes('DB')) {
    return CATEGORY_BADGE_STYLES[0];
  }
  if (normalized.includes('VALIDATION') || normalized.includes('INVALID')) {
    return CATEGORY_BADGE_STYLES[2];
  }
  if (normalized.includes('ACCOUNT') || normalized.includes('INACTIVE') || normalized.includes('BLOCK')) {
    return CATEGORY_BADGE_STYLES[3];
  }
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash + normalized.charCodeAt(i)) % CATEGORY_BADGE_STYLES.length;
  }
  return CATEGORY_BADGE_STYLES[hash];
}

function ReportErrorBanner({ message, onRetry }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5 text-sm text-red-800">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <PrimaryButton
          variant="secondary"
          icon={RefreshCw}
          onClick={onRetry}
          className="self-start text-xs sm:self-auto"
        >
          Retry
        </PrimaryButton>
      )}
    </div>
  );
}

// Tabbed admin reporting suite covering top accounts, failures, daily volumes, high activity, and customer history.
function TopAccountsReportSection() {
  const { notify } = useNotification();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTopAccounts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getTopAccounts();
      setRows(Array.isArray(data) ? data.slice(0, 10) : []);
    } catch (err) {
      const message = extractApiError(err, 'Failed to load top accounts report.');
      setError(message);
      notify.error(message, 'Report Load Failed');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadTopAccounts();
  }, [loadTopAccounts]);

  return (
    <GlassCard>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#090909]">
            Top 10 Accounts by Transaction Volume
          </h2>
          <p className="text-xs text-[#6B7280]">
            Highest volume accounts ranked by successful transaction count and total amount.
          </p>
        </div>
        <PrimaryButton
          variant="secondary"
          icon={RefreshCw}
          onClick={loadTopAccounts}
          disabled={loading}
          className="self-start sm:self-auto"
        >
          Refresh
        </PrimaryButton>
      </div>

      {loading ? (
        <SkeletonLoader rows={5} />
      ) : error ? (
        <ReportErrorBanner message={error} onRetry={loadTopAccounts} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No top accounts found"
          description="No successful account transactions are available to rank yet."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
          <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
            <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
              <tr>
                <th className="px-4 py-3 font-medium">Rank</th>
                <th className="px-4 py-3 font-medium">Account Number</th>
                <th className="px-4 py-3 font-medium">Customer Name</th>
                <th className="px-4 py-3 font-medium">Transaction Count</th>
                <th className="px-4 py-3 font-medium">Total Transaction Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {rows.map((row, index) => (
                <tr
                  key={row.accountId ?? row.accountNumber ?? index}
                  className="transition-colors hover:bg-[#F8F9FA]"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-[#F26522]">
                    #{index + 1}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4B5563]">
                    {row.accountNumber || '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-[#090909]">
                    {row.customerName || '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#4B5563]">
                    {Number(row.transactionCount ?? 0).toLocaleString('en-IN')}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-[#090909]">
                    {formatINR(row.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </GlassCard>
  );
}

// Tab section aggregating failed transaction counts by failure reason and error category.
function FailedTransactionsReportSection() {
  const { notify } = useNotification();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFailedTransactions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getFailedTransactionsByReason();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      const message = extractApiError(err, 'Failed to load failed transactions report.');
      setError(message);
      notify.error(message, 'Report Load Failed');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadFailedTransactions();
  }, [loadFailedTransactions]);

  return (
    <GlassCard>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#090909]">
            Failed Transactions by Reason
          </h2>
          <p className="text-xs text-[#6B7280]">
            Aggregated counts of failed transactions grouped by failure reason and error category.
          </p>
        </div>
        <PrimaryButton
          variant="secondary"
          icon={RefreshCw}
          onClick={loadFailedTransactions}
          disabled={loading}
          className="self-start sm:self-auto"
        >
          Refresh
        </PrimaryButton>
      </div>

      {loading ? (
        <SkeletonLoader rows={5} />
      ) : error ? (
        <ReportErrorBanner message={error} onRetry={loadFailedTransactions} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No failed transactions recorded"
          description="There are currently no failed transaction records to display."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
          <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
            <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
              <tr>
                <th className="px-4 py-3 font-medium">Failure Reason</th>
                <th className="px-4 py-3 font-medium">Error Category</th>
                <th className="px-4 py-3 font-medium">Failed Count</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {rows.map((row, index) => (
                <tr
                  key={`${row.errorCategory || 'cat'}-${row.failureReason || index}`}
                  className="transition-colors hover:bg-[#F8F9FA]"
                >
                  <td className="min-w-[260px] max-w-xl whitespace-normal break-words px-4 py-3 text-sm leading-relaxed text-[#090909]">
                    {row.failureReason || '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${getCategoryBadgeClass(
                        row.errorCategory
                      )}`}
                    >
                      {row.errorCategory || 'UNCATEGORIZED'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-red-600">
                    {Number(row.failedCount ?? 0).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </GlassCard>
  );
}

// Tab section displaying daily totals split across deposits, withdrawals, and transfers.
function DailyTransactionsReportSection() {
  const { notify } = useNotification();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDailyTransactions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDailyTransactionAmounts();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      const message = extractApiError(err, 'Failed to load daily transaction report.');
      setError(message);
      notify.error(message, 'Report Load Failed');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadDailyTransactions();
  }, [loadDailyTransactions]);

  return (
    <GlassCard>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#090909]">
            Daily Transaction Amount by Type
          </h2>
          <p className="text-xs text-[#6B7280]">
            Daily totals for successful deposits, withdrawals, and transfers.
          </p>
        </div>
        <PrimaryButton
          variant="secondary"
          icon={RefreshCw}
          onClick={loadDailyTransactions}
          disabled={loading}
          className="self-start sm:self-auto"
        >
          Refresh
        </PrimaryButton>
      </div>

      {loading ? (
        <SkeletonLoader rows={5} />
      ) : error ? (
        <ReportErrorBanner message={error} onRetry={loadDailyTransactions} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No daily transaction data"
          description="No successful daily transactions have been recorded yet."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
          <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
            <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
              <tr>
                <th className="px-4 py-3 font-medium">Transaction Date</th>
                <th className="px-4 py-3 font-medium">Deposit Amount</th>
                <th className="px-4 py-3 font-medium">Withdrawal Amount</th>
                <th className="px-4 py-3 font-medium">Transfer Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {rows.map((row, index) => (
                <tr
                  key={row.transactionDate || index}
                  className="transition-colors hover:bg-[#F8F9FA]"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums text-[#090909]">
                    {formatReportDate(row.transactionDate)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-emerald-600">
                    {formatINR(row.depositAmount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-[#D95314]">
                    {formatINR(row.withdrawalAmount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-[#090909]">
                    {formatINR(row.transferAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </GlassCard>
  );
}

// Tab section filtering accounts whose successful transaction count exceeds a configurable threshold.
function HighActivityAccountsReportSection() {
  const { notify } = useNotification();
  const [thresholdInput, setThresholdInput] = useState('100');
  const [appliedThreshold, setAppliedThreshold] = useState(100);
  const [thresholdError, setThresholdError] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHighActivity = useCallback(
    async (thresholdValue) => {
      setLoading(true);
      setError('');
      try {
        const data = await getHighActivityAccounts(thresholdValue);
        setRows(Array.isArray(data) ? data : []);
        setAppliedThreshold(thresholdValue);
      } catch (err) {
        const message = extractApiError(err, 'Failed to load high-activity accounts report.');
        setError(message);
        notify.error(message, 'Report Load Failed');
      } finally {
        setLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    fetchHighActivity(100);
  }, [fetchHighActivity]);

  const handleGenerate = (e) => {
    e.preventDefault();
    const raw = String(thresholdInput).trim();
    if (!raw) {
      setThresholdError('Please enter a transaction threshold.');
      return;
    }

    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 0) {
      setThresholdError('Threshold must be a non-negative whole number.');
      return;
    }

    setThresholdError('');
    fetchHighActivity(parsed);
  };

  return (
    <GlassCard>
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#090909]">High-Activity Accounts</h2>
          <p className="text-xs text-[#6B7280]">
            Accounts with more than the specified number of successful transactions.
          </p>
        </div>

        <form
          onSubmit={handleGenerate}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          noValidate
        >
          <InputField
            label="Transaction Threshold"
            name="threshold"
            type="number"
            min="0"
            step="1"
            value={thresholdInput}
            onChange={(e) => {
              setThresholdInput(e.target.value);
              if (thresholdError) setThresholdError('');
            }}
            error={thresholdError}
            className="w-full sm:w-48"
          />
          <PrimaryButton
            type="submit"
            loading={loading}
            className="w-full sm:w-auto"
          >
            Generate Report
          </PrimaryButton>
        </form>
      </div>

      {loading ? (
        <SkeletonLoader rows={5} />
      ) : error ? (
        <ReportErrorBanner message={error} onRetry={() => fetchHighActivity(appliedThreshold)} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="No high-activity accounts found"
          description={`No accounts exceeded ${appliedThreshold} successful transactions.`}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
          <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
            <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
              <tr>
                <th className="px-4 py-3 font-medium">Account Number</th>
                <th className="px-4 py-3 font-medium">Customer Name</th>
                <th className="px-4 py-3 font-medium">Transaction Count</th>
                <th className="px-4 py-3 font-medium">Total Transaction Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {rows.map((row, index) => (
                <tr
                  key={row.accountId ?? row.accountNumber ?? index}
                  className="transition-colors hover:bg-[#F8F9FA]"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4B5563]">
                    {row.accountNumber || '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-[#090909]">
                    {row.customerName || '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-[#4B5563]">
                    {Number(row.transactionCount ?? 0).toLocaleString('en-IN')}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-[#090909]">
                    {formatINR(row.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </GlassCard>
  );
}

// Tab section combining debounced customer search with paginated per-customer transaction history.
function CustomerTransactionHistoryReportSection() {
  const { notify } = useNotification();

  const [keyword, setKeyword] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [txLoading, setTxLoading] = useState(false);
  const [txError, setTxError] = useState('');
  const [page, setPage] = useState(0);

  const latestSearchIdRef = useRef(0);

  // Debounced customer search (350ms) guarding against stale async responses via latestSearchIdRef.
  useEffect(() => {
    if (selectedCustomer) {
      return undefined;
    }

    const trimmed = keyword.trim();
    if (!trimmed) {
      latestSearchIdRef.current += 1;
      setSearchResults([]);
      setSearchError('');
      setSearchLoading(false);
      setHasSearched(false);
      return undefined;
    }

    const currentSearchId = ++latestSearchIdRef.current;
    setSearchLoading(true);
    setSearchError('');

    const timer = setTimeout(async () => {
      try {
        const data = await searchReportCustomers(trimmed);
        if (latestSearchIdRef.current !== currentSearchId) {
          return;
        }
        setSearchResults(Array.isArray(data) ? data : []);
        setHasSearched(true);
      } catch (err) {
        if (latestSearchIdRef.current !== currentSearchId) {
          return;
        }
        const message = extractApiError(err, 'Failed to search customers.');
        setSearchError(message);
        setSearchResults([]);
        setHasSearched(true);
      } finally {
        if (latestSearchIdRef.current === currentSearchId) {
          setSearchLoading(false);
        }
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [keyword, selectedCustomer]);

  const loadCustomerTransactions = useCallback(
    async (customerId, pageNumber) => {
      setTxLoading(true);
      setTxError('');
      try {
        const data = await getCustomerTransactionHistoryReport(customerId, pageNumber, PAGE_SIZE);
        setTransactions(Array.isArray(data) ? data : []);
      } catch (err) {
        const message = extractApiError(err, 'Failed to load customer transaction history.');
        setTxError(message);
        notify.error(message, 'Report Load Failed');
      } finally {
        setTxLoading(false);
      }
    },
    [notify]
  );

  // Fetches paginated transaction history whenever the selected customer or page changes.
  useEffect(() => {
    if (!selectedCustomer) {
      return;
    }
    loadCustomerTransactions(selectedCustomer.customerId, page);
  }, [selectedCustomer, page, loadCustomerTransactions]);

  const handleSelectCustomer = (customer) => {
    setSelectedCustomer(customer);
    setPage(0);
    setTransactions([]);
    setTxError('');
  };

  const handleChangeCustomer = () => {
    setSelectedCustomer(null);
    setTransactions([]);
    setTxError('');
    setPage(0);
  };

  const handleClearSearch = () => {
    setKeyword('');
    setSearchResults([]);
    setSearchError('');
    setHasSearched(false);
  };

  return (
    <GlassCard>
      <div className="mb-4">
        <h2 className="text-base font-semibold text-[#090909]">Customer Transaction History</h2>
        <p className="text-xs text-[#6B7280]">
          Search for a customer by name or email to inspect transactions across all of their accounts.
        </p>
      </div>

      {!selectedCustomer ? (
        <div className="space-y-4">
          <div className="max-w-xl">
            <InputField
              label="Search Customer"
              name="customerSearch"
              placeholder="Enter customer name or email..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              icon={Search}
              rightElement={
                keyword ? (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="Clear search"
                    className="rounded-lg p-1 text-[#6B7280] hover:bg-[#F8F9FA] hover:text-[#090909]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null
              }
            />
          </div>

          {searchLoading ? (
            <SkeletonLoader rows={3} />
          ) : searchError ? (
            <ReportErrorBanner message={searchError} />
          ) : hasSearched && searchResults.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching customers found"
              description={`No customers matched "${keyword.trim()}". Try a different name or email.`}
            />
          ) : searchResults.length > 0 ? (
            <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
              <div className="border-b border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2 text-xs font-medium uppercase tracking-wider text-[#6B7280]">
                Matching Customers ({searchResults.length})
              </div>
              <ul className="divide-y divide-[#E5E7EB]">
                {searchResults.map((customer) => (
                  <li key={customer.customerId}>
                    <button
                      type="button"
                      onClick={() => handleSelectCustomer(customer)}
                      className="flex w-full flex-col gap-2 px-4 py-3 text-left transition-colors hover:bg-[#F8F9FA] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-[#090909]">
                            {customer.fullName || '—'}
                          </span>
                          <span className="rounded-md border border-[#F26522]/25 bg-[#FFF3EB] px-2 py-0.5 font-mono text-xs tabular-nums text-[#F26522]">
                            ID #{customer.customerId}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#6B7280]">
                          {customer.email || '—'} • {customer.phone || '—'}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-semibold text-[#F26522]">
                        View Transactions →
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <EmptyState
              icon={Search}
              title="Search for a customer"
              description="Type a customer's full name or email address above to select a customer."
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-[#1E1E1E] bg-[#090909] p-4 text-white sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F26522] text-white">
                <UserCheck className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-white">
                    {selectedCustomer.fullName}
                  </span>
                  <span className="rounded-md border border-[#2E2E2E] bg-[#1E1E1E] px-2 py-0.5 font-mono text-xs tabular-nums text-[#F26522]">
                    Customer ID #{selectedCustomer.customerId}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-neutral-300">
                  {selectedCustomer.email || '—'}
                  {selectedCustomer.phone ? ` • ${selectedCustomer.phone}` : ''}
                </p>
              </div>
            </div>

            <PrimaryButton
              variant="secondary"
              onClick={handleChangeCustomer}
              className="self-start text-xs sm:self-auto"
            >
              Change Customer
            </PrimaryButton>
          </div>

          {txLoading ? (
            <SkeletonLoader rows={5} />
          ) : txError ? (
            <ReportErrorBanner
              message={txError}
              onRetry={() => loadCustomerTransactions(selectedCustomer.customerId, page)}
            />
          ) : transactions.length === 0 ? (
            <EmptyState
              icon={History}
              title={page === 0 ? 'No transactions found' : 'No more transactions'}
              description={
                page === 0
                  ? 'This customer has no recorded transactions across their accounts.'
                  : 'There are no transactions on this page.'
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white">
              <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
                <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Transaction ID</th>
                    <th className="px-4 py-3 font-medium">Date & Time</th>
                    <th className="px-4 py-3 font-medium">Transaction Type</th>
                    <th className="px-4 py-3 font-medium">Source Account</th>
                    <th className="px-4 py-3 font-medium">Destination Account</th>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Failure Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {transactions.map((tx, index) => {
                    const isFailed =
                      tx.transactionStatus === 'FAILED' || tx.transactionStatus === 'REJECTED';
                    const isCredit =
                      tx.transactionStatus === 'SUCCESS' && tx.transactionType === 'DEPOSIT';

                    return (
                      <tr
                        key={`${tx.transactionId || 'tx'}-${index}`}
                        className="transition-colors hover:bg-[#F8F9FA]"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4B5563]">
                          {tx.transactionId || '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-[#6B7280]">
                          {formatReportDateTime(tx.transactionDate)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={tx.transactionType} showDot={false} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4B5563]">
                          {tx.sourceAccountNumber || '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#4B5563]">
                          {tx.destinationAccountNumber || '-'}
                        </td>
                        <td
                          className={`whitespace-nowrap px-4 py-3 font-semibold tabular-nums ${
                            isFailed
                              ? 'text-red-600'
                              : isCredit
                                ? 'text-emerald-600'
                                : 'text-[#090909]'
                          }`}
                        >
                          {formatINR(tx.amount)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={tx.transactionStatus} />
                        </td>
                        <td className="min-w-[180px] max-w-xs whitespace-normal break-words px-4 py-3 text-xs text-[#4B5563]">
                          {tx.failureReason || '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-[#E5E7EB] pt-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs tabular-nums text-[#6B7280]">
              Page <span className="font-semibold text-[#090909]">{page + 1}</span>
              {!txLoading && !txError && (
                <span>
                  {' '}
                  • Showing {transactions.length} record{transactions.length === 1 ? '' : 's'}
                </span>
              )}
            </p>

            <div className="flex items-center gap-2">
              <PrimaryButton
                variant="secondary"
                icon={ChevronLeft}
                onClick={() => setPage((prev) => Math.max(0, prev - 1))}
                disabled={txLoading || page === 0}
                className="px-3 py-2 text-xs"
              >
                Previous
              </PrimaryButton>
              <PrimaryButton
                variant="secondary"
                onClick={() => setPage((prev) => prev + 1)}
                disabled={txLoading || transactions.length < PAGE_SIZE}
                className="px-3 py-2 text-xs"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </GlassCard>
  );
}

// Root Reports page managing active report tab switching.
export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('top-accounts');

  return (
    <DashboardLayout
      title="Reports"
      subtitle="Administrative banking reports for accounts, failures, daily volumes, and customer transactions."
    >
      <div className="space-y-5">
        <GlassCard padding="p-2">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Admin Reports">
            {REPORT_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#F26522] text-white shadow-xs'
                      : 'text-[#6B7280] hover:bg-[#F8F9FA] hover:text-[#090909]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </GlassCard>

        {activeTab === 'top-accounts' && <TopAccountsReportSection />}
        {activeTab === 'failed-transactions' && <FailedTransactionsReportSection />}
        {activeTab === 'daily-transactions' && <DailyTransactionsReportSection />}
        {activeTab === 'high-activity' && <HighActivityAccountsReportSection />}
        {activeTab === 'customer-history' && <CustomerTransactionHistoryReportSection />}
      </div>
    </DashboardLayout>
  );
}
