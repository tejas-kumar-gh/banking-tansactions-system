import GlassCard from '../common/GlassCard';

// Summary KPI card used on customer and admin dashboards.
export default function StatCard({
  label,
  value,
  subtext = null,
  icon: Icon = null,
  accent = 'orange',
}) {
  const accentStyles = {
    orange: 'bg-[#FFF3EB] text-[#F26522]',
    blue: 'bg-[#FFF3EB] text-[#F26522]',
    cyan: 'bg-[#FFF3EB] text-[#F26522]',
    purple: 'bg-[#FFF3EB] text-[#F26522]',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-red-50 text-red-600',
    dark: 'bg-[#090909] text-white',
  };

  return (
    <GlassCard hover padding="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-[#6B7280]">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight tabular-nums text-[#090909]">
            {value}
          </p>
          {subtext && <p className="mt-1 text-xs text-[#6B7280]">{subtext}</p>}
        </div>

        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              accentStyles[accent] || accentStyles.orange
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </GlassCard>
  );
}
