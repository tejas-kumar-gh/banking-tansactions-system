import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts, updateAccountStatus } from '../../services/accountService';
import { extractApiError, formatCurrency, formatDateTime } from '../../utils/formatters';
import { validateAccountNumber } from '../../utils/validators';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import PrimaryButton from '../../components/common/PrimaryButton';
import SelectField from '../../components/common/SelectField';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import StatusBadge from '../../components/common/StatusBadge';
import DashboardLayout from '../../components/layout/DashboardLayout';

// Admin page for updating account status (ACTIVE, INACTIVE, BLOCKED) with mandatory audit reason.
export default function AccountManagementPage() {
  const { notify } = useNotification();

  const [accountNumber, setAccountNumber] = useState('');
  const [status, setStatus] = useState('BLOCKED');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [myAccounts, setMyAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [recentUpdates, setRecentUpdates] = useState([]);

  const fetchMyAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    try {
      const data = await getMyAccounts();
      setMyAccounts(Array.isArray(data) ? data : []);
    } catch {
      setMyAccounts([]);
    } finally {
      setLoadingAccounts(false);
    }
  }, []);

  useEffect(() => {
    fetchMyAccounts();
  }, [fetchMyAccounts]);

  // Validates account number, target status, and audit reason before opening confirmation dialog.
  const handleReview = (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    const acctErr = validateAccountNumber(accountNumber, 'Account number');
    if (acctErr) nextErrors.accountNumber = acctErr;
    if (!status) nextErrors.status = 'Target status is required.';
    if (!reason.trim()) nextErrors.reason = 'Reason is required by the backend audit log.';

    setErrors(nextErrors);
    setApiError('');

    if (Object.keys(nextErrors).length > 0) return;

    setConfirmOpen(true);
  };

  // Submits the account status update and appends the change to the local session log.
  const handleConfirmUpdate = async () => {
    if (submitting) return;
    setSubmitting(true);
    setApiError('');

    try {
      const res = await updateAccountStatus(accountNumber, { status, reason });

      notify.success(
        `${res.accountNumber} updated to ${res.newStatus}.`,
        'Account Status Updated'
      );

      setRecentUpdates((prev) => [
        {
          accountNumber: res.accountNumber,
          newStatus: res.newStatus,
          reason: reason.trim(),
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);

      setReason('');
      setConfirmOpen(false);
      fetchMyAccounts();
    } catch (err) {
      const msg = extractApiError(err, 'Unable to update account status.');
      setApiError(msg);
      notify.error(msg, 'Status Update Failed');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Account Management"
      subtitle="Activate, deactivate, or block customer accounts with audit reason logging."
    >
      <div className="space-y-6">
        <GlassCard padding="p-4">
          <div className="flex items-start gap-3 text-xs leading-relaxed text-[#4B5563]">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFF3EB] text-[#F26522]">
              <Info className="h-4 w-4" />
            </div>
            <p>
              The backend exposes{' '}
              <code className="rounded bg-[#F8F9FA] px-1.5 py-0.5 font-mono text-[#090909]">
                PATCH /api/accounts/{'{accountNumber}'}/status
              </code>{' '}
              for administrators, but does not expose a global{' '}
              <code className="rounded bg-[#F8F9FA] px-1.5 py-0.5 font-mono text-[#090909]">
                GET /api/accounts
              </code>{' '}
              endpoint to list all customers&apos; accounts. Enter any target account number below to
              update its status.
            </p>
          </div>
        </GlassCard>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Status Update Form */}
          <GlassCard padding="p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F26522]">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-[#090909]">
                Update Account Status
              </h2>
            </div>

            <form onSubmit={handleReview} className="space-y-4" noValidate>
              {apiError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {apiError}
                </div>
              )}

              <InputField
                label="Target Account Number"
                name="accountNumber"
                placeholder="e.g. ACC1001 or ACC1732700000000"
                value={accountNumber}
                onChange={(e) => {
                  setAccountNumber(e.target.value);
                  setErrors((prev) => ({ ...prev, accountNumber: '' }));
                  if (apiError) setApiError('');
                }}
                error={errors.accountNumber}
                required
              />

              <SelectField
                label="New Account Status"
                name="status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setErrors((prev) => ({ ...prev, status: '' }));
                }}
                placeholder=""
                options={[
                  { value: 'ACTIVE', label: 'ACTIVE — Allow all transactions' },
                  { value: 'INACTIVE', label: 'INACTIVE — Temporarily disabled' },
                  { value: 'BLOCKED', label: 'BLOCKED — Frozen by compliance/admin' },
                ]}
                error={errors.status}
                required
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="reason"
                  className="block text-xs font-medium uppercase tracking-wider text-[#4B5563]"
                >
                  Audit Reason <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="reason"
                  name="reason"
                  rows={3}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setErrors((prev) => ({ ...prev, reason: '' }));
                  }}
                  placeholder="Specify the reason recorded in account_status_history..."
                  className={`glass-input w-full rounded-xl px-3.5 py-2.5 text-sm ${
                    errors.reason ? 'border-red-500' : ''
                  }`}
                />
                {errors.reason && <p className="text-xs text-red-600">{errors.reason}</p>}
              </div>

              <PrimaryButton
                type="submit"
                variant={status === 'BLOCKED' ? 'danger' : 'primary'}
                loading={submitting}
                className="w-full py-2.5"
              >
                Review Status Change
              </PrimaryButton>
            </form>
          </GlassCard>

          {/* Session Status History & Own Accounts */}
          <div className="space-y-6">
            <GlassCard>
              <h2 className="mb-3 text-base font-semibold text-[#090909]">
                Session Status Changes
              </h2>
              {recentUpdates.length === 0 ? (
                <p className="text-xs text-[#6B7280]">
                  Status updates submitted during this admin session will appear here.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {recentUpdates.map((item, idx) => (
                    <div
                      key={`${item.accountNumber}-${idx}`}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 text-xs"
                    >
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <div>
                          <p className="font-mono font-semibold text-[#090909]">
                            {item.accountNumber}
                          </p>
                          <p className="mt-0.5 text-[#4B5563]">{item.reason}</p>
                          <p className="mt-1 text-[11px] tabular-nums text-[#6B7280]">
                            {formatDateTime(item.timestamp)}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={item.newStatus} />
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

            <GlassCard>
              <h2 className="mb-3 text-base font-semibold text-[#090909]">
                Your Owned Accounts (<code>/my-accounts</code>)
              </h2>
              {loadingAccounts ? (
                <SkeletonLoader rows={2} />
              ) : myAccounts.length === 0 ? (
                <p className="text-xs text-[#6B7280]">
                  No accounts owned by this admin user.
                </p>
              ) : (
                <div className="space-y-2">
                  {myAccounts.map((acc) => (
                    <div
                      key={acc.accountNumber}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-mono font-medium text-[#090909]">{acc.accountNumber}</p>
                        <p className="tabular-nums text-[#6B7280]">
                          Balance: {formatCurrency(acc.balance)} • Cust #{acc.customerId}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={acc.accountStatus} />
                        <button
                          type="button"
                          onClick={() => setAccountNumber(acc.accountNumber)}
                          className="rounded-lg border border-[#F26522]/25 bg-[#FFF3EB] px-2.5 py-1 text-[11px] font-medium text-[#F26522] hover:bg-[#F26522] hover:text-white"
                        >
                          Select
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmUpdate}
        loading={submitting}
        variant={status === 'BLOCKED' ? 'danger' : 'primary'}
        title="Confirm Account Status Change"
        message="This action updates the account status and inserts an immutable audit record."
        confirmLabel={`Set ${status}`}
        details={[
          { label: 'Account Number', value: accountNumber.trim() },
          { label: 'Target Status', value: status },
          { label: 'Reason', value: reason.trim() },
        ]}
      />
    </DashboardLayout>
  );
}
