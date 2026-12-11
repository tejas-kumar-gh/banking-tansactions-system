import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  CheckCircle2,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';
import { getMyAccounts } from '../../services/accountService';
import { getBeneficiaries } from '../../services/beneficiaryService';
import { transfer, transferToBeneficiary } from '../../services/transactionService';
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

// Dedicated fund transfer page supporting both manual account entry and saved active beneficiary transfers.
export default function TransferPage() {
  const [searchParams] = useSearchParams();
  const { notify } = useNotification();

  const initialBeneficiaryId = searchParams.get('beneficiaryId') || '';

  const [transferMode, setTransferMode] = useState(
    initialBeneficiaryId ? 'BENEFICIARY' : 'MANUAL'
  ); // MANUAL | BENEFICIARY

  const [accounts, setAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);

  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loadingBeneficiaries, setLoadingBeneficiaries] = useState(true);
  const [beneficiariesError, setBeneficiariesError] = useState('');

  const [fromAccountNumber, setFromAccountNumber] = useState('');
  const [toAccountNumber, setToAccountNumber] = useState('');
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState(initialBeneficiaryId);
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingKey, setPendingKey] = useState('');
  // Cache { signature, key } so retries of the exact same payload reuse the same Idempotency-Key.
  const [idempotencyCache, setIdempotencyCache] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  const loadAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    try {
      const data = await getMyAccounts();
      const safe = Array.isArray(data) ? data : [];
      setAccounts(safe);
      setFromAccountNumber((prev) => {
        if (prev) return prev;
        const firstActive = safe.find((a) => a.accountStatus === 'ACTIVE');
        return (firstActive || safe[0])?.accountNumber || '';
      });
    } catch (err) {
      notify.error(extractApiError(err, 'Failed to load your accounts.'), 'Load Failed');
    } finally {
      setLoadingAccounts(false);
    }
  }, [notify]);

  const loadBeneficiaries = useCallback(async () => {
    setLoadingBeneficiaries(true);
    setBeneficiariesError('');
    try {
      const data = await getBeneficiaries();
      const safe = Array.isArray(data) ? data : [];
      setBeneficiaries(safe);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load saved beneficiaries.');
      setBeneficiariesError(msg);
    } finally {
      setLoadingBeneficiaries(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
    loadBeneficiaries();
  }, [loadAccounts, loadBeneficiaries]);

  // Only ACTIVE beneficiaries are eligible for selection in transfers.
  const activeBeneficiaries = useMemo(
    () =>
      beneficiaries.filter(
        (b) => (b.status || '').toUpperCase() === 'ACTIVE'
      ),
    [beneficiaries]
  );

  // Clear any preselected beneficiary if it is missing or no longer ACTIVE once loaded.
  useEffect(() => {
    if (loadingBeneficiaries || !selectedBeneficiaryId) return;
    const stillActive = activeBeneficiaries.some(
      (b) => String(b.beneficiaryId) === String(selectedBeneficiaryId)
    );
    if (!stillActive) {
      setSelectedBeneficiaryId('');
    }
  }, [activeBeneficiaries, loadingBeneficiaries, selectedBeneficiaryId]);

  const selectedSender = useMemo(
    () => accounts.find((a) => a.accountNumber === fromAccountNumber),
    [accounts, fromAccountNumber]
  );

  const selectedBeneficiary = useMemo(
    () =>
      activeBeneficiaries.find(
        (b) => String(b.beneficiaryId) === String(selectedBeneficiaryId)
      ) || null,
    [activeBeneficiaries, selectedBeneficiaryId]
  );

  const buildPayloadSignature = () => {
    const normalizedAmount = String(amount).trim();
    if (transferMode === 'BENEFICIARY') {
      return `BEN|${fromAccountNumber}|${selectedBeneficiaryId}|${normalizedAmount}`;
    }
    return `MAN|${fromAccountNumber}|${toAccountNumber.trim()}|${normalizedAmount}`;
  };

  const handleModeSwitch = (nextMode) => {
    if (submitting || nextMode === transferMode) return;
    setTransferMode(nextMode);
    setErrors({});
    setApiError('');
  };

  // Validate form inputs and either reuse the cached Idempotency-Key (for retries) or mint a new one.
  const handleReview = (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (!fromAccountNumber) {
      nextErrors.fromAccountNumber = 'Please select a source account.';
    }

    if (transferMode === 'BENEFICIARY') {
      if (!selectedBeneficiary) {
        nextErrors.beneficiaryId = 'Please select an active saved beneficiary.';
      }
    } else {
      const toErr = validateAccountNumber(toAccountNumber, 'Receiver account number');
      if (toErr) {
        nextErrors.toAccountNumber = toErr;
      } else if (toAccountNumber.trim() === fromAccountNumber) {
        nextErrors.toAccountNumber =
          'Destination account cannot be the same as source account.';
      }
    }

    const amountErr = validatePositiveAmount(amount, 'Transfer amount');
    if (amountErr) {
      nextErrors.amount = amountErr;
    }

    setErrors(nextErrors);
    setApiError('');

    if (Object.keys(nextErrors).length > 0) return;

    const signature = buildPayloadSignature();
    if (idempotencyCache && idempotencyCache.signature === signature) {
      setPendingKey(idempotencyCache.key);
    } else {
      const freshKey = generateIdempotencyKey(
        transferMode === 'BENEFICIARY' ? 'btrf' : 'trf'
      );
      setPendingKey(freshKey);
      setIdempotencyCache({ signature, key: freshKey });
    }

    setConfirmOpen(true);
  };

  // Executes the transfer (manual or beneficiary-based) using the prepared Idempotency-Key.
  const handleConfirmTransfer = async () => {
    if (submitting) return;
    setSubmitting(true);
    setApiError('');

    try {
      let result;
      let recipientLabel;

      if (transferMode === 'BENEFICIARY') {
        if (!selectedBeneficiary) {
          throw new Error('Selected beneficiary is no longer active or available.');
        }

        // Send only fromAccountNumber, beneficiaryId, and amount; backend resolves destination account.
        result = await transferToBeneficiary(
          {
            fromAccountNumber,
            beneficiaryId: selectedBeneficiary.beneficiaryId,
            amount,
          },
          pendingKey
        );
        recipientLabel = `${selectedBeneficiary.nickname} (${
          result.receiver?.accountNumber || selectedBeneficiary.accountNumber
        })`;
      } else {
        result = await transfer({
          fromAccountNumber,
          toAccountNumber,
          amount,
          idempotencyKey: pendingKey,
        });
        recipientLabel = toAccountNumber.trim();
      }

      setLastResult({
        mode: transferMode,
        beneficiaryNickname:
          transferMode === 'BENEFICIARY' ? selectedBeneficiary?.nickname : null,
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
        `Transferred ${formatCurrency(amount)} to ${recipientLabel}.`,
        'Transfer Completed'
      );

      // Clear cached idempotency key after completion so the next transaction gets a new key.
      setIdempotencyCache(null);
      setPendingKey('');
      setAmount('');
      if (transferMode === 'MANUAL') {
        setToAccountNumber('');
      } else {
        setSelectedBeneficiaryId('');
      }
      setConfirmOpen(false);
    } catch (err) {
      const msg = extractApiError(
        err,
        'Transfer failed. Please check account details, status, and balance.'
      );
      setApiError(msg);
      notify.error(msg, 'Transfer Failed');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const isRetryAvailable =
    Boolean(apiError) &&
    Boolean(idempotencyCache) &&
    idempotencyCache.signature === buildPayloadSignature();

  const confirmDetails =
    transferMode === 'BENEFICIARY' && selectedBeneficiary
      ? [
          { label: 'From Account', value: fromAccountNumber },
          { label: 'Beneficiary', value: selectedBeneficiary.nickname },
          { label: 'Recipient Account', value: selectedBeneficiary.accountNumber },
          { label: 'Amount', value: formatCurrency(amount) },
          { label: 'Idempotency Key', value: pendingKey.slice(0, 24) + '...' },
        ]
      : [
          { label: 'From Account', value: fromAccountNumber },
          { label: 'To Account', value: toAccountNumber.trim() },
          { label: 'Amount', value: formatCurrency(amount) },
          { label: 'Idempotency Key', value: pendingKey.slice(0, 24) + '...' },
        ];

  return (
    <DashboardLayout
      title="Transfer Money"
      subtitle="Send funds between accounts atomically using manual entry or a saved beneficiary."
      actions={
        <Link to="/beneficiaries">
          <PrimaryButton variant="secondary" icon={Users}>
            Manage Beneficiaries
          </PrimaryButton>
        </Link>
      }
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <GlassCard padding="p-6 sm:p-8">
          {/* Transfer Mode Switcher */}
          <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-1">
            <button
              type="button"
              onClick={() => handleModeSwitch('MANUAL')}
              disabled={submitting}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                transferMode === 'MANUAL'
                  ? 'bg-[#090909] text-white shadow-xs'
                  : 'text-[#4B5563] hover:text-[#090909]'
              }`}
            >
              <ArrowLeftRight className="h-4 w-4" />
              <span>Manual Account</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('BENEFICIARY')}
              disabled={submitting}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                transferMode === 'BENEFICIARY'
                  ? 'bg-[#090909] text-white shadow-xs'
                  : 'text-[#4B5563] hover:text-[#090909]'
              }`}
            >
              <UserCheck className="h-4 w-4 text-[#F26522]" />
              <span>Saved Beneficiary</span>
            </button>
          </div>

          {loadingAccounts ? (
            <SkeletonLoader rows={4} />
          ) : (
            <form onSubmit={handleReview} className="space-y-5" noValidate>
              {apiError && (
                <div className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
                  <span>{apiError}</span>
                  {isRetryAvailable && (
                    <PrimaryButton
                      type="button"
                      variant="secondary"
                      icon={RefreshCw}
                      onClick={() => {
                        setPendingKey(idempotencyCache.key);
                        setConfirmOpen(true);
                      }}
                      disabled={submitting}
                      className="shrink-0 px-3 py-1.5 text-xs"
                    >
                      Retry Same Request
                    </PrimaryButton>
                  )}
                </div>
              )}

              <SelectField
                label="From Account"
                name="fromAccountNumber"
                value={fromAccountNumber}
                onChange={(e) => {
                  setFromAccountNumber(e.target.value);
                  setErrors((prev) => ({ ...prev, fromAccountNumber: '' }));
                  if (apiError) setApiError('');
                }}
                placeholder="Select source account"
                options={accounts.map((acc) => ({
                  value: acc.accountNumber,
                  label: `${acc.accountNumber} — ${formatCurrency(acc.balance)} (${acc.accountStatus})`,
                }))}
                error={errors.fromAccountNumber}
                disabled={submitting}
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

              {transferMode === 'BENEFICIARY' ? (
                <div className="space-y-3">
                  {loadingBeneficiaries ? (
                    <SkeletonLoader rows={2} />
                  ) : beneficiariesError ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                      <span>{beneficiariesError}</span>
                      <PrimaryButton
                        type="button"
                        variant="secondary"
                        icon={RefreshCw}
                        onClick={loadBeneficiaries}
                        className="px-3 py-1 text-xs"
                      >
                        Retry
                      </PrimaryButton>
                    </div>
                  ) : activeBeneficiaries.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FA] p-4 text-xs text-[#4B5563]">
                      <p className="font-semibold text-[#090909]">
                        No active beneficiaries available
                      </p>
                      <p className="mt-1 text-[#6B7280]">
                        Add a new beneficiary or activate an existing beneficiary before sending a
                        beneficiary-based transfer.
                      </p>
                      <Link to="/beneficiaries" className="mt-3 inline-block">
                        <PrimaryButton variant="primary" icon={Users} className="px-3 py-1.5 text-xs">
                          Go to Beneficiaries
                        </PrimaryButton>
                      </Link>
                    </div>
                  ) : (
                    <>
                      <SelectField
                        label="Saved Beneficiary"
                        name="beneficiaryId"
                        value={selectedBeneficiaryId}
                        onChange={(e) => {
                          setSelectedBeneficiaryId(e.target.value);
                          setErrors((prev) => ({ ...prev, beneficiaryId: '' }));
                          if (apiError) setApiError('');
                        }}
                        placeholder="Select an active beneficiary"
                        options={activeBeneficiaries.map((b) => ({
                          value: String(b.beneficiaryId),
                          label: `${b.nickname} (${b.accountNumber})`,
                        }))}
                        error={errors.beneficiaryId}
                        helperText="Only ACTIVE beneficiaries can be selected for transfers."
                        disabled={submitting}
                        required
                      />

                      {selectedBeneficiary && (
                        <div className="rounded-xl border border-[#F26522]/25 bg-[#FFF3EB]/60 px-4 py-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="block text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
                                Recipient Account Number (Auto-Resolved)
                              </span>
                              <p className="mt-0.5 font-mono text-sm font-semibold text-[#090909]">
                                {selectedBeneficiary.accountNumber}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-[#4B5563]">
                                {selectedBeneficiary.nickname}
                              </span>
                              <StatusBadge status={selectedBeneficiary.status} />
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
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
                  disabled={submitting}
                  required
                />
              )}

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
                disabled={submitting}
                required
              />

              <PrimaryButton
                type="submit"
                icon={ArrowLeftRight}
                loading={submitting}
                disabled={
                  accounts.length === 0 ||
                  (transferMode === 'BENEFICIARY' &&
                    (loadingBeneficiaries || activeBeneficiaries.length === 0))
                }
                className="w-full py-3"
              >
                {transferMode === 'BENEFICIARY' ? 'Transfer to Beneficiary' : 'Review Transfer'}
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
                      {lastResult.beneficiaryNickname
                        ? `${lastResult.beneficiaryNickname} (${lastResult.receiver?.accountNumber})`
                        : lastResult.receiver?.accountNumber}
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
        onClose={() => !submitting && setConfirmOpen(false)}
        onConfirm={handleConfirmTransfer}
        loading={submitting}
        title={
          transferMode === 'BENEFICIARY'
            ? 'Confirm Beneficiary Transfer'
            : 'Confirm Money Transfer'
        }
        message={
          transferMode === 'BENEFICIARY'
            ? 'Verify the beneficiary and amount before executing this transfer.'
            : 'Verify the recipient account number and amount before executing this transfer.'
        }
        confirmLabel="Confirm Transfer"
        details={confirmDetails}
      />
    </DashboardLayout>
  );
}
