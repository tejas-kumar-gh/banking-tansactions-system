import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts } from '../../services/accountService';
import { withdraw } from '../../services/transactionService';
import {
  extractApiError,
  formatCurrency,
  generateIdempotencyKey,
} from '../../utils/formatters';
import { validatePositiveAmount } from '../../utils/validators';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import PrimaryButton from '../../components/common/PrimaryButton';
import SelectField from '../../components/common/SelectField';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import StatusBadge from '../../components/common/StatusBadge';
import DashboardLayout from '../../components/layout/DashboardLayout';

// Customer withdrawal page validating active status and balance via confirmation dialog and Idempotency-Key.
export default function WithdrawPage() {
  const [searchParams] = useSearchParams();
  const { notify } = useNotification();

  const [accounts, setAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [accountNumber, setAccountNumber] = useState(searchParams.get('account') || '');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingKey, setPendingKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  const loadAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    try {
      const data = await getMyAccounts();
      const safe = Array.isArray(data) ? data : [];
      setAccounts(safe);
      if (!accountNumber && safe.length > 0) {
        setAccountNumber(safe[0].accountNumber);
      }
    } catch (err) {
      notify.error(extractApiError(err, 'Failed to load your accounts.'), 'Load Failed');
    } finally {
      setLoadingAccounts(false);
    }
  }, [accountNumber, notify]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const selectedAccount = accounts.find((a) => a.accountNumber === accountNumber);

  // Validate withdrawal inputs and generate an Idempotency-Key before confirmation.
  const handleReview = (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (!accountNumber) nextErrors.accountNumber = 'Please select an account.';
    const amountErr = validatePositiveAmount(amount, 'Withdrawal amount');
    if (amountErr) nextErrors.amount = amountErr;

    setErrors(nextErrors);
    setApiError('');

    if (Object.keys(nextErrors).length > 0) return;

    setPendingKey(generateIdempotencyKey('wdr'));
    setConfirmOpen(true);
  };

  // Submits the idempotent withdrawal and updates local account balance on success.
  const handleConfirmWithdraw = async () => {
    if (submitting) return;
    setSubmitting(true);
    setApiError('');

    try {
      const updatedAccount = await withdraw({
        accountNumber,
        amount,
        idempotencyKey: pendingKey,
      });

      setLastResult({
        accountNumber: updatedAccount.accountNumber,
        withdrawnAmount: amount,
        newBalance: updatedAccount.balance,
        idempotencyKey: pendingKey,
      });

      setAccounts((prev) =>
        prev.map((acc) =>
          acc.accountNumber === updatedAccount.accountNumber ? updatedAccount : acc
        )
      );

      notify.success(
        `Withdrew ${formatCurrency(amount)} from ${updatedAccount.accountNumber}.`,
        'Withdrawal Confirmed'
      );
      setAmount('');
      setConfirmOpen(false);
    } catch (err) {
      const msg = extractApiError(
        err,
        'Withdrawal failed. Please verify available balance and account status.'
      );
      setApiError(msg);
      notify.error(msg, 'Withdrawal Rejected');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Withdraw Funds"
      subtitle="Withdraw funds from an active account with real-time balance verification."
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <GlassCard padding="p-6 sm:p-8">
          {loadingAccounts ? (
            <SkeletonLoader rows={3} />
          ) : (
            <form onSubmit={handleReview} className="space-y-5" noValidate>
              {apiError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {apiError}
                </div>
              )}

              <SelectField
                label="Source Account"
                name="accountNumber"
                value={accountNumber}
                onChange={(e) => {
                  setAccountNumber(e.target.value);
                  setErrors((prev) => ({ ...prev, accountNumber: '' }));
                }}
                placeholder="Select an account"
                options={accounts.map((acc) => ({
                  value: acc.accountNumber,
                  label: `${acc.accountNumber} — ${formatCurrency(acc.balance)} (${acc.accountStatus})`,
                }))}
                error={errors.accountNumber}
                required
              />

              {selectedAccount && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-3 text-xs">
                  <span className="text-[#6B7280]">
                    Available Balance:{' '}
                    <strong className="tabular-nums text-[#090909]">
                      {formatCurrency(selectedAccount.balance)}
                    </strong>
                  </span>
                  <StatusBadge status={selectedAccount.accountStatus} />
                </div>
              )}

              <InputField
                label="Withdrawal Amount (USD)"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="50.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setErrors((prev) => ({ ...prev, amount: '' }));
                  if (apiError) setApiError('');
                }}
                error={errors.amount}
                helperText="Requires an ACTIVE account with sufficient available balance."
                required
              />

              <PrimaryButton
                type="submit"
                icon={ArrowUpRight}
                loading={submitting}
                disabled={accounts.length === 0}
                className="w-full py-3"
              >
                Review & Withdraw
              </PrimaryButton>
            </form>
          )}
        </GlassCard>

        {lastResult && (
          <GlassCard className="border-emerald-200 bg-emerald-50">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1 space-y-2 text-sm">
                <p className="font-semibold text-[#090909]">Withdrawal Confirmed by Server</p>
                <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-[#6B7280]">Account:</span>{' '}
                    <span className="font-mono font-medium text-[#090909]">
                      {lastResult.accountNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6B7280]">Amount Withdrawn:</span>{' '}
                    <span className="font-semibold tabular-nums text-[#D95314]">
                      {formatCurrency(lastResult.withdrawnAmount)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6B7280]">Remaining Balance:</span>{' '}
                    <span className="font-semibold tabular-nums text-[#090909]">
                      {formatCurrency(lastResult.newBalance)}
                    </span>
                  </div>
                  <div className="truncate">
                    <span className="text-[#6B7280]">Idempotency Key:</span>{' '}
                    <span className="font-mono text-[#4B5563]">{lastResult.idempotencyKey}</span>
                  </div>
                </div>
              </div>
            </div>
          </GlassCard>
        )}
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmWithdraw}
        loading={submitting}
        title="Confirm Withdrawal"
        message="Please confirm the withdrawal details below."
        confirmLabel="Confirm Withdrawal"
        details={[
          { label: 'Source Account', value: accountNumber },
          { label: 'Withdrawal Amount', value: formatCurrency(amount) },
          { label: 'Idempotency Key', value: pendingKey.slice(0, 24) + '...' },
        ]}
      />
    </DashboardLayout>
  );
}
