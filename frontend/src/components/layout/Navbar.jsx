import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Search, User, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import StatusBadge from '../common/StatusBadge';

// Sticky top navigation bar with transaction ID quick-search, alert popover, and profile menu.
export default function Navbar({ title, onOpenSidebar, onLogout }) {
  const { user, isAdmin } = useAuth();
  const { notifications, dismissNotification } = useNotification();
  const navigate = useNavigate();

  const [searchValue, setSearchValue] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Close notification and profile popovers when clicking outside their DOM containers.
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    const targetBase = isAdmin ? '/admin/transactions' : '/transactions';
    navigate(trimmed ? `${targetBase}?q=${encodeURIComponent(trimmed)}` : targetBase);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="rounded-xl border border-[#E5E7EB] bg-white p-2 text-[#090909] hover:bg-[#F8F9FA] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <h1 className="truncate text-base font-semibold text-[#090909] sm:text-lg">{title}</h1>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search transaction ID..."
            aria-label="Search transaction ID"
            className="w-56 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] py-2 pl-9 pr-3 text-xs text-[#090909] placeholder-[#9CA3AF] transition-colors focus:border-[#F26522] focus:bg-white focus:outline-none lg:w-64"
          />
        </form>

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#4B5563] transition-colors hover:bg-[#F8F9FA] hover:text-[#090909]"
          >
            <Bell className="h-4 w-4" />
            {notifications.length > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#F26522]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-lg">
              <div className="mb-2 flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#090909]">
                  Notifications
                </span>
                <span className="rounded-full bg-[#FFF3EB] px-2 py-0.5 text-[11px] font-medium text-[#F26522]">
                  {notifications.length}
                </span>
              </div>
              {notifications.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#6B7280]">
                  No active alerts right now.
                </p>
              ) : (
                <ul className="max-h-60 space-y-2 overflow-y-auto">
                  {notifications.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] p-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        {item.title && (
                          <p className="font-semibold text-[#090909]">{item.title}</p>
                        )}
                        {item.message && (
                          <p className="mt-0.5 break-words text-[#6B7280]">{item.message}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => dismissNotification(item.id)}
                        aria-label="Dismiss"
                        className="rounded p-0.5 text-[#6B7280] hover:text-[#090909]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-left transition-colors hover:bg-[#F8F9FA]"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFF3EB] text-[#F26522]">
              <User className="h-4 w-4" />
            </div>
            <div className="hidden sm:block">
              <p className="max-w-[150px] truncate text-xs font-semibold text-[#090909]">
                {user?.fullName || user?.email || `Customer #${user?.customerId}`}
              </p>
              <p className="text-[10px] tabular-nums text-[#6B7280]">
                ID: {user?.customerId ?? '—'}
              </p>
            </div>
            <StatusBadge
              status={isAdmin ? 'ADMIN' : 'CUSTOMER'}
              showDot={false}
              className="hidden md:inline-flex"
            />
            <ChevronDown className="hidden h-3.5 w-3.5 text-[#6B7280] sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[#E5E7EB] bg-white p-2 shadow-lg">
              <div className="border-b border-[#E5E7EB] px-3 py-2">
                <p className="truncate text-xs font-semibold text-[#090909]">
                  {user?.fullName || user?.email}
                </p>
                <p className="truncate text-[11px] text-[#6B7280]">{user?.email}</p>
              </div>
              <div className="py-1">
                <Link
                  to={isAdmin ? '/admin/dashboard' : '/profile'}
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#090909] transition-colors hover:bg-[#F8F9FA]"
                >
                  <User className="h-3.5 w-3.5 text-[#6B7280]" />
                  <span>{isAdmin ? 'Admin Dashboard' : 'My Profile'}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
