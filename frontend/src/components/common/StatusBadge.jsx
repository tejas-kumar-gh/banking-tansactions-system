const STATUS_STYLES = {
  SUCCESS: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  ACTIVE: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  COMPLETED: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  UP: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',

  FAILED: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
  BLOCKED: 'bg-rose-500/15 text-rose-300 border-rose-400/30',

  REJECTED: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  INACTIVE: 'bg-amber-500/15 text-amber-300 border-amber-400/30',

  PENDING: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  DEPOSIT: 'bg-emerald-500/10 text-emerald-300 border-emerald-400/25',
  WITHDRAWAL: 'bg-amber-500/10 text-amber-300 border-amber-400/25',
  TRANSFER: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
};

const DOT_COLORS = {
  SUCCESS: 'bg-emerald-400',
  ACTIVE: 'bg-emerald-400',
  COMPLETED: 'bg-emerald-400',
  UP: 'bg-emerald-400',
  FAILED: 'bg-rose-400',
  BLOCKED: 'bg-rose-400',
  REJECTED: 'bg-amber-400',
  INACTIVE: 'bg-amber-400',
  PENDING: 'bg-sky-400',
};

export default function StatusBadge({ status, showDot = true, className = '' }) {
  const normalized = (status || 'UNKNOWN').toUpperCase();
  const badgeStyle =
    STATUS_STYLES[normalized] || 'bg-slate-500/15 text-slate-300 border-slate-400/30';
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
