import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Shield, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../ui/StatusBadge';

export default function Header({ onOpenMobileSidebar, unreadCount = 0 }) {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out of DeployGuard.');
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800/80 bg-navy-900/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden items-center gap-2 sm:flex">
          <StatusBadge label="Simulated" />
          <span className="text-xs text-slate-400">
            Educational Risk & Release Simulation Platform
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          to="/notifications"
          className="relative rounded-lg border border-slate-800 bg-navy-850 p-2 text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
          aria-label="View notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>

        <Link
          to="/profile"
          className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-navy-850 px-3 py-1.5 transition-colors hover:border-slate-700"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-xs font-bold text-white">
            {user?.name?.[0]?.toUpperCase() || <User className="h-3.5 w-3.5" />}
          </div>
          <div className="hidden text-left md:block">
            <p className="max-w-[140px] truncate text-xs font-semibold text-slate-100">
              {user?.name}
            </p>
            <p className="flex items-center gap-1 text-[11px] text-slate-400">
              <Shield className="h-3 w-3 text-blue-400" />
              {user?.role}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-navy-850 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
