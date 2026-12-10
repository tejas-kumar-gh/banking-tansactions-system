import { Inbox } from 'lucide-react';

// Placeholder card shown when a list or query returns zero records.
export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No data available',
  description = '',
  action = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8F9FA] px-6 py-10 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#F26522]/15 bg-[#FFF3EB] text-[#F26522]">
        <Icon className="h-6 w-6" />
      </div>
      <h4 className="text-sm font-semibold text-[#090909]">{title}</h4>
      {description && (
        <p className="mt-1 max-w-md text-xs leading-relaxed text-[#6B7280]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
