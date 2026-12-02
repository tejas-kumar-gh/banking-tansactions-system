import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-gradient-to-r from-[#3B82F6] to-[#2563EB] hover:from-[#60A5FA] hover:to-[#3B82F6] text-white shadow-[0_6px_20px_rgba(59,130,246,0.35)] border border-blue-400/30',
  secondary:
    'bg-white/10 hover:bg-white/15 text-[#F8FAFC] border border-white/15',
  danger:
    'bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white shadow-[0_6px_20px_rgba(244,63,94,0.3)] border border-rose-400/30',
  accent:
    'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:from-[#A78BFA] hover:to-[#60A5FA] text-white shadow-[0_6px_20px_rgba(139,92,246,0.3)] border border-purple-400/30',
};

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
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/50 disabled:cursor-not-allowed disabled:opacity-55 ${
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
