import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock, LogIn, Mail } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { extractApiError } from '../../utils/formatters';
import { validateEmail } from '../../utils/validators';
import AmbientBackground from '../../components/common/AmbientBackground';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import PrimaryButton from '../../components/common/PrimaryButton';
import { BrandLogo } from '../../components/layout/Sidebar';

export default function LoginPage() {
  const { isAuthenticated, isAdmin, login } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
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
    if (apiError) setApiError('');
  };

  const validate = () => {
    const nextErrors = {};
    const emailErr = validateEmail(form.email);
    if (emailErr) nextErrors.email = emailErr;
    if (!form.password) nextErrors.password = 'Password is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !validate()) return;

    setLoading(true);
    setApiError('');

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
      const msg = extractApiError(err, 'Invalid email or password.');
      setApiError(msg);
      notify.error(msg, 'Sign In Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#F8F9FA] px-4 py-10">
      <AmbientBackground />

      <div className="w-full max-w-md space-y-6">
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
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {apiError}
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

          <div className="mt-6 border-t border-[#E5E7EB] pt-5 text-center text-sm text-[#6B7280]">
            Don&apos;t have a banking account yet?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#F26522] transition-colors hover:text-[#D95314]"
            >
              Create an account
            </Link>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
