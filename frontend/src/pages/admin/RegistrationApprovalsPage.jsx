import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle,
  ChevronRight,
  Clock,
  Mail,
  Phone,
  RefreshCw,
  UserCheck,
  UserX,
} from 'lucide-react';

import { useNotification } from '../../hooks/useNotification';
import {
  approveRegistration,
  getPendingRegistrations,
  rejectRegistration,
} from '../../services/registrationApprovalService';
import { extractApiError, formatDateTime } from '../../utils/formatters';

import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import Modal from '../../components/common/Modal';
import PrimaryButton from '../../components/common/PrimaryButton';
import StatusBadge from '../../components/common/StatusBadge';
import DashboardLayout from '../../components/layout/DashboardLayout';

// Admin queue for reviewing pending customer registrations, supporting approval and reasoned rejection.
export default function RegistrationApprovalsPage() {
  const { notify } = useNotification();

  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [processingId, setProcessingId] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionError, setRejectionError] = useState('');
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false);

  // Loads pending registration requests; showRefresh toggles inline spinner vs. full-table skeleton.
  const loadRegistrations = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError('');

      try {
        const data = await getPendingRegistrations();
        setRegistrations(Array.isArray(data) ? data : []);
      } catch (err) {
        const message = extractApiError(
          err,
          'Failed to load pending registration requests.'
        );

        setError(message);
        notify.error(message, 'Registration Load Failed');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const openApproveConfirm = (request) => {
    if (processingId !== null) return;
    setApproveTarget(request);
  };

  const closeApproveConfirm = () => {
    if (processingId !== null) return;
    setApproveTarget(null);
  };

  // Approves the selected registration request and refreshes the pending queue.
  const handleConfirmApprove = async () => {
    if (!approveTarget || processingId !== null) return;

    const requestId = approveTarget.requestId;
    setProcessingId(requestId);

    try {
      const response = await approveRegistration(requestId);

      notify.success(
        response?.message || 'Customer registration approved successfully.',
        'Registration Approved'
      );

      setApproveTarget(null);
      await loadRegistrations(true);
    } catch (err) {
      const message = extractApiError(
        err,
        'Unable to approve this registration.'
      );

      notify.error(message, 'Approval Failed');
      setApproveTarget(null);
      await loadRegistrations(true);
    } finally {
      setProcessingId(null);
    }
  };

  const openRejectModal = (request) => {
    if (processingId !== null) return;
    setRejectTarget(request);
    setRejectionReason('');
    setRejectionError('');
    setRejectConfirmOpen(false);
  };

  const closeRejectModal = () => {
    if (processingId !== null) return;
    setRejectTarget(null);
    setRejectionReason('');
    setRejectionError('');
    setRejectConfirmOpen(false);
  };

  const handleRejectReasonSubmit = (event) => {
    event.preventDefault();

    const reason = rejectionReason.trim();

    if (!reason) {
      setRejectionError('Please enter a rejection reason.');
      return;
    }

    if (reason.length > 500) {
      setRejectionError('Rejection reason cannot exceed 500 characters.');
      return;
    }

    setRejectionError('');
    setRejectConfirmOpen(true);
  };

  // Submits the validated rejection reason and refreshes the pending queue.
  const handleConfirmReject = async () => {
    if (!rejectTarget || processingId !== null) return;

    const requestId = rejectTarget.requestId;
    const reason = rejectionReason.trim();
    setProcessingId(requestId);

    try {
      const response = await rejectRegistration(requestId, reason);

      notify.success(
        response?.message || 'Customer registration rejected successfully.',
        'Registration Rejected'
      );

      setRejectTarget(null);
      setRejectConfirmOpen(false);
      setRejectionReason('');
      setRejectionError('');

      await loadRegistrations(true);
    } catch (err) {
      const message = extractApiError(
        err,
        'Unable to reject this registration.'
      );

      notify.error(message, 'Rejection Failed');
      setRejectTarget(null);
      setRejectConfirmOpen(false);
      setRejectionReason('');
      setRejectionError('');
      await loadRegistrations(true);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Registration Approvals"
      subtitle="Review customer registration requests and approve or reject applications."
      actions={
        <PrimaryButton
          variant="secondary"
          icon={RefreshCw}
          onClick={() => loadRegistrations(true)}
          loading={refreshing}
          disabled={loading || processingId !== null}
        >
          Refresh
        </PrimaryButton>
      }
    >
      <div className="space-y-6">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-[#6B7280]"
        >
          <Link
            to="/admin/dashboard"
            className="font-medium transition-colors hover:text-[#090909]"
          >
            Admin Dashboard
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF]" />
          <span className="font-semibold text-[#090909]">
            Registration Approvals
          </span>
        </nav>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <GlassCard padding="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#6B7280]">
                  Pending Registrations
                </p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-[#090909]">
                  {loading ? '—' : registrations.length}
                </p>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Awaiting admin review
                </p>
              </div>
              <div className="rounded-xl bg-[#FFF3EB] p-3">
                <Clock className="h-6 w-6 text-[#F26522]" />
              </div>
            </div>
          </GlassCard>

          <GlassCard padding="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#6B7280]">
                  Review Workflow
                </p>
                <p className="mt-2 text-xl font-bold text-[#090909]">
                  {loading ? 'Loading...' : 'Admin Approval Queue'}
                </p>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Approve or reject pending customer applications
                </p>
              </div>
              <div className="rounded-xl bg-[#FFF3EB] p-3">
                <UserCheck className="h-6 w-6 text-[#F26522]" />
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Pending Requests Section */}
        <GlassCard padding="p-5">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#090909]">
                Pending Registration Requests
              </h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                Verify customer details before approving or rejecting access.
              </p>
            </div>

            {!loading && !error && (
              <span className="text-xs font-medium text-[#6B7280]">
                {registrations.length} pending request
                {registrations.length === 1 ? '' : 's'}
              </span>
            )}
          </div>

          {loading ? (
            <LoadingState
              variant="table"
              rows={5}
              label="Loading registration requests"
            />
          ) : error ? (
            <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-sm text-red-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>

              <PrimaryButton
                variant="secondary"
                icon={RefreshCw}
                onClick={() => loadRegistrations()}
              >
                Retry
              </PrimaryButton>
            </div>
          ) : registrations.length === 0 ? (
            <EmptyState
              icon={CheckCircle}
              title="No Pending Registrations"
              description="All customer registration requests have been reviewed. New signup applications will appear here."
            />
          ) : (
            <>
              {/* Desktop & Tablet Table */}
              <div className="hidden overflow-x-auto rounded-xl border border-[#E5E7EB] bg-white shadow-xs md:block">
                <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-sm">
                  <thead className="bg-[#F8F9FA] text-xs uppercase tracking-wider text-[#6B7280]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Customer Name</th>
                      <th className="px-4 py-3 font-semibold">Email</th>
                      <th className="px-4 py-3 font-semibold">Phone Number</th>
                      <th className="px-4 py-3 font-semibold">Request Date</th>
                      <th className="px-4 py-3 font-semibold">Approval Status</th>
                      <th className="px-4 py-3 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E5E7EB]">
                    {registrations.map((request) => (
                      <tr
                        key={request.requestId}
                        className="transition-colors hover:bg-[#F8F9FA]"
                      >
                        <td className="px-4 py-3.5 align-middle">
                          <div className="font-semibold text-[#090909]">
                            {request.fullName || '—'}
                          </div>
                          <div className="mt-0.5 text-xs tabular-nums text-[#6B7280]">
                            Customer #{request.customerId ?? '—'}
                          </div>
                        </td>

                        <td className="max-w-[220px] truncate px-4 py-3.5 align-middle text-[#4B5563]">
                          {request.email || '—'}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 align-middle tabular-nums text-[#4B5563]">
                          {request.phone || '—'}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 align-middle text-xs text-[#4B5563]">
                          {formatDateTime(request.requestedAt)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                          <StatusBadge status={request.status || 'PENDING'} />
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                          <div className="flex items-center justify-end gap-2">
                            <PrimaryButton
                              icon={CheckCircle}
                              className="px-3 py-1.5 text-xs"
                              loading={
                                processingId === request.requestId &&
                                approveTarget?.requestId === request.requestId
                              }
                              disabled={processingId !== null}
                              onClick={() => openApproveConfirm(request)}
                            >
                              Approve
                            </PrimaryButton>

                            <PrimaryButton
                              variant="danger"
                              icon={UserX}
                              className="px-3 py-1.5 text-xs"
                              loading={
                                processingId === request.requestId &&
                                rejectTarget?.requestId === request.requestId
                              }
                              disabled={processingId !== null}
                              onClick={() => openRejectModal(request)}
                            >
                              Reject
                            </PrimaryButton>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="space-y-3 md:hidden">
                {registrations.map((request) => (
                  <div
                    key={request.requestId}
                    className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-[#090909]">
                          {request.fullName || '—'}
                        </h3>
                        <p className="mt-0.5 text-xs tabular-nums text-[#6B7280]">
                          Customer #{request.customerId ?? '—'}
                        </p>
                      </div>
                      <StatusBadge status={request.status || 'PENDING'} />
                    </div>

                    <div className="mt-3 space-y-1.5 border-t border-[#E5E7EB] pt-3 text-xs text-[#4B5563]">
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
                        <span className="truncate">{request.email || '—'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
                        <span className="tabular-nums">
                          {request.phone || '—'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
                        <span>Requested: {formatDateTime(request.requestedAt)}</span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <PrimaryButton
                        icon={CheckCircle}
                        className="flex-1 py-2 text-xs"
                        loading={
                          processingId === request.requestId &&
                          approveTarget?.requestId === request.requestId
                        }
                        disabled={processingId !== null}
                        onClick={() => openApproveConfirm(request)}
                      >
                        Approve
                      </PrimaryButton>

                      <PrimaryButton
                        variant="danger"
                        icon={UserX}
                        className="flex-1 py-2 text-xs"
                        loading={
                          processingId === request.requestId &&
                          rejectTarget?.requestId === request.requestId
                        }
                        disabled={processingId !== null}
                        onClick={() => openRejectModal(request)}
                      >
                        Reject
                      </PrimaryButton>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </GlassCard>
      </div>

      {/* Approve Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(approveTarget)}
        onClose={closeApproveConfirm}
        onConfirm={handleConfirmApprove}
        title="Approve Customer Registration"
        message="Are you sure you want to approve this registration request? The customer will be able to sign in immediately."
        details={
          approveTarget
            ? [
                { label: 'Customer Name', value: approveTarget.fullName || '—' },
                { label: 'Email', value: approveTarget.email || '—' },
                { label: 'Phone Number', value: approveTarget.phone || '—' },
                {
                  label: 'Request Date',
                  value: formatDateTime(approveTarget.requestedAt),
                },
              ]
            : []
        }
        confirmLabel="Confirm Approval"
        cancelLabel="Cancel"
        variant="primary"
        loading={
          Boolean(approveTarget) && processingId === approveTarget.requestId
        }
      />

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectTarget) && !rejectConfirmOpen}
        onClose={processingId !== null ? undefined : closeRejectModal}
        title="Reject Registration"
        subtitle={
          rejectTarget
            ? `Provide a rejection reason for ${rejectTarget.fullName}`
            : ''
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRejectReasonSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="rejectionReason"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[#090909]"
            >
              Rejection Reason <span className="text-[#F26522]">*</span>
            </label>

            <textarea
              id="rejectionReason"
              value={rejectionReason}
              onChange={(event) => {
                setRejectionReason(event.target.value);
                if (rejectionError) setRejectionError('');
              }}
              placeholder="Explain why this registration request is being rejected..."
              rows={4}
              maxLength={500}
              required
              disabled={processingId !== null}
              className={`w-full resize-none rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#090909] placeholder-[#9CA3AF] outline-none transition-all focus:ring-2 disabled:bg-[#F8F9FA] ${
                rejectionError
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
                  : 'border-[#E5E7EB] focus:border-[#F26522] focus:ring-[#F26522]/20'
              }`}
            />

            <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-red-600">{rejectionError}</span>
              <span className="text-[#6B7280]">
                {rejectionReason.length}/500 characters
              </span>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <PrimaryButton
              variant="secondary"
              onClick={closeRejectModal}
              disabled={processingId !== null}
              className="w-full sm:w-auto"
            >
              Cancel
            </PrimaryButton>

            <PrimaryButton
              type="submit"
              variant="danger"
              icon={UserX}
              disabled={!rejectionReason.trim() || processingId !== null}
              className="w-full sm:w-auto"
            >
              Continue
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Reject Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(rejectTarget) && rejectConfirmOpen}
        onClose={() => {
          if (processingId !== null) return;
          setRejectConfirmOpen(false);
        }}
        onConfirm={handleConfirmReject}
        title="Confirm Registration Rejection"
        message="Are you sure you want to reject this customer registration request? The customer will see this reason when checking their status."
        details={
          rejectTarget
            ? [
                { label: 'Customer Name', value: rejectTarget.fullName || '—' },
                { label: 'Email', value: rejectTarget.email || '—' },
                {
                  label: 'Rejection Reason',
                  value:
                    rejectionReason.trim().length > 60
                      ? `${rejectionReason.trim().slice(0, 60)}...`
                      : rejectionReason.trim(),
                },
              ]
            : []
        }
        confirmLabel="Confirm Rejection"
        cancelLabel="Back"
        variant="danger"
        loading={
          Boolean(rejectTarget) && processingId === rejectTarget.requestId
        }
      />
    </DashboardLayout>
  );
}
