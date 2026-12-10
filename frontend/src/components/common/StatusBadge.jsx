const STATUS_STYLES = {
  SUCCESS: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  UP: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  FAILED: 'bg-red-50 text-red-700 border-red-200',
  BLOCKED: 'bg-red-50 text-red-700 border-red-200',

  REJECTED: 'bg-amber-50 text-amber-700 border-amber-200',
  INACTIVE: 'bg-gray-100 text-gray-700 border-[#E5E7EB]',

  PENDING: 'bg-sky-50 text-sky-700 border-sky-200',
  DEPOSIT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  WITHDRAWAL: 'bg-[#FFF3EB] text-[#D95314] border-[#F26522]/25',
  TRANSFER: 'bg-slate-100 text-[#090909] border-[#E5E7EB]',
  ADMIN: 'bg-[#090909] text-white border-[#090909]',
  CUSTOMER: 'bg-[#FFF3EB] text-[#D95314] border-[#F26522]/25',
};

const DOT_COLORS = {
  SUCCESS: 'bg-emerald-600',
  ACTIVE: 'bg-emerald-600',
  COMPLETED: 'bg-emerald-600',
  UP: 'bg-emerald-600',
  FAILED: 'bg-red-600',
  BLOCKED: 'bg-red-600',
  REJECTED: 'bg-amber-600',
  INACTIVE: 'bg-gray-500',
  PENDING: 'bg-sky-600',
};

// Color-coded pill badge for account statuses, transaction statuses/types, and user roles.
export default function StatusBadge({ status, showDot = true, className = '' }) {
  const normalized = (status || 'UNKNOWN').toUpperCase();
  const badgeStyle =
    STATUS_STYLES[normalized] || 'bg-gray-100 text-gray-700 border-[#E5E7EB]';
  const dotColor = DOT_COLORS[normalized];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${badgeStyle} ${className}`}
    >
      {showDot && dotColor && <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />}
      {normalized}
    </span>
  );
}
