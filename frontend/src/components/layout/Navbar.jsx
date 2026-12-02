import { Bell, LogOut, Menu, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import StatusBadge from '../common/StatusBadge';

export default function Navbar({ title, onOpenSidebar, onLogout }) {
  const { user, isAdmin } = useAuth();
  const { notifications } = useNotification();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#0B1220]/75 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="rounded-xl border border-white/15 bg-white/[0.06] p-2 text-[#F8FAFC] hover:bg-white/10 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <h1 className="text-base font-semibold text-[#F8FAFC] sm:text-lg">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div
          title={`${notifications.length} active notification(s)`}
          className="relative hidden h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[#94A3B8] sm:flex"
        >
          <Bell className="h-4 w-4" />
          {notifications.length > 0 && (
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#22D3EE]" />
          )}
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3B82F6]/20 text-[#22D3EE]">
            <User className="h-4 w-4" />
          </div>
          <div className="hidden text-left sm:block">
            <p className="max-w-[160px] truncate text-xs font-medium text-[#F8FAFC]">
              {user?.fullName || user?.email || `Customer #${user?.customerId}`}
            </p>
            <p className="text-[10px] text-[#94A3B8]">
              ID: {user?.customerId ?? '—'}
            </p>
          </div>
          <StatusBadge
            status={isAdmin ? 'ADMIN' : 'CUSTOMER'}
            showDot={false}
            className="hidden md:inline-flex"
          />
        </div>

        <button
          type="button"
          onClick={onLogout}
          title="Logout"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-rose-400/35 hover:bg-rose-500/15 hover:text-rose-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
