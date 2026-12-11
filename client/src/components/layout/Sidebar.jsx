import { NavLink } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  Bell,
  ChevronLeft,
  ChevronRight,
  FolderGit2,
  History,
  LayoutDashboard,
  PlayCircle,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Release Readiness',
    items: [
      { to: '/projects', label: 'Projects', icon: FolderGit2 },
      { to: '/configurations', label: 'Configurations', icon: Sliders },
      { to: '/risk-analyzer', label: 'Risk Analyzer', icon: ShieldAlert },
    ],
  },
  {
    label: 'Pipeline & Releases',
    items: [
      { to: '/simulator', label: 'Deployment Simulator', icon: PlayCircle },
      { to: '/deployments', label: 'Deployment History', icon: History },
      { to: '/rollbacks', label: 'Rollback Manager', icon: RotateCcw },
    ],
  },
  {
    label: 'Observability & Ops',
    items: [
      { to: '/health', label: 'System Health', icon: Activity },
      { to: '/incidents', label: 'Incidents', icon: AlertOctagon },
      { to: '/notifications', label: 'Notifications', icon: Bell },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/profile', label: 'Profile', icon: User },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { user } = useAuth();

  const navGroups =
    user?.role === 'Admin'
      ? [
          ...NAV_GROUPS,
          {
            label: 'Administration',
            items: [{ to: '/admin', label: 'Admin Management', icon: Users }],
          },
        ]
      : NAV_GROUPS;

  const renderNav = (isMobile = false) => (
    <div className="flex h-full flex-col bg-navy-900">
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
        <NavLink
          to="/dashboard"
          onClick={isMobile ? onCloseMobile : undefined}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 shadow-lg shadow-blue-950/60">
            <ShieldCheck className="h-5 w-5 text-white" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="truncate">
              <span className="text-base font-bold tracking-tight text-white">DeployGuard</span>
              <span className="block text-[10px] font-medium uppercase tracking-widest text-blue-400">
                Simulation Lab
              </span>
            </div>
          )}
        </NavLink>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Primary Navigation">
        {navGroups.map((group) => (
          <div key={group.label}>
            {(!collapsed || isMobile) && (
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={isMobile ? onCloseMobile : undefined}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-gradient-to-r from-blue-600/20 to-violet-600/15 text-blue-300 ring-1 ring-blue-500/30'
                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                        } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {(!collapsed || isMobile) && (
        <div className="border-t border-slate-800/80 p-3">
          <div className="rounded-lg border border-violet-500/25 bg-violet-500/10 px-3 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">
              Simulated Environment
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Pipelines, metrics & rollbacks run deterministically in simulation mode.
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-800/80 transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderNav(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 border-r border-slate-800 bg-navy-900">
            {renderNav(true)}
          </aside>
        </div>
      )}
    </>
  );
}
