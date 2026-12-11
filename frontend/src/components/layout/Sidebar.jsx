import { NavLink } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Gauge,
  History,
  LayoutDashboard,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserCircle,
  Users,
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
  { label: 'Beneficiaries', to: '/beneficiaries', icon: Users },
  { label: 'Transactions', to: '/transactions', icon: History },
  { label: 'Profile', to: '/profile', icon: UserCircle },
];

const ADMIN_NAV = [
  { label: 'Admin Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Registration Approvals', to: '/admin/registrations', icon: UserCheck },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Account Management', to: '/admin/accounts', icon: ShieldAlert },
  { label: 'Transaction Monitoring', to: '/admin/transactions', icon: History },
  { label: 'Performance Testing', to: '/admin/performance-testing', icon: Gauge },
  { label: 'Reports', to: '/admin/reports', icon: FileText },
];

// Renders the AetherBank SVG emblem in medium or large sizing.
export function BrandLogo({ size = 'md' }) {
  const boxSize = size === 'lg' ? 'h-12 w-12 rounded-xl' : 'h-9 w-9 rounded-lg';
  const svgSize = size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';

  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-[#F26522] shadow-xs ${boxSize}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`${svgSize} text-white`}
        aria-hidden="true"
      >
        <path
          d="M4 17.5L12 4.5L20 17.5H15.8L12 11.2L8.2 17.5H4Z"
          fill="currentColor"
        />
        <rect x="9.5" y="16" width="5" height="3.5" rx="0.75" fill="currentColor" />
      </svg>
    </div>
  );
}

// Responsive collapsible navigation sidebar switching between CUSTOMER_NAV and ADMIN_NAV by role.
export default function Sidebar({
  isOpen,
  onClose,
  collapsed = false,
  onToggleCollapse,
  onLogout,
}) {
  const { isAdmin, user } = useAuth();
  const navItems = isAdmin ? ADMIN_NAV : CUSTOMER_NAV;

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#090909]/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#1E1E1E] bg-[#090909] text-white transition-all duration-200 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        } w-64 ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div
          className={`flex h-16 items-center border-b border-[#1E1E1E] ${
            collapsed ? 'justify-center px-3' : 'justify-between px-4'
          }`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <BrandLogo />
            {!collapsed && (
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold tracking-tight text-white">
                  AetherBank
                </span>
                <span className="block truncate text-[10px] font-medium uppercase tracking-widest text-[#F26522]">
                  {isAdmin ? 'Admin Console' : 'Digital Banking'}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-[#1E1E1E] hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>

          {onToggleCollapse && !collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-[#1E1E1E] hover:text-white lg:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {onToggleCollapse && collapsed && (
          <div className="hidden justify-center border-b border-[#1E1E1E] py-2 lg:flex">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-[#1E1E1E] hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group relative flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors duration-150 ${
                    collapsed ? 'justify-center px-2.5' : 'gap-3 px-3.5'
                  } ${
                    isActive
                      ? 'bg-[#1E1E1E] text-white'
                      : 'text-neutral-400 hover:bg-[#1E1E1E] hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#F26522]"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-[#F26522]' : 'text-neutral-400 group-hover:text-white'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#1E1E1E] p-3">
          {!collapsed && (
            <div className="mb-3 rounded-xl border border-[#1E1E1E] bg-[#1E1E1E]/80 px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#F26522]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{user?.role || 'USER'}</span>
              </div>
              <p className="mt-0.5 truncate text-xs text-neutral-300">
                {user?.email || `ID #${user?.customerId ?? '—'}`}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`flex w-full items-center rounded-xl py-2.5 text-sm font-medium text-neutral-300 transition-colors hover:bg-[#1E1E1E] hover:text-red-400 ${
              collapsed ? 'justify-center px-2.5' : 'gap-3 px-3.5'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
