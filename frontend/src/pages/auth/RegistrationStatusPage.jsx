import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  KeyRound,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';

import {
  checkRegistrationStatus,
  clearSavedStatusToken,
  getSavedStatusToken,
} from '../../services/registrationStatusService';
import { extractApiError, formatDateTime } from '../../utils/formatters';
import AmbientBackground from '../../components/common/AmbientBackground';
import GlassCard from '../../components/common/GlassCard';
import PrimaryButton from '../../components/common/PrimaryButton';
import { BrandLogo } from '../../components/layout/Sidebar';

const STATUS_CONFIG = {
  PENDING: {
    label: 'PENDING – Awaiting Admin Approval',
    description: 'Your registration is awaiting admin approval.',
    icon: Clock,
    className: 'border-orange-200 bg-orange-50 text-orange-800',
  },
  APPROVED: {
    label: 'APPROVED – Registration Approved',
    description: 'Your registration has been approved. You can now log in.',
    icon: CheckCircle,
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  REJECTED: {
    label: 'REJECTED – Registration Rejected',
    description: 'Your registration request has been rejected.',
    icon: XCircle,
    className: 'border-red-200 bg-red-50 text-red-800',
  },
};

// Public registration status page allowing applicants to look up approval progress via their token.
export default function RegistrationStatusPage() {
  const location = useLocation();
  const savedBrowserToken = getSavedStatusToken();
  const initialToken = location.state?.statusToken || savedBrowserToken || '';

  const [statusToken, setStatusToken] = useState(initialToken);
  const [hasSavedToken, setHasSavedToken] = useState(Boolean(savedBrowserToken));
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Submits the status token to POST /api/auth/registration/status and renders the review outcome.
  const handleCheckStatus = async (event) => {
    event.preventDefault();

    if (!statusToken.trim()) {
      setError('Please enter your registration status token.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const data = await checkRegistrationStatus(statusToken);
      setResult(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to retrieve registration status.'));
    } finally {
      setLoading(false);
    }
  };

  const handleClearSaved = () => {
    clearSavedStatusToken();
    setHasSavedToken(false);
    setStatusToken('');
    setResult(null);
    setError('');
  };

  const normalizedStatus = result?.status ? result.status.toUpperCase() : '';
  const config = normalizedStatus ? STATUS_CONFIG[normalizedStatus] : null;
  const StatusIcon = config?.icon || AlertCircle;

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#F8F9FA] px-4 py-10">
      <AmbientBackground />

      <div className="relative z-10 w-full max-w-lg space-y-6">
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <BrandLogo size="lg" />
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#090909]">
            Registration Status
          </h1>

          <p className="mt-1.5 text-sm text-[#6B7280]">
            Check the approval status of your AetherBank customer registration.
          </p>
        </div>

        <GlassCard padding="p-6 sm:p-8">
          <form onSubmit={handleCheckStatus} className="space-y-4" noValidate>
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="statusToken"
                  className="block text-xs font-medium uppercase tracking-wide text-[#090909]"
                >
                  Status Token <span className="text-[#F26522]">*</span>
                </label>

                {hasSavedToken && (
                  <button
                    type="button"
                    onClick={handleClearSaved}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] transition-colors hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear saved token
                  </button>
                )}
              </div>

              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#9CA3AF]">
                  <KeyRound className="h-4 w-4" />
                </span>
                <input
                  id="statusToken"
                  type="text"
                  value={statusToken}
                  onChange={(event) => {
                    setStatusToken(event.target.value);
                    setError('');
                    setResult(null);
                  }}
                  placeholder="Paste your registration status token"
                  autoComplete="off"
                  spellCheck={false}
                  required
                  className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#090909] placeholder-[#9CA3AF] outline-none transition-all duration-150 focus:border-[#F26522] focus:ring-2 focus:ring-[#F26522]/20"
                />
              </div>

              <p className="mt-1.5 text-xs text-[#6B7280]">
                {hasSavedToken && statusToken === savedBrowserToken
                  ? 'Loaded your saved registration token from this browser.'
                  : 'Enter the status token provided after completing registration.'}
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <PrimaryButton
              type="submit"
              icon={Search}
              loading={loading}
              disabled={!statusToken.trim()}
              className="w-full py-3"
            >
              Check Status
            </PrimaryButton>
          </form>

          {result && (
            <div className="mt-6 border-t border-[#E5E7EB] pt-6">
              <div
                className={`rounded-xl border p-4 ${
                  config?.className || 'border-[#E5E7EB] bg-[#F8F9FA] text-[#090909]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <StatusIcon className="mt-0.5 h-6 w-6 shrink-0" />

                  <div>
                    <h2 className="text-sm font-semibold">
                      {config?.label || normalizedStatus}
                    </h2>

                    <p className="mt-1 text-xs leading-relaxed">
                      {result.message || config?.description}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="text-[#6B7280]">Approval Status</span>
                  <span className="font-semibold text-[#090909]">
                    {normalizedStatus}
                  </span>
                </div>

                {result.requestedAt && (
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-[#6B7280]">Request Date</span>
                    <span className="text-right font-medium text-[#090909]">
                      {formatDateTime(result.requestedAt)}
                    </span>
                  </div>
                )}

                {result.reviewedAt && (
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-[#6B7280]">Review Date</span>
                    <span className="text-right font-medium text-[#090909]">
                      {formatDateTime(result.reviewedAt)}
                    </span>
                  </div>
                )}
              </div>

              {normalizedStatus === 'REJECTED' && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-red-800">
                    Rejection Reason
                  </p>
                  <p className="mt-1.5 text-sm text-red-700">
                    {result.rejectionReason || 'No rejection reason was provided.'}
                  </p>
                </div>
              )}

              {normalizedStatus === 'APPROVED' && (
                <Link
                  to="/login"
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F26522] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D95314]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Proceed to Login
                </Link>
              )}
            </div>
          )}
        </GlassCard>

        <div className="space-y-1 text-center text-sm text-[#6B7280]">
          <p>
            Already approved?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#F26522] transition-colors hover:text-[#D95314]"
            >
              Sign in
            </Link>
          </p>
          <p className="text-xs">
            Need to submit a new application?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#090909] underline decoration-[#D1D5DB] underline-offset-2 transition-colors hover:text-[#F26522]"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
