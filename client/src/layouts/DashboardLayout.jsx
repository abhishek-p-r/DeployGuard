import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';
import { notificationService } from '../services/notificationService';
import AssistantWidget from '../components/assistant/AssistantWidget';

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();

  useEffect(() => {
    let active = true;
    async function fetchUnread() {
      try {
        const res = await notificationService.list({ limit: 1 });
        if (active) {
          setUnreadCount(res.data?.unreadCount || 0);
        }
      } catch {
        // Non-blocking header badge poll
      }
    }
    fetchUnread();
    return () => {
      active = false;
    };
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-navy-950 text-slate-100">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenMobileSidebar={() => setMobileOpen(true)}
          unreadCount={unreadCount}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
      <AssistantWidget />
    </div>
  );
}
