import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { saveStatusToken } from '../../services/registrationStatusService';
import { extractApiError } from '../../utils/formatters';
import { validateEmail } from '../../utils/validators';
import AmbientBackground from '../../components/common/AmbientBackground';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import PrimaryButton from '../../components/common/PrimaryButton';
import { BrandLogo } from '../../components/layout/Sidebar';

// Customer registration page submitting new accounts for admin approval and displaying the status token.
export default function RegisterPage() {
  const { isAuthenticated, isAdmin, register } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedRegistration, setSubmittedRegistration] = useState(null);
  const [copiedToken, setCopiedToken] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/dashboard'} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (apiError) setApiError('');
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.fullName.trim()) {
      nextErrors.fullName = 'Full name is required.';
    }

    const emailErr = validateEmail(form.email);
    if (emailErr) nextErrors.email = emailErr;

    if (!form.phone.trim()) {
      nextErrors.phone = 'Phone number is required.';
    } else if (form.phone.trim().length > 15) {
      nextErrors.phone = 'Phone number cannot exceed 15 characters.';
    }

    if (!form.password) {
      nextErrors.password = 'Password is required.';
    } else if (form.password.length < 8) {
      nextErrors.password = 'Password must contain at least 8 characters.';
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.';
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  // Validates registration fields, submits the application, and persists the returned status token.
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !validate()) return;

    setLoading(true);
    setApiError('');

    try {
      const response = await register({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });

      if (response?.statusToken) {
        saveStatusToken(response.statusToken);
      }

      setSubmittedRegistration({
        message:
          response?.message ||
          'Your registration request has been submitted and is awaiting admin approval.',
        status: response?.status || 'PENDING',
        statusToken: response?.statusToken || '',
      });

      notify.success(
        'Your registration request has been submitted and is awaiting admin approval.',
        'Registration Submitted'
      );
    } catch (err) {
      const msg = extractApiError(err, 'Registration failed. Please check your details.');
      setApiError(msg);
      notify.error(msg, 'Registration Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyToken = async () => {
    if (!submittedRegistration?.statusToken) return;
    try {
      await navigator.clipboard.writeText(submittedRegistration.statusToken);
      setCopiedToken(true);
      notify.success('Status token copied to clipboard.', 'Token Copied');
      setTimeout(() => setCopiedToken(false), 2500);
    } catch {
      notify.warning('Unable to copy automatically. Please copy the token manually.');
    }
  };

  const handleCheckStatus = () => {
    navigate('/registration-status', {
      state: submittedRegistration?.statusToken
        ? { statusToken: submittedRegistration.statusToken }
        : undefined,
    });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#F8F9FA] px-4 py-10">
      <AmbientBackground />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#090909]">
            {submittedRegistration ? 'Registration Submitted' : 'Create Customer Account'}
          </h1>
          <p className="mt-1.5 text-sm text-[#6B7280]">
            {submittedRegistration
              ? 'Your application is pending administrator review'
              : 'Register to apply for secure digital banking access'}
          </p>
        </div>

        <GlassCard padding="p-6 sm:p-8">
          {submittedRegistration ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#F26522] shadow-xs">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#090909]">
                        Awaiting Admin Approval
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#C2410C]">
                        <CheckCircle2 className="h-3 w-3" />
                        {submittedRegistration.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">
                      {submittedRegistration.message}
                    </p>
                  </div>
                </div>
              </div>

              {submittedRegistration.statusToken && (
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      Registration Status Token
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyToken}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#090909] transition-colors hover:border-[#F26522] hover:text-[#F26522]"
                    >
                      {copiedToken ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-2 break-all rounded-lg border border-[#E5E7EB] bg-white px-3 py-2.5 font-mono text-xs text-[#090909] select-all">
                    {submittedRegistration.statusToken}
                  </p>

                  <p className="mt-2 flex items-start gap-1.5 text-xs text-[#6B7280]">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F26522]" />
                    <span>
                      Saved securely in this browser. Keep this token safe to check your approval status anytime.
                    </span>
                  </p>
                </div>
              )}

              <div className="space-y-3 pt-1">
                <PrimaryButton
                  type="button"
                  onClick={handleCheckStatus}
                  icon={ArrowRight}
                  className="w-full py-3"
                >
                  Check Registration Status
                </PrimaryButton>

                <Link
                  to="/login"
                  className="flex w-full items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-medium text-[#090909] transition-colors hover:bg-[#F8F9FA]"
                >
                  Back to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {apiError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                    {apiError}
                  </div>
                )}

                <InputField
                  label="Full Name"
                  name="fullName"
                  type="text"
                  placeholder="Alex Morgan"
                  value={form.fullName}
                  onChange={handleChange}
                  error={errors.fullName}
                  icon={User}
                  autoComplete="name"
                  required
                />

                <InputField
                  label="Email Address"
                  name="email"
                  type="email"
                  placeholder="alex.morgan@example.com"
                  value={form.email}
                  onChange={handleChange}
                  error={errors.email}
                  icon={Mail}
                  autoComplete="email"
                  required
                />

                <InputField
                  label="Phone Number"
                  name="phone"
                  type="tel"
                  placeholder="9876543210"
                  value={form.phone}
                  onChange={handleChange}
                  error={errors.phone}
                  icon={Phone}
                  autoComplete="tel"
                  required
                />

                <InputField
                  label="Password"
                  name="password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={form.password}
                  onChange={handleChange}
                  error={errors.password}
                  icon={Lock}
                  helperText="Must be at least 8 characters long."
                  autoComplete="new-password"
                  required
                />

                <InputField
                  label="Confirm Password"
                  name="confirmPassword"
                  type="password"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  error={errors.confirmPassword}
                  icon={Lock}
                  autoComplete="new-password"
                  required
                />

                <PrimaryButton
                  type="submit"
                  loading={loading}
                  icon={UserPlus}
                  className="mt-2 w-full py-3"
                >
                  Register Account
                </PrimaryButton>
              </form>

              <div className="mt-6 space-y-2 border-t border-[#E5E7EB] pt-5 text-center text-sm text-[#6B7280]">
                <p>
                  Already registered?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-[#F26522] transition-colors hover:text-[#D95314]"
                  >
                    Sign in here
                  </Link>
                </p>
                <p className="text-xs">
                  Submitted an application?{' '}
                  <Link
                    to="/registration-status"
                    className="font-semibold text-[#090909] underline decoration-[#D1D5DB] underline-offset-2 transition-colors hover:text-[#F26522]"
                  >
                    Check registration status
                  </Link>
                </p>
              </div>
            </>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
