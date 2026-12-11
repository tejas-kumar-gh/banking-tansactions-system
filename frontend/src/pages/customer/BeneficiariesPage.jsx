import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  CheckCircle2,
  Power,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import {
  addBeneficiary,
  deleteBeneficiary,
  getBeneficiaries,
  updateBeneficiaryStatus,
} from '../../services/beneficiaryService';
import { extractApiError, formatDateTime } from '../../utils/formatters';
import {
  validateAccountNumber,
  validateBeneficiaryNickname,
} from '../../utils/validators';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import Modal from '../../components/common/Modal';
import PrimaryButton from '../../components/common/PrimaryButton';
import SelectField from '../../components/common/SelectField';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import StatusBadge from '../../components/common/StatusBadge';
import DashboardLayout from '../../components/layout/DashboardLayout';

// Customer Beneficiary Management page supporting list, add, activate/deactivate, and delete operations.
export default function BeneficiariesPage() {
  const { notify } = useNotification();

  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Add Beneficiary modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [accountNumber, setAccountNumber] = useState('');
  const [nickname, setNickname] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [addApiError, setAddApiError] = useState('');
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // Row status toggle and deletion state
  const [updatingId, setUpdatingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadBeneficiaries = useCallback(async () => {
    setLoading(true);
    setListError('');
    try {
      const data = await getBeneficiaries();
      setBeneficiaries(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load saved beneficiaries.');
      setListError(msg);
      notify.error(msg, 'Load Failed');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadBeneficiaries();
  }, [loadBeneficiaries]);

  const counts = useMemo(() => {
    let active = 0;
    let inactive = 0;
    beneficiaries.forEach((b) => {
      if ((b.status || '').toUpperCase() === 'ACTIVE') {
        active += 1;
      } else {
        inactive += 1;
      }
    });
    return {
      total: beneficiaries.length,
      active,
      inactive,
    };
  }, [beneficiaries]);

  const filteredBeneficiaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return beneficiaries.filter((b) => {
      const status = (b.status || '').toUpperCase();
      if (statusFilter !== 'ALL' && status !== statusFilter) {
        return false;
      }
      if (q) {
        const matchNickname = (b.nickname || '').toLowerCase().includes(q);
        const matchAccount = (b.accountNumber || '').toLowerCase().includes(q);
        return matchNickname || matchAccount;
      }
      return true;
    });
  }, [beneficiaries, searchQuery, statusFilter]);

  const openAddModal = () => {
    setAccountNumber('');
    setNickname('');
    setFormErrors({});
    setAddApiError('');
    setAddModalOpen(true);
  };

  const closeAddModal = () => {
    if (submittingAdd) return;
    setAddModalOpen(false);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (submittingAdd) return;

    const nextErrors = {};
    const accErr = validateAccountNumber(accountNumber, 'Recipient account number');
    if (accErr) nextErrors.accountNumber = accErr;

    const nickErr = validateBeneficiaryNickname(nickname, 'Beneficiary nickname');
    if (nickErr) nextErrors.nickname = nickErr;

    setFormErrors(nextErrors);
    setAddApiError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmittingAdd(true);
    try {
      const res = await addBeneficiary({
        accountNumber,
        nickname,
      });
      notify.success(
        res?.message || `Added "${nickname.trim()}" as a beneficiary.`,
        'Beneficiary Added'
      );
      setAddModalOpen(false);
      setAccountNumber('');
      setNickname('');
      await loadBeneficiaries();
    } catch (err) {
      const msg = extractApiError(
        err,
        'Unable to add beneficiary. Please verify the recipient account details.'
      );
      setAddApiError(msg);
      notify.error(msg, 'Add Beneficiary Failed');
    } finally {
      setSubmittingAdd(false);
    }
  };

  const handleToggleStatus = async (beneficiary) => {
    if (updatingId !== null || deleting) return;
    const currentStatus = (beneficiary.status || '').toUpperCase();
    const nextStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

    setUpdatingId(beneficiary.beneficiaryId);
    try {
      const res = await updateBeneficiaryStatus(beneficiary.beneficiaryId, nextStatus);
      notify.success(
        res?.message ||
          `${beneficiary.nickname} is now ${nextStatus === 'ACTIVE' ? 'active' : 'inactive'}.`,
        nextStatus === 'ACTIVE' ? 'Beneficiary Activated' : 'Beneficiary Deactivated'
      );
      await loadBeneficiaries();
    } catch (err) {
      const msg = extractApiError(err, 'Failed to update beneficiary status.');
      notify.error(msg, 'Status Update Failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await deleteBeneficiary(deleteTarget.beneficiaryId);
      notify.success(
        res?.message || `Removed "${deleteTarget.nickname}" from your beneficiaries.`,
        'Beneficiary Deleted'
      );
      setDeleteTarget(null);
      await loadBeneficiaries();
    } catch (err) {
      const msg = extractApiError(err, 'Failed to delete beneficiary.');
      notify.error(msg, 'Delete Failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="Beneficiaries"
      subtitle="Manage saved recipient accounts for fast and verified fund transfers."
      actions={
        <>
          <PrimaryButton
            variant="secondary"
            icon={RefreshCw}
            onClick={loadBeneficiaries}
            disabled={loading || updatingId !== null}
          >
            Refresh
          </PrimaryButton>
          <PrimaryButton icon={UserPlus} onClick={openAddModal}>
            Add Beneficiary
          </PrimaryButton>
        </>
      }
    >
      <div className="space-y-6">
        {/* Summary Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#1E1E1E] bg-[#090909] p-5 text-white shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                Total Beneficiaries
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1E1E1E] text-[#F26522]">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums">
              {loading ? '—' : counts.total}
            </p>
            <p className="mt-1 text-xs text-neutral-400">Saved recipient accounts</p>
          </div>

          <GlassCard padding="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[#6B7280]">
                Active for Transfers
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <UserCheck className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#090909]">
              {loading ? '—' : counts.active}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Available in beneficiary transfers</p>
          </GlassCard>

          <GlassCard padding="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[#6B7280]">
                Inactive
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-[#6B7280]">
                <UserX className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#090909]">
              {loading ? '—' : counts.inactive}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Blocked from transfer selection</p>
          </GlassCard>
        </div>

        {/* Search & Filter */}
        <GlassCard padding="p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <InputField
                label="Search Beneficiaries"
                name="beneficiarySearch"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by nickname or account number..."
                icon={Search}
              />
            </div>
            <SelectField
              label="Status Filter"
              name="beneficiaryStatusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              placeholder=""
              options={[
                { value: 'ALL', label: 'All Statuses' },
                { value: 'ACTIVE', label: 'Active Only' },
                { value: 'INACTIVE', label: 'Inactive Only' },
              ]}
            />
          </div>
        </GlassCard>

        {listError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {listError}
          </div>
        )}

        {/* Beneficiary List */}
        {loading ? (
          <GlassCard>
            <SkeletonLoader rows={4} />
          </GlassCard>
        ) : beneficiaries.length === 0 ? (
          <GlassCard>
            <EmptyState
              icon={Users}
              title="No beneficiaries saved yet"
              description="Add another customer's active bank account with a nickname to make repeat transfers faster and error-free."
              action={
                <PrimaryButton icon={UserPlus} onClick={openAddModal}>
                  Add Your First Beneficiary
                </PrimaryButton>
              }
            />
          </GlassCard>
        ) : filteredBeneficiaries.length === 0 ? (
          <GlassCard>
            <EmptyState
              icon={Search}
              title="No matching beneficiaries"
              description="No saved beneficiaries matched your current search or status filter."
              action={
                <PrimaryButton
                  variant="secondary"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('ALL');
                  }}
                >
                  Clear Filters
                </PrimaryButton>
              }
            />
          </GlassCard>
        ) : (
          <>
            {/* Desktop & Tablet Table */}
            <GlassCard padding="p-0" className="hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
                  <thead className="bg-[#F8F9FA] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                    <tr>
                      <th className="px-5 py-3.5">Nickname</th>
                      <th className="px-5 py-3.5">Recipient Account</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Date Added</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] bg-white">
                    {filteredBeneficiaries.map((item) => {
                      const isActive = (item.status || '').toUpperCase() === 'ACTIVE';
                      const isRowBusy = updatingId === item.beneficiaryId;

                      return (
                        <tr
                          key={item.beneficiaryId}
                          className="transition-colors hover:bg-[#F8F9FA]/80"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                                  isActive
                                    ? 'bg-[#FFF3EB] text-[#F26522]'
                                    : 'bg-gray-100 text-[#6B7280]'
                                }`}
                              >
                                {(item.nickname || '?').charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[#090909]">
                                  {item.nickname}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 font-mono text-xs font-medium text-[#090909]">
                            {item.accountNumber}
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="px-5 py-4 text-xs text-[#6B7280]">
                            {formatDateTime(item.createdAt)}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              {isActive && (
                                <Link
                                  to={`/transfer?beneficiaryId=${encodeURIComponent(
                                    item.beneficiaryId
                                  )}`}
                                >
                                  <PrimaryButton
                                    variant="secondary"
                                    icon={ArrowLeftRight}
                                    disabled={isRowBusy || deleting}
                                    className="px-3 py-1.5 text-xs"
                                  >
                                    Send
                                  </PrimaryButton>
                                </Link>
                              )}

                              <PrimaryButton
                                variant="secondary"
                                icon={isActive ? Power : CheckCircle2}
                                loading={isRowBusy}
                                disabled={updatingId !== null || deleting}
                                onClick={() => handleToggleStatus(item)}
                                className="px-3 py-1.5 text-xs"
                              >
                                {isActive ? 'Deactivate' : 'Activate'}
                              </PrimaryButton>

                              <PrimaryButton
                                variant="danger"
                                icon={Trash2}
                                disabled={isRowBusy || deleting}
                                onClick={() => setDeleteTarget(item)}
                                className="px-3 py-1.5 text-xs"
                              >
                                Delete
                              </PrimaryButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </GlassCard>

            {/* Mobile Responsive Cards */}
            <div className="space-y-3 md:hidden">
              {filteredBeneficiaries.map((item) => {
                const isActive = (item.status || '').toUpperCase() === 'ACTIVE';
                const isRowBusy = updatingId === item.beneficiaryId;

                return (
                  <GlassCard key={item.beneficiaryId} padding="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                            isActive
                              ? 'bg-[#FFF3EB] text-[#F26522]'
                              : 'bg-gray-100 text-[#6B7280]'
                          }`}
                        >
                          {(item.nickname || '?').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#090909]">
                            {item.nickname}
                          </p>
                          <p className="font-mono text-xs text-[#4B5563]">
                            {item.accountNumber}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>

                    <p className="mt-3 text-xs text-[#6B7280]">
                      Added: {formatDateTime(item.createdAt)}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {isActive && (
                        <Link
                          to={`/transfer?beneficiaryId=${encodeURIComponent(
                            item.beneficiaryId
                          )}`}
                          className="flex-1"
                        >
                          <PrimaryButton
                            variant="primary"
                            icon={ArrowLeftRight}
                            disabled={isRowBusy || deleting}
                            className="w-full px-3 py-2 text-xs"
                          >
                            Send
                          </PrimaryButton>
                        </Link>
                      )}

                      <PrimaryButton
                        variant="secondary"
                        icon={isActive ? Power : CheckCircle2}
                        loading={isRowBusy}
                        disabled={updatingId !== null || deleting}
                        onClick={() => handleToggleStatus(item)}
                        className="flex-1 px-3 py-2 text-xs"
                      >
                        {isActive ? 'Deactivate' : 'Activate'}
                      </PrimaryButton>

                      <PrimaryButton
                        variant="danger"
                        icon={Trash2}
                        disabled={isRowBusy || deleting}
                        onClick={() => setDeleteTarget(item)}
                        className="px-3 py-2 text-xs"
                      >
                        Delete
                      </PrimaryButton>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Add Beneficiary Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={closeAddModal}
        title="Add Beneficiary"
        subtitle="Enter an active recipient account number and a recognizable nickname."
      >
        <form onSubmit={handleAddSubmit} className="space-y-4" noValidate>
          {addApiError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {addApiError}
            </div>
          )}

          <InputField
            label="Recipient Account Number"
            name="beneficiaryAccountNumber"
            type="text"
            placeholder="e.g. ACC1002"
            value={accountNumber}
            onChange={(e) => {
              setAccountNumber(e.target.value);
              setFormErrors((prev) => ({ ...prev, accountNumber: '' }));
              if (addApiError) setAddApiError('');
            }}
            error={formErrors.accountNumber}
            disabled={submittingAdd}
            required
          />

          <InputField
            label="Nickname"
            name="beneficiaryNickname"
            type="text"
            placeholder="e.g. Rahul"
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              setFormErrors((prev) => ({ ...prev, nickname: '' }));
              if (addApiError) setAddApiError('');
            }}
            error={formErrors.nickname}
            helperText="Up to 100 characters. Must refer to another customer's ACTIVE account."
            disabled={submittingAdd}
            required
          />

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <PrimaryButton
              variant="secondary"
              onClick={closeAddModal}
              disabled={submittingAdd}
              className="w-full sm:w-auto"
            >
              Cancel
            </PrimaryButton>
            <PrimaryButton
              type="submit"
              icon={UserPlus}
              loading={submittingAdd}
              className="w-full sm:w-auto"
            >
              Save Beneficiary
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        variant="danger"
        title="Delete Beneficiary"
        message="Are you sure you want to remove this beneficiary? You will no longer be able to select them for beneficiary transfers."
        confirmLabel="Delete Beneficiary"
        details={
          deleteTarget
            ? [
                { label: 'Nickname', value: deleteTarget.nickname },
                { label: 'Account Number', value: deleteTarget.accountNumber },
                { label: 'Current Status', value: deleteTarget.status },
              ]
            : []
        }
      />
    </DashboardLayout>
  );
}
