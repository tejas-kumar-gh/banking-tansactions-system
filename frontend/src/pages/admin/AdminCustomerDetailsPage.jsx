import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  RefreshCw,
  UserX,
} from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import { getAdminCustomerById } from '../../services/adminCustomerService';
import { extractApiError } from '../../utils/formatters';
import CustomerAccounts from '../../components/admin/customers/CustomerAccounts';
import CustomerProfileCard from '../../components/admin/customers/CustomerProfileCard';
import CustomerTransactionHistory from '../../components/admin/customers/CustomerTransactionHistory';
import EmptyState from '../../components/common/EmptyState';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import PrimaryButton from '../../components/common/PrimaryButton';
import DashboardLayout from '../../components/layout/DashboardLayout';

// Admin detail view displaying a customer's profile, linked accounts, and paginated transaction history.
export default function AdminCustomerDetailsPage() {
  const { customerId } = useParams();
  const { notify } = useNotification();

  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCustomerDetails = useCallback(async () => {
    if (!customerId) {
      setError('Missing customer ID.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await getAdminCustomerById(customerId);
      setCustomer(data);
    } catch (err) {
      const message = extractApiError(err, 'Failed to load customer details.');
      setError(message);
      setCustomer(null);
      notify.error(message, 'Customer Load Failed');
    } finally {
      setLoading(false);
    }
  }, [customerId, notify]);

  useEffect(() => {
    loadCustomerDetails();
  }, [loadCustomerDetails]);

  return (
    <DashboardLayout
      title={
        customer?.fullName
          ? `${customer.fullName}`
          : `Customer #${customerId || 'Details'}`
      }
      subtitle="Customer profile, linked bank accounts, and complete transaction ledger."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/customers">
            <PrimaryButton variant="secondary" icon={ArrowLeft}>
              Back to Customers
            </PrimaryButton>
          </Link>
          <PrimaryButton
            variant="secondary"
            icon={RefreshCw}
            onClick={loadCustomerDetails}
            disabled={loading}
          >
            Refresh
          </PrimaryButton>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B7280]">
          <Link to="/admin/dashboard" className="font-medium hover:text-[#090909]">
            Admin Dashboard
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF]" />
          <Link to="/admin/customers" className="font-medium hover:text-[#090909]">
            Customers
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF]" />
          <span className="font-semibold text-[#090909]">
            {customer?.fullName ? `${customer.fullName} (#${customer.customerId})` : `#${customerId}`}
          </span>
        </nav>

        {loading ? (
          <LoadingState variant="profile" label="Loading customer profile and accounts" />
        ) : error ? (
          <GlassCard padding="p-6" className="space-y-4">
            <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-sm text-red-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
              <PrimaryButton
                variant="secondary"
                icon={RefreshCw}
                onClick={loadCustomerDetails}
                className="self-start text-xs sm:self-auto"
              >
                Retry
              </PrimaryButton>
            </div>

            <EmptyState
              icon={UserX}
              title="Customer details unavailable"
              description="The requested customer record could not be loaded or does not exist."
              action={
                <Link to="/admin/customers">
                  <PrimaryButton icon={ArrowLeft} className="text-xs">
                    Return to Customer Directory
                  </PrimaryButton>
                </Link>
              }
            />
          </GlassCard>
        ) : customer ? (
          <div className="space-y-6">
            <CustomerProfileCard customer={customer} />
            <CustomerAccounts accounts={customer.accounts || []} />
            <CustomerTransactionHistory
              customerId={customer.customerId}
              accounts={customer.accounts || []}
            />
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
