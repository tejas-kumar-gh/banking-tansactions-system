import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ChevronRight,
  CreditCard,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import {
  getAllAdminCustomers,
  searchAdminCustomers,
} from '../../services/adminCustomerService';
import { extractApiError, formatCurrency } from '../../utils/formatters';
import CustomerTable from '../../components/admin/customers/CustomerTable';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import LoadingState from '../../components/common/LoadingState';
import Pagination from '../../components/common/Pagination';
import PrimaryButton from '../../components/common/PrimaryButton';
import SelectField from '../../components/common/SelectField';
import StatCard from '../../components/dashboard/StatCard';
import DashboardLayout from '../../components/layout/DashboardLayout';

const PAGE_SIZE = 10;

// Admin customer directory featuring debounced search, status filtering, and client-side pagination.
export default function AdminCustomersPage() {
  const navigate = useNavigate();
  const { notify } = useNotification();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);

  const [searchResults, setSearchResults] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');

  const latestSearchIdRef = useRef(0);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAllAdminCustomers();
      setCustomers(Array.isArray(data) ? data : []);
    } catch (err) {
      const message = extractApiError(err, 'Failed to load customer directory.');
      setError(message);
      notify.error(message, 'Customer Load Failed');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const customerById = useMemo(() => {
    const map = new Map();
    customers.forEach((cust) => {
      map.set(String(cust.customerId), cust);
    });
    return map;
  }, [customers]);

  // Debounced search (300ms) combining backend name/email results with local ID/phone/account matches;
  // latestSearchIdRef prevents stale responses from overwriting newer searches.
  useEffect(() => {
    const trimmed = keyword.trim();
    if (!trimmed) {
      latestSearchIdRef.current += 1;
      setSearchResults(null);
      setSearchError('');
      setSearchLoading(false);
      return undefined;
    }

    const currentSearchId = ++latestSearchIdRef.current;
    setSearchLoading(true);
    setSearchError('');

    const timer = setTimeout(async () => {
      try {
        const apiMatches = await searchAdminCustomers(trimmed);
        if (latestSearchIdRef.current !== currentSearchId) {
          return;
        }

        const mergedMap = new Map();

        if (Array.isArray(apiMatches)) {
          apiMatches.forEach((item) => {
            const key = String(item.customerId);
            const existing = customerById.get(key);
            if (existing) {
              mergedMap.set(key, existing);
            } else {
              mergedMap.set(key, {
                customerId: item.customerId,
                fullName: item.fullName || '',
                email: item.email || '',
                phone: item.phone || '',
                accounts: [],
                totalBalance: 0,
              });
            }
          });
        }

        // Also match by customer ID, phone, or account number from loaded directory
        const normalizedQuery = trimmed.toLowerCase();
        customers.forEach((cust) => {
          const key = String(cust.customerId);
          if (mergedMap.has(key)) return;

          const idMatch = key.includes(normalizedQuery);
          const phoneMatch = (cust.phone || '').toLowerCase().includes(normalizedQuery);
          const accountMatch = (cust.accounts || []).some((acc) =>
            (acc.accountNumber || '').toLowerCase().includes(normalizedQuery)
          );

          if (idMatch || phoneMatch || accountMatch) {
            mergedMap.set(key, cust);
          }
        });

        setSearchResults(Array.from(mergedMap.values()));
      } catch (err) {
        if (latestSearchIdRef.current !== currentSearchId) {
          return;
        }
        const message = extractApiError(err, 'Failed to search customers.');
        setSearchError(message);
        setSearchResults([]);
      } finally {
        if (latestSearchIdRef.current === currentSearchId) {
          setSearchLoading(false);
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [keyword, customers, customerById]);

  const filteredCustomers = useMemo(() => {
    const baseList = keyword.trim() && searchResults !== null ? searchResults : customers;

    if (statusFilter === 'ALL') {
      return baseList;
    }

    if (statusFilter === 'NO_ACCOUNT') {
      return baseList.filter((cust) => (cust.accounts || []).length === 0);
    }

    return baseList.filter((cust) =>
      (cust.accounts || []).some(
        (acc) => (acc.accountStatus || '').toUpperCase() === statusFilter
      )
    );
  }, [customers, keyword, searchResults, statusFilter]);

  // Reset to the first page whenever the search keyword or status filter changes.
  useEffect(() => {
    setPage(0);
  }, [keyword, statusFilter]);

  const paginatedCustomers = useMemo(() => {
    const start = page * PAGE_SIZE;
    return filteredCustomers.slice(start, start + PAGE_SIZE);
  }, [filteredCustomers, page]);

  const summary = useMemo(() => {
    let totalAccounts = 0;
    let activeAccounts = 0;
    let combinedBalance = 0;

    customers.forEach((cust) => {
      const accounts = cust.accounts || [];
      totalAccounts += accounts.length;
      accounts.forEach((acc) => {
        if (acc.accountStatus === 'ACTIVE') {
          activeAccounts += 1;
        }
        if (typeof acc.balance === 'number') {
          combinedBalance += acc.balance;
        }
      });
    });

    return {
      totalCustomers: customers.length,
      totalAccounts,
      activeAccounts,
      combinedBalance,
    };
  }, [customers]);

  const handleClearSearch = () => {
    setKeyword('');
    setSearchResults(null);
    setSearchError('');
  };

  const handleViewCustomer = (customerId) => {
    navigate(`/admin/customers/${encodeURIComponent(customerId)}`);
  };

  const isSearching = Boolean(keyword.trim());
  const effectiveLoading = loading || (isSearching && searchLoading);
  const effectiveError = error || (isSearching ? searchError : '');

  return (
    <DashboardLayout
      title="Customer Management"
      subtitle="View registered banking customers, inspect linked accounts, and audit transaction history."
      actions={
        <PrimaryButton
          variant="secondary"
          icon={RefreshCw}
          onClick={loadCustomers}
          disabled={loading}
        >
          Refresh
        </PrimaryButton>
      }
    >
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#6B7280]">
          <Link to="/admin/dashboard" className="font-medium hover:text-[#090909]">
            Admin Dashboard
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF]" />
          <span className="font-semibold text-[#090909]">Customers</span>
        </nav>

        {/* Overview KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Customers"
            value={loading ? '—' : summary.totalCustomers.toLocaleString('en-US')}
            subtext="Registered profiles"
            icon={Users}
            accent="orange"
          />
          <StatCard
            label="Linked Accounts"
            value={loading ? '—' : summary.totalAccounts.toLocaleString('en-US')}
            subtext="Across all customers"
            icon={CreditCard}
            accent="dark"
          />
          <StatCard
            label="Active Accounts"
            value={loading ? '—' : summary.activeAccounts.toLocaleString('en-US')}
            subtext="Operational status"
            icon={ShieldCheck}
            accent="emerald"
          />
          <StatCard
            label="Total Holdings"
            value={loading ? '—' : formatCurrency(summary.combinedBalance)}
            subtext="Aggregate account balances"
            icon={Wallet}
            accent="orange"
          />
        </div>

        {/* Search & Filter Controls */}
        <GlassCard padding="p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <InputField
                label="Search Customers"
                name="customerSearch"
                placeholder="Search by customer name, email, phone, ID, or account number..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                icon={Search}
                rightElement={
                  keyword ? (
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      aria-label="Clear search"
                      className="rounded-lg p-1 text-[#6B7280] transition-colors hover:bg-[#F8F9FA] hover:text-[#090909]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null
                }
              />
            </div>

            <SelectField
              label="Account Status Filter"
              name="statusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              placeholder=""
              options={[
                { value: 'ALL', label: 'All Account Statuses' },
                { value: 'ACTIVE', label: 'Active Accounts' },
                { value: 'INACTIVE', label: 'Inactive Accounts' },
                { value: 'BLOCKED', label: 'Blocked Accounts' },
                { value: 'NO_ACCOUNT', label: 'No Accounts' },
              ]}
            />
          </div>
        </GlassCard>

        {/* Directory Table & States */}
        <GlassCard padding="p-5" className="space-y-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#090909]">
                Customer Directory
              </h2>
              <p className="text-xs text-[#6B7280]">
                {isSearching
                  ? `Showing search matches for "${keyword.trim()}"`
                  : 'Select any customer row to view profile details, linked accounts, and transactions.'}
              </p>
            </div>
            {!effectiveLoading && !effectiveError && (
              <span className="text-xs font-medium tabular-nums text-[#6B7280]">
                {filteredCustomers.length} customer{filteredCustomers.length === 1 ? '' : 's'}
              </span>
            )}
          </div>

          {effectiveLoading ? (
            <LoadingState variant="table" rows={6} label="Loading customers" />
          ) : effectiveError ? (
            <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-sm text-red-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{effectiveError}</span>
              </div>
              <PrimaryButton
                variant="secondary"
                icon={RefreshCw}
                onClick={loadCustomers}
                className="self-start text-xs sm:self-auto"
              >
                Retry
              </PrimaryButton>
            </div>
          ) : (
            <>
              <CustomerTable
                customers={paginatedCustomers}
                onViewCustomer={handleViewCustomer}
                emptyTitle={
                  isSearching || statusFilter !== 'ALL'
                    ? 'No matching customers found'
                    : 'No customers registered yet'
                }
                emptyDescription={
                  isSearching || statusFilter !== 'ALL'
                    ? 'Try adjusting your search keyword or clearing the account status filter.'
                    : 'Registered customers and their bank accounts will appear here once created.'
                }
                emptyAction={
                  isSearching || statusFilter !== 'ALL' ? (
                    <PrimaryButton
                      variant="secondary"
                      onClick={() => {
                        handleClearSearch();
                        setStatusFilter('ALL');
                      }}
                      className="text-xs"
                    >
                      Reset Filters
                    </PrimaryButton>
                  ) : null
                }
              />

              {filteredCustomers.length > 0 && (
                <Pagination
                  page={page}
                  pageSize={PAGE_SIZE}
                  itemCount={paginatedCustomers.length}
                  totalItems={filteredCustomers.length}
                  onPageChange={setPage}
                  itemLabel="customer"
                />
              )}
            </>
          )}
        </GlassCard>
      </div>
    </DashboardLayout>
  );
}
