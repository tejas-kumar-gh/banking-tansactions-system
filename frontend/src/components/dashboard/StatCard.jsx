import GlassCard from '../common/GlassCard';

export default function StatCard({
  label,
  value,
  subtext = null,
  icon: Icon = null,
  accent = 'blue',
}) {
  const accentStyles = {
    blue: 'border-[#3B82F6]/30 bg-[#3B82F6]/15 text-[#60A5FA]',
    cyan: 'border-[#22D3EE]/30 bg-[#22D3EE]/15 text-[#22D3EE]',
    purple: 'border-[#8B5CF6]/30 bg-[#8B5CF6]/15 text-[#A78BFA]',
    emerald: 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300',
    amber: 'border-amber-400/30 bg-amber-500/15 text-amber-300',
    rose: 'border-rose-400/30 bg-rose-500/15 text-rose-300',
  };

  return (
    <GlassCard hover padding="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-[#F8FAFC]">
            {value}
          </p>
          {subtext && <p className="mt-1 text-xs text-[#94A3B8]">{subtext}</p>}
        </div>

        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              accentStyles[accent] || accentStyles.blue
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </GlassCard>
  );
}
