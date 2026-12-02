import { NavLink } from 'react-router-dom';
import {
  Activity,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Gauge,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  UserCircle,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const CUSTOMER_NAV = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'My Accounts', to: '/accounts', icon: Wallet },
  { label: 'Deposit', to: '/deposit', icon: ArrowDownLeft },
  { label: 'Withdraw', to: '/withdraw', icon: ArrowUpRight },
  { label: 'Transfer', to: '/transfer', icon: ArrowLeftRight },
  { label: 'Transactions', to: '/transactions', icon: History },
  { label: 'Profile', to: '/profile', icon: UserCircle },
];

const ADMIN_NAV = [
  { label: 'Admin Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Account Management', to: '/admin/accounts', icon: ShieldAlert },
  { label: 'Transaction Monitoring', to: '/admin/transactions', icon: History },
  { label: 'Performance Monitoring', to: '/admin/performance', icon: Activity },
  { label: 'Performance Testing', to: '/admin/performance-testing', icon: Gauge },
];

export default function Sidebar({ isOpen, onClose, onLogout }) {
  const { isAdmin, user } = useAuth();
  const navItems = isAdmin ? ADMIN_NAV : CUSTOMER_NAV;

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/65 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col border-r border-white/15 bg-[#0B1220]/90 backdrop-blur-xl transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#3B82F6] via-[#22D3EE] to-[#8B5CF6] shadow-lg shadow-blue-500/25">
              <Landmark className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-[#F8FAFC]">
                AetherBank
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-widest text-[#22D3EE]">
                {isAdmin ? 'Admin Console' : 'Digital Banking'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-white/10 hover:text-[#F8FAFC] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'border border-[#3B82F6]/35 bg-gradient-to-r from-[#3B82F6]/20 to-[#22D3EE]/10 text-[#F8FAFC] shadow-[0_4px_20px_rgba(59,130,246,0.18)]'
                      : 'border border-transparent text-[#94A3B8] hover:bg-white/[0.06] hover:text-[#F8FAFC]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="mb-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#22D3EE]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{user?.role || 'USER'}</span>
            </div>
            <p className="mt-0.5 truncate text-xs text-[#94A3B8]">
              {user?.email || `ID #${user?.customerId ?? '—'}`}
            </p>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3.5 py-2.5 text-sm font-medium text-rose-300 transition-colors hover:border-rose-400/25 hover:bg-rose-500/10 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
