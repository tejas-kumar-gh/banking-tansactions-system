import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import { transfer } from '../../services/transactionService';
import {
  extractApiError,
  formatCurrency,
  generateIdempotencyKey,
} from '../../utils/formatters';
import { validateAccountNumber, validatePositiveAmount } from '../../utils/validators';
import InputField from '../common/InputField';
import PrimaryButton from '../common/PrimaryButton';
import SelectField from '../common/SelectField';
import StatusBadge from '../common/StatusBadge';

const TRANSFER_MODES = [
  { id: 'IMPS', label: 'IMPS', subtitle: 'Instant 24x7' },
  { id: 'NEFT', label: 'NEFT', subtitle: 'Standard Batch' },
  { id: 'RTGS', label: 'RTGS', subtitle: 'High Value' },
];

// Slide-over drawer implementing a 3-step (FORM -> REVIEW -> SUCCESS) idempotent transfer flow.
export default function TransferModal({
  isOpen,
  onClose,
  accounts = [],
  recentBeneficiaries = [],
  initialMode = 'IMPS',
  onTransferSuccess,
}) {
  const { notify } = useNotification();

  const [fromAccountNumber, setFromAccountNumber] = useState('');
  const [toAccountNumber, setToAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [transferMode, setTransferMode] = useState(initialMode);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [step, setStep] = useState('FORM'); // FORM | REVIEW | SUCCESS
  const [pendingKey, setPendingKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  // Reset form fields and default to the first active sender account each time the drawer opens.
  useEffect(() => {
    if (!isOpen) return;
    setTransferMode(initialMode || 'IMPS');
    setStep('FORM');
    setApiError('');
    setErrors({});
    setLastResult(null);
    setToAccountNumber('');
    setAmount('');
    if (accounts.length > 0) {
      const firstActive = accounts.find((a) => a.accountStatus === 'ACTIVE') || accounts[0];
      setFromAccountNumber(firstActive.accountNumber);
    } else {
      setFromAccountNumber('');
    }
  }, [isOpen, initialMode, accounts]);

  // Allow Escape key to dismiss the drawer unless a transfer request is currently in flight.
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  const selectedSender = useMemo(
    () => accounts.find((a) => a.accountNumber === fromAccountNumber),
    [accounts, fromAccountNumber]
  );

  const beneficiaryOptions = useMemo(() => {
    const map = new Map();
    accounts.forEach((acc) => {
      if (acc.accountNumber && acc.accountNumber !== fromAccountNumber) {
        map.set(acc.accountNumber, {
          accountNumber: acc.accountNumber,
          tag: 'My Account',
        });
      }
    });
    recentBeneficiaries.forEach((acctNum) => {
      if (acctNum && acctNum !== fromAccountNumber && !map.has(acctNum)) {
        map.set(acctNum, {
          accountNumber: acctNum,
          tag: 'Recent',
        });
      }
    });
    return Array.from(map.values());
  }, [accounts, fromAccountNumber, recentBeneficiaries]);

  if (!isOpen) return null;

  // Generate a single Idempotency-Key when entering REVIEW so retries/double-clicks reuse the same key.
  const handleReview = (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (!fromAccountNumber) {
      nextErrors.fromAccountNumber = 'Please select a sender account.';
    }

    const toErr = validateAccountNumber(toAccountNumber, 'Beneficiary account number');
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
    setStep('REVIEW');
  };

  // Submits the confirmed transfer payload with the generated Idempotency-Key header.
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
        mode: transferMode,
        idempotencyKey: pendingKey,
      });
      setStep('SUCCESS');

      notify.success(
        `Transferred ${formatCurrency(amount)} to ${toAccountNumber.trim()} (${transferMode}).`,
        'Transfer Completed'
      );

      await onTransferSuccess?.(result);
    } catch (err) {
      const msg = extractApiError(
        err,
        'Transfer failed. Please check account numbers, status, and balance.'
      );
      setApiError(msg);
      setStep('FORM');
      notify.error(msg, 'Transfer Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#090909]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Transfer Money"
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-[#E5E7EB] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#090909] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F26522] text-white">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Transfer Money</h2>
              <p className="text-xs text-neutral-400">
                Atomic fund transfer with idempotency protection
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => !submitting && onClose?.()}
            aria-label="Close transfer drawer"
            className="rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-[#1E1E1E] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === 'FORM' && (
            <form onSubmit={handleReview} className="space-y-5" noValidate>
              {apiError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                  {apiError}
                </div>
              )}

              <div>
                <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#4B5563]">
                  Transfer Rail
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {TRANSFER_MODES.map((mode) => {
                    const selected = transferMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setTransferMode(mode.id)}
                        className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          selected
                            ? 'border-[#F26522] bg-[#FFF3EB] text-[#090909]'
                            : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F8F9FA]'
                        }`}
                      >
                        <p
                          className={`text-xs font-bold ${
                            selected ? 'text-[#F26522]' : 'text-[#090909]'
                          }`}
                        >
                          {mode.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B7280]">{mode.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <SelectField
                label="From Account"
                name="modalFromAccountNumber"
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
                <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 text-xs">
                  <span className="text-[#6B7280]">
                    Available:{' '}
                    <strong className="tabular-nums text-[#090909]">
                      {formatCurrency(selectedSender.balance)}
                    </strong>
                  </span>
                  <StatusBadge status={selectedSender.accountStatus} />
                </div>
              )}

              <div className="space-y-2">
                <InputField
                  label="Beneficiary Account Number"
                  name="modalToAccountNumber"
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

                {beneficiaryOptions.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
                      Quick Select Beneficiary
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {beneficiaryOptions.map((item) => (
                        <button
                          key={item.accountNumber}
                          type="button"
                          onClick={() => {
                            setToAccountNumber(item.accountNumber);
                            setErrors((prev) => ({ ...prev, toAccountNumber: '' }));
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors ${
                            toAccountNumber.trim() === item.accountNumber
                              ? 'border-[#F26522] bg-[#FFF3EB] text-[#D95314]'
                              : 'border-[#E5E7EB] bg-[#F8F9FA] text-[#090909] hover:border-[#D1D5DB]'
                          }`}
                        >
                          <span>{item.accountNumber}</span>
                          <span className="font-sans text-[10px] text-[#6B7280]">{item.tag}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <InputField
                label="Amount (USD)"
                name="modalAmount"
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

              <div className="flex gap-3 pt-2">
                <PrimaryButton
                  variant="secondary"
                  onClick={onClose}
                  className="flex-1"
                >
                  Cancel
                </PrimaryButton>
                <PrimaryButton
                  type="submit"
                  icon={ArrowLeftRight}
                  disabled={accounts.length === 0}
                  className="flex-1"
                >
                  Review Transfer
                </PrimaryButton>
              </div>
            </form>
          )}

          {step === 'REVIEW' && (
            <div className="space-y-5">
              <div className="flex items-start gap-3 rounded-xl border border-[#F26522]/20 bg-[#FFF3EB] p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#F26522]" />
                <div>
                  <h3 className="text-sm font-semibold text-[#090909]">Confirm Transfer Details</h3>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    This request submits directly to the backend transfer service with an
                    idempotency key.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#E5E7EB] rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] text-sm">
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#6B7280]">Transfer Mode</span>
                  <span className="font-semibold text-[#090909]">{transferMode}</span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#6B7280]">From Account</span>
                  <span className="font-mono text-xs font-semibold text-[#090909]">
                    {fromAccountNumber}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#6B7280]">Beneficiary Account</span>
                  <span className="font-mono text-xs font-semibold text-[#090909]">
                    {toAccountNumber.trim()}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#6B7280]">Amount</span>
                  <span className="text-base font-bold tabular-nums text-[#F26522]">
                    {formatCurrency(amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#6B7280]">Idempotency Key</span>
                  <span className="font-mono text-[11px] text-[#4B5563]">
                    {pendingKey.slice(0, 22)}...
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <PrimaryButton
                  variant="secondary"
                  onClick={() => setStep('FORM')}
                  disabled={submitting}
                  className="flex-1"
                >
                  Back
                </PrimaryButton>
                <PrimaryButton
                  onClick={handleConfirmTransfer}
                  loading={submitting}
                  className="flex-1"
                >
                  Confirm & Send
                </PrimaryButton>
              </div>
            </div>
          )}

          {step === 'SUCCESS' && lastResult && (
            <div className="space-y-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                  <div>
                    <h3 className="text-base font-semibold text-[#090909]">
                      Transfer Confirmed by Server
                    </h3>
                    <p className="mt-1 text-xs text-[#4B5563]">
                      Processed via {lastResult.mode} and recorded in your account ledger.
                    </p>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-[#E5E7EB] rounded-xl border border-[#E5E7EB] bg-white text-sm">
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#6B7280]">From</span>
                  <span className="font-mono text-xs font-medium text-[#090909]">
                    {lastResult.sender?.accountNumber}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#6B7280]">To</span>
                  <span className="font-mono text-xs font-medium text-[#090909]">
                    {lastResult.receiver?.accountNumber}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#6B7280]">Transferred Amount</span>
                  <span className="font-bold tabular-nums text-emerald-600">
                    {formatCurrency(lastResult.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#6B7280]">Updated Sender Balance</span>
                  <span className="font-semibold tabular-nums text-[#090909]">
                    {formatCurrency(lastResult.sender?.balance)}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <PrimaryButton
                  variant="secondary"
                  onClick={() => {
                    setStep('FORM');
                    setToAccountNumber('');
                    setAmount('');
                    setLastResult(null);
                  }}
                  className="flex-1"
                >
                  New Transfer
                </PrimaryButton>
                <PrimaryButton onClick={onClose} className="flex-1">
                  Done
                </PrimaryButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
