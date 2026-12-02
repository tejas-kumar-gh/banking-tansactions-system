import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No data available',
  description = '',
  action = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] text-[#94A3B8]">
        <Icon className="h-6 w-6" />
      </div>
      <h4 className="text-sm font-semibold text-[#F8FAFC]">{title}</h4>
      {description && (
        <p className="mt-1 max-w-md text-xs leading-relaxed text-[#94A3B8]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
