import { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { createAccount } from '../../services/accountService';
import { extractApiError } from '../../utils/formatters';
import { validateNonNegativeAmount } from '../../utils/validators';
import { useNotification } from '../../hooks/useNotification';
import GlassCard from '../common/GlassCard';
import InputField from '../common/InputField';
import PrimaryButton from '../common/PrimaryButton';

// Form component allowing an authenticated customer to open a new bank account.
export default function CreateAccountForm({ onAccountCreated }) {
  const [initialBalance, setInitialBalance] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { notify } = useNotification();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const validationError = validateNonNegativeAmount(initialBalance, 'Initial balance');
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const created = await createAccount(initialBalance);
      notify.success(
        `Account ${created.accountNumber} created with balance $${Number(created.balance).toFixed(2)}.`,
        'Account Created'
      );
      setInitialBalance('');
      onAccountCreated?.(created);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to create account.');
      setError(msg);
      notify.error(msg, 'Account Creation Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GlassCard>
      <div className="mb-4">
        <h3 className="text-base font-semibold text-[#090909]">Open New Bank Account</h3>
        <p className="mt-1 text-xs text-[#6B7280]">
          Your new account is automatically linked to your authenticated customer profile.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <InputField
          label="Initial Balance (USD)"
          name="initialBalance"
          type="number"
          step="0.01"
          min="0"
          placeholder="0.00"
          value={initialBalance}
          onChange={(e) => {
            setInitialBalance(e.target.value);
            if (error) setError('');
          }}
          error={error}
          required
          helperText="Enter 0.00 or a positive starting balance."
        />

        <PrimaryButton
          type="submit"
          loading={submitting}
          icon={PlusCircle}
          className="w-full sm:w-auto"
        >
          Create Account
        </PrimaryButton>
      </form>
    </GlassCard>
  );
}
