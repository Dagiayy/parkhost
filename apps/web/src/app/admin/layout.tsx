"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  MapPin,
  AlertOctagon,
  DollarSign,
  PieChart,
  Settings,
  Bell,
  Menu,
  X,
  Tags,
  LogOut,
  UserCircle,
  Briefcase,
  CalendarCheck,
  Shield,
  CheckCheck
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { RoleGuard } from '@/components/RoleGuard';
import { listNotifications, markAllNotificationsRead, AppNotification } from '@/lib/notifications';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Administrator',
  OPS_ADMIN: 'Operations Administrator',
  FINANCE_ADMIN: 'Finance Administrator',
  SUPPORT_AGENT: 'Customer Support Agent',
  ONBOARDING_OFFICER: 'Parking Onboarding Officer',
  REPORTING_ONLY: 'Reporting-only User',
};

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  async function refreshNotifications() {
    try {
      const res = await listNotifications();
      setNotifications(res.notifications.slice(0, 6));
      setUnreadCount(res.unreadCount);
    } catch {
      // Header widget - a failed fetch here shouldn't be a page-level error banner.
    }
  }

  useEffect(() => {
    refreshNotifications();
    const interval = setInterval(refreshNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setIsProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setIsNotifOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead();
      await refreshNotifications();
    } catch {
      // Best-effort from the header widget - the Notifications page surfaces real errors.
    }
  }

  const mainNavItems = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { name: 'Users', href: '/admin/users', icon: Users },
    { name: 'Operators', href: '/admin/operators', icon: Briefcase },
    { name: 'Facilities', href: '/admin/facilities', icon: MapPin },
    { name: 'Bookings', href: '/admin/bookings', icon: CalendarCheck },
    { name: 'Financials', href: '/admin/finance', icon: DollarSign },
  ];

  const moreNavItems = [
    { name: 'Pricing', href: '/admin/pricing', icon: Tags },
    { name: 'Support', href: '/admin/disputes', icon: AlertOctagon },
    { name: 'Notifications', href: '/admin/notifications', icon: Bell },
    { name: 'Analytics', href: '/admin/analytics', icon: PieChart },
    // Role/permission granting stays SUPER_ADMIN-only (matches the backend - see
    // users.routes.ts, never widened for Ops/Finance/Support/Onboarding/Reporting for
    // exactly the privilege-escalation reason admin/roles/page.tsx's own RoleGuard
    // enforces) - hide the nav item for everyone else rather than showing a link that
    // immediately guard-redirects them back out.
    ...(user?.role === 'SUPER_ADMIN' ? [{ name: 'Roles', href: '/admin/roles', icon: Shield }] : []),
    { name: 'Settings', href: '/admin/settings', icon: Settings },
  ];

  const closeSidebar = () => setIsSidebarOpen(false);

  const sidebarContent = (
    <>
      <div className="h-16 flex items-center px-6 justify-between">
        <div className="flex items-center">
          <h2 className="text-2xl font-extrabold text-emerald-600 tracking-tight">ParkHost</h2>
        </div>
        <button className="md:hidden text-slate-400 hover:text-emerald-600 transition-colors" onClick={closeSidebar}>
          <X className="w-6 h-6" />
        </button>
      </div>
      
      <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-6">
        <div>
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-3">MAIN</div>
          <div className="space-y-1">
            {mainNavItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
              const Icon = item.icon;
              
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={closeSidebar}
                  className={`flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-emerald-600'
                  }`}
                >
                  <Icon className={`w-5 h-5 mr-3 ${isActive ? 'text-emerald-600' : 'text-slate-400 group-hover:text-emerald-500'}`} />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-3">MORE</div>
          <div className="space-y-1">
            {moreNavItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
              const Icon = item.icon;
              
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={closeSidebar}
                  className={`flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-emerald-600'
                  }`}
                >
                  <Icon className={`w-5 h-5 mr-3 ${isActive ? 'text-emerald-600' : 'text-slate-400 group-hover:text-emerald-500'}`} />
                  {item.name}
                </Link>
              );
            })}
            <button
              onClick={handleLogout}
              className="w-full flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group text-slate-600 hover:bg-slate-50 hover:text-red-600"
            >
              <LogOut className="w-5 h-5 mr-3 text-slate-400 group-hover:text-red-500" />
              Logout
            </button>
          </div>
        </div>
      </nav>
      
      <div className="p-4 mt-auto">
        <div className="text-xs text-center text-slate-400">
          v1.1.5 | ParkHost Admin
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex font-sans">
      {/* Desktop Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex-col hidden lg:flex fixed h-full z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden animate-in fade-in"
          onClick={closeSidebar}
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col lg:hidden transform transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 z-10 sticky top-0 shadow-sm">
          <div className="flex items-center gap-4 flex-1">
            <button
              className="lg:hidden p-2 -ml-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4">
            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setIsNotifOpen((v) => !v)}
                className="relative p-2 text-slate-400 hover:text-emerald-600 hover:bg-slate-50 rounded-lg transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden animate-in fade-in z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                    <span className="font-bold text-slate-800 text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <button onClick={handleMarkAllRead} className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline">
                        <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-50">
                    {notifications.length === 0 ? (
                      <div className="text-center py-8 text-slate-400 text-xs">No notifications yet.</div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`px-4 py-3 ${n.readAt ? '' : 'bg-emerald-50/40'}`}>
                          <div className="flex items-center gap-2">
                            <span className={`w-1.5 h-1.5 rounded-full ${n.readAt ? 'bg-slate-300' : 'bg-emerald-500'}`} />
                            <p className="text-xs font-bold text-slate-800 truncate">{n.title}</p>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 pl-3.5 line-clamp-2">{n.body}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5 pl-3.5">{new Date(n.createdAt).toLocaleString()}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <Link
                    href="/admin/notifications"
                    onClick={() => setIsNotifOpen(false)}
                    className="block text-center py-2.5 text-xs font-bold text-emerald-700 hover:bg-slate-50 border-t border-slate-100"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setIsProfileOpen((v) => !v)}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold shadow-sm border border-emerald-700">
                  {user ? initialsOf(user.name) : '?'}
                </div>
                <span className="hidden md:block text-sm font-semibold text-slate-700 max-w-[140px] truncate">
                  {user?.name ?? 'Loading…'}
                </span>
              </button>
              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden animate-in fade-in z-50">
                  <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                    <p className="font-bold text-slate-900 text-sm truncate">{user?.name}</p>
                    <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                    <span className="inline-block mt-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                      {user ? (ROLE_LABELS[user.role] ?? user.role) : ''}
                    </span>
                  </div>
                  <div className="py-1">
                    <Link
                      href="/admin/settings?tab=profile"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <UserCircle className="w-4 h-4 text-slate-400" /> My Profile
                    </Link>
                    <Link
                      href="/admin/settings"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Settings className="w-4 h-4 text-slate-400" /> Settings
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 border-t border-slate-100"
                    >
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allow={['SUPER_ADMIN', 'OPS_ADMIN', 'FINANCE_ADMIN', 'SUPPORT_AGENT', 'ONBOARDING_OFFICER', 'REPORTING_ONLY']}>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </RoleGuard>
  );
}

