import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useNotification } from '../../hooks/useNotification';

const TYPE_CONFIG = {
  success: {
    icon: CheckCircle2,
    border: 'border-emerald-200',
    bg: 'bg-white',
    iconBg: 'bg-emerald-50 text-emerald-600',
  },
  error: {
    icon: AlertCircle,
    border: 'border-red-200',
    bg: 'bg-white',
    iconBg: 'bg-red-50 text-red-600',
  },
  warning: {
    icon: AlertTriangle,
    border: 'border-amber-200',
    bg: 'bg-white',
    iconBg: 'bg-amber-50 text-amber-600',
  },
  info: {
    icon: Info,
    border: 'border-[#E5E7EB]',
    bg: 'bg-white',
    iconBg: 'bg-[#FFF3EB] text-[#F26522]',
  },
};

// Renders the floating stack of global toast notifications from NotificationContext.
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
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all duration-150 ${config.border} ${config.bg}`}
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${config.iconBg}`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              {item.title && (
                <p className="text-sm font-semibold text-[#090909]">{item.title}</p>
              )}
              {item.message && (
                <p className="mt-0.5 break-words text-xs leading-relaxed text-[#6B7280]">
                  {item.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissNotification(item.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-[#6B7280] transition-colors hover:bg-[#F8F9FA] hover:text-[#090909]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
