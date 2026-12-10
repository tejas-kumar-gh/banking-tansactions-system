import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts } from '../../services/accountService';
import { transfer } from '../../services/transactionService';
import {
  extractApiError,
  formatCurrency,
  generateIdempotencyKey,
} from '../../utils/formatters';
import { validateAccountNumber, validatePositiveAmount } from '../../utils/validators';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import PrimaryButton from '../../components/common/PrimaryButton';
import SelectField from '../../components/common/SelectField';
import SkeletonLoader from '../../components/common/SkeletonLoader';
import StatusBadge from '../../components/common/StatusBadge';
import DashboardLayout from '../../components/layout/DashboardLayout';

// Dedicated fund transfer page validating sender/receiver accounts and submitting idempotent transfers.
export default function TransferPage() {
  const { notify } = useNotification();

  const [accounts, setAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [fromAccountNumber, setFromAccountNumber] = useState('');
  const [toAccountNumber, setToAccountNumber] = useState('');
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
      if (!fromAccountNumber && safe.length > 0) {
        setFromAccountNumber(safe[0].accountNumber);
      }
    } catch (err) {
      notify.error(extractApiError(err, 'Failed to load your accounts.'), 'Load Failed');
    } finally {
      setLoadingAccounts(false);
    }
  }, [fromAccountNumber, notify]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const selectedSender = accounts.find((a) => a.accountNumber === fromAccountNumber);

  // Validate form inputs and mint an Idempotency-Key before asking the user to confirm.
  const handleReview = (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (!fromAccountNumber) {
      nextErrors.fromAccountNumber = 'Please select a sender account.';
    }

    const toErr = validateAccountNumber(toAccountNumber, 'Receiver account number');
    if (toErr) {
      nextErrors.toAccountNumber = toErr;
    } else if (toAccountNumber.trim() === fromAccountNumber) {
      nextErrors.toAccountNumber = 'Destination account cannot be the same as source account.';
    }

    const amountErr = validatePositiveAmount(amount, 'Transfer amount');
    if (amountErr) {
      nextErrors.amount = amountErr;
    }

    setErrors(nextErrors);
    setApiError('');

    if (Object.keys(nextErrors).length > 0) return;

    setPendingKey(generateIdempotencyKey('trf'));
    setConfirmOpen(true);
  };

  // Submits the transfer request and syncs updated sender/receiver balances locally.
  const handleConfirmTransfer = async () => {
    if (submitting) return;
    setSubmitting(true);
    setApiError('');

    try {
      const result = await transfer({
        fromAccountNumber,
        toAccountNumber,
        amount,
        idempotencyKey: pendingKey,
      });

      setLastResult({
        sender: result.sender,
        receiver: result.receiver,
        amount,
        idempotencyKey: pendingKey,
      });

      setAccounts((prev) =>
        prev.map((acc) => {
          if (result.sender && acc.accountNumber === result.sender.accountNumber) {
            return result.sender;
          }
          if (result.receiver && acc.accountNumber === result.receiver.accountNumber) {
            return result.receiver;
          }
          return acc;
        })
      );

      notify.success(
        `Transferred ${formatCurrency(amount)} to ${toAccountNumber.trim()}.`,
        'Transfer Completed'
      );
      setToAccountNumber('');
      setAmount('');
      setConfirmOpen(false);
    } catch (err) {
      const msg = extractApiError(
        err,
        'Transfer failed. Please check account numbers, status, and balance.'
      );
      setApiError(msg);
      notify.error(msg, 'Transfer Failed');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Transfer Money"
      subtitle="Send funds between accounts atomically with pessimistic locking and idempotency."
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <GlassCard padding="p-6 sm:p-8">
          {loadingAccounts ? (
            <SkeletonLoader rows={4} />
          ) : (
            <form onSubmit={handleReview} className="space-y-5" noValidate>
              {apiError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {apiError}
                </div>
              )}

              <SelectField
                label="From Account"
                name="fromAccountNumber"
                value={fromAccountNumber}
                onChange={(e) => {
                  setFromAccountNumber(e.target.value);
                  setErrors((prev) => ({ ...prev, fromAccountNumber: '' }));
                }}
                placeholder="Select sender account"
                options={accounts.map((acc) => ({
                  value: acc.accountNumber,
                  label: `${acc.accountNumber} — ${formatCurrency(acc.balance)} (${acc.accountStatus})`,
                }))}
                error={errors.fromAccountNumber}
                required
              />

              {selectedSender && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-3 text-xs">
                  <span className="text-[#6B7280]">
                    Sender Balance:{' '}
                    <strong className="tabular-nums text-[#090909]">
                      {formatCurrency(selectedSender.balance)}
                    </strong>
                  </span>
                  <StatusBadge status={selectedSender.accountStatus} />
                </div>
              )}

              <InputField
                label="Receiver Account Number"
                name="toAccountNumber"
                type="text"
                placeholder="e.g. ACC1732700000000"
                value={toAccountNumber}
                onChange={(e) => {
                  setToAccountNumber(e.target.value);
                  setErrors((prev) => ({ ...prev, toAccountNumber: '' }));
                  if (apiError) setApiError('');
                }}
                error={errors.toAccountNumber}
                required
              />

              <InputField
                label="Transfer Amount (USD)"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="250.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setErrors((prev) => ({ ...prev, amount: '' }));
                  if (apiError) setApiError('');
                }}
                error={errors.amount}
                helperText="Both sender and receiver accounts must be ACTIVE."
                required
              />

              <PrimaryButton
                type="submit"
                icon={ArrowLeftRight}
                loading={submitting}
                disabled={accounts.length === 0}
                className="w-full py-3"
              >
                Review Transfer
              </PrimaryButton>
            </form>
          )}
        </GlassCard>

        {lastResult && (
          <GlassCard className="border-emerald-200 bg-emerald-50">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1 space-y-2 text-sm">
                <p className="font-semibold text-[#090909]">Transfer Confirmed by Server</p>
                <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-[#6B7280]">From:</span>{' '}
                    <span className="font-mono font-medium text-[#090909]">
                      {lastResult.sender?.accountNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6B7280]">To:</span>{' '}
                    <span className="font-mono font-medium text-[#090909]">
                      {lastResult.receiver?.accountNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6B7280]">Amount Transferred:</span>{' '}
                    <span className="font-semibold tabular-nums text-emerald-600">
                      {formatCurrency(lastResult.amount)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6B7280]">Updated Sender Balance:</span>{' '}
                    <span className="font-semibold tabular-nums text-[#090909]">
                      {formatCurrency(lastResult.sender?.balance)}
                    </span>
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
        onConfirm={handleConfirmTransfer}
        loading={submitting}
        title="Confirm Money Transfer"
        message="Verify the recipient account number and amount before executing this transfer."
        confirmLabel="Confirm Transfer"
        details={[
          { label: 'From Account', value: fromAccountNumber },
          { label: 'To Account', value: toAccountNumber.trim() },
          { label: 'Amount', value: formatCurrency(amount) },
          { label: 'Idempotency Key', value: pendingKey.slice(0, 24) + '...' },
        ]}
      />
    </DashboardLayout>
  );
}
