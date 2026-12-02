import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Landmark, Lock, Mail, Phone, User, UserPlus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { extractApiError } from '../../utils/formatters';
import { validateEmail } from '../../utils/validators';
import AmbientBackground from '../../components/common/AmbientBackground';
import GlassCard from '../../components/common/GlassCard';
import InputField from '../../components/common/InputField';
import PrimaryButton from '../../components/common/PrimaryButton';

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || !validate()) return;

    setLoading(true);
    setApiError('');

    try {
      await register({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });

      notify.success(
        'Your customer account has been created. Please sign in to continue.',
        'Registration Successful'
      );
      navigate('/login', { replace: true });
    } catch (err) {
      const msg = extractApiError(err, 'Registration failed. Please check your details.');
      setApiError(msg);
      notify.error(msg, 'Registration Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <AmbientBackground />

      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] via-[#22D3EE] to-[#8B5CF6] shadow-lg shadow-blue-500/30">
            <Landmark className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Create Customer Account
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Register to open accounts and process secure transactions
          </p>
        </div>

        <GlassCard padding="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {apiError && (
              <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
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

          <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-[#94A3B8]">
            Already registered?{' '}
            <Link
              to="/login"
              className="font-medium text-[#22D3EE] transition-colors hover:text-[#60A5FA]"
            >
              Sign in here
            </Link>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
