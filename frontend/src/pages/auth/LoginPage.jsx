import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Clock, Lock, LogIn, Mail, XCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { extractApiError } from '../../utils/formatters';
import { validateEmail } from '../../utils/validators';
import AmbientBackground from '../../components/common/AmbientBackground';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import PrimaryButton from '../../components/common/PrimaryButton';
import { BrandLogo } from '../../components/layout/Sidebar';

// Customer and admin sign-in page handling JWT authentication and pending/rejected approval 403 states.
export default function LoginPage() {
  const { isAuthenticated, isAdmin, login } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/dashboard'} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (apiError) setApiError(null);
  };

  const validate = () => {
    const nextErrors = {};
    const emailErr = validateEmail(form.email);
    if (emailErr) nextErrors.email = emailErr;
    if (!form.password) nextErrors.password = 'Password is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  // Validates credentials and routes users based on role, surfacing 403 approval status feedback.
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !validate()) return;

    setLoading(true);
    setApiError(null);

    try {
      const loggedInUser = await login({
        email: form.email,
        password: form.password,
      });

      notify.success('Welcome back to AetherBank.', 'Login Successful');
      navigate(loggedInUser.role === 'ADMIN' ? '/admin/dashboard' : '/dashboard', {
        replace: true,
      });
    } catch (err) {
      const statusCode = err?.response?.status ?? null;
      const registrationStatus = err?.response?.data?.status
        ? String(err.response.data.status).toUpperCase()
        : null;
      const msg = extractApiError(err, 'Invalid email or password.');

      setApiError({
        message: msg,
        statusCode,
        registrationStatus,
      });

      if (statusCode === 403 && registrationStatus === 'PENDING') {
        notify.warning(msg, 'Approval Pending');
      } else if (statusCode === 403 && registrationStatus === 'REJECTED') {
        notify.error(msg, 'Registration Rejected');
      } else if (statusCode === 403) {
        notify.error(msg, 'Registration Not Approved');
      } else {
        notify.error(msg, 'Sign In Failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const isPending403 =
    apiError?.statusCode === 403 && apiError?.registrationStatus === 'PENDING';
  const isRejected403 =
    apiError?.statusCode === 403 && apiError?.registrationStatus === 'REJECTED';
  const isApprovalBlocked = apiError?.statusCode === 403;

  const AlertIcon = isPending403 ? Clock : isRejected403 ? XCircle : AlertCircle;

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#F8F9FA] px-4 py-10">
      <AmbientBackground />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#090909]">
            Sign in to AetherBank
          </h1>
          <p className="mt-1.5 text-sm text-[#6B7280]">
            Multi-Threaded Banking Transaction Processing System
          </p>
        </div>

        <GlassCard padding="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {apiError && (
              <div
                role="alert"
                className={`rounded-xl border px-3.5 py-3 text-xs ${
                  isPending403
                    ? 'border-orange-200 bg-orange-50 text-orange-900'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <AlertIcon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isPending403 ? 'text-[#F26522]' : 'text-red-600'
                    }`}
                  />
                  <div className="space-y-2">
                    <p className="font-medium leading-relaxed">{apiError.message}</p>

                    {isApprovalBlocked && (
                      <Link
                        to="/registration-status"
                        className="inline-flex items-center gap-1 font-semibold text-[#F26522] underline underline-offset-2 transition-colors hover:text-[#D95314]"
                      >
                        Check registration status
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}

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
              label="Password"
              name="password"
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              icon={Lock}
              autoComplete="current-password"
              required
            />

            <PrimaryButton
              type="submit"
              loading={loading}
              icon={LogIn}
              className="mt-2 w-full py-3"
            >
              Sign In
            </PrimaryButton>
          </form>

          <div className="mt-6 space-y-2 border-t border-[#E5E7EB] pt-5 text-center text-sm text-[#6B7280]">
            <p>
              Don&apos;t have a banking account yet?{' '}
              <Link
                to="/register"
                className="font-semibold text-[#F26522] transition-colors hover:text-[#D95314]"
              >
                Create an account
              </Link>
            </p>
            <p className="text-xs">
              Waiting for approval?{' '}
              <Link
                to="/registration-status"
                className="font-semibold text-[#090909] underline decoration-[#D1D5DB] underline-offset-2 transition-colors hover:text-[#F26522]"
              >
                Check registration status
              </Link>
            </p>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
