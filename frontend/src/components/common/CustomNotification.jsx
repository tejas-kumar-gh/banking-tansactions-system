import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';

const TYPE_CONFIG = {
  success: {
    icon: CheckCircle2,
    border: 'border-emerald-400/35',
    bg: 'bg-emerald-950/80',
    iconColor: 'text-emerald-400',
  },
  error: {
    icon: AlertCircle,
    border: 'border-rose-400/35',
    bg: 'bg-rose-950/80',
    iconColor: 'text-rose-400',
  },
  warning: {
    icon: AlertTriangle,
    border: 'border-amber-400/35',
    bg: 'bg-amber-950/80',
    iconColor: 'text-amber-400',
  },
  info: {
    icon: Info,
    border: 'border-sky-400/35',
    bg: 'bg-slate-900/85',
    iconColor: 'text-[#22D3EE]',
  },
};

export default function CustomNotification() {
  const { notifications, dismissNotification } = useNotification();

  if (!notifications.length) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed right-4 top-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 pl-4"
    >
      {notifications.map((item) => {
        const config = TYPE_CONFIG[item.type] || TYPE_CONFIG.info;
        const Icon = config.icon;

        return (
          <div
            key={item.id}
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl backdrop-blur-xl transition-all duration-200 ${config.border} ${config.bg}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${config.iconColor}`} />
            <div className="min-w-0 flex-1">
              {item.title && (
                <p className="text-sm font-semibold text-[#F8FAFC]">{item.title}</p>
              )}
              {item.message && (
                <p className="mt-0.5 break-words text-xs leading-relaxed text-[#CBD5E1]">
                  {item.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissNotification(item.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-[#94A3B8] transition-colors hover:bg-white/10 hover:text-[#F8FAFC]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
