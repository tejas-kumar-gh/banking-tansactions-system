import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[#F26522] hover:bg-[#D95314] text-white border border-[#F26522] shadow-xs',
  secondary:
    'bg-white hover:bg-[#F8F9FA] text-[#090909] border border-[#E5E7EB]',
  danger:
    'bg-red-600 hover:bg-red-700 text-white border border-red-600 shadow-xs',
  accent:
    'bg-[#090909] hover:bg-[#1E1E1E] text-white border border-[#090909] shadow-xs',
};

// Standard button component with primary, secondary, danger, and accent variants plus loading spinner.
export default function PrimaryButton({
  children,
  type = 'button',
  variant = 'primary',
  loading = false,
  disabled = false,
  className = '',
  icon: Icon = null,
  onClick,
  ...rest
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#F26522]/40 disabled:cursor-not-allowed disabled:opacity-55 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : Icon ? (
        <Icon className="h-4 w-4" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
