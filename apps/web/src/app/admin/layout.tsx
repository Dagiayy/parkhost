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
  Briefcase,
  CalendarCheck,
  Shield,
  ShieldCheck,
  Search,
  Sparkles,
  UserCircle,
  CheckCheck,
  Car
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { RoleGuard } from '@/components/RoleGuard';
import { AiAssistantWidget } from '@/components/AiAssistantWidget';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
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
  const { t } = useLanguage();
  const { theme } = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const isDark = theme === 'dark';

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
      // Header widget error suppressor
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
      // Best-effort
    }
  }

  const mainNavItems = [
    { name: t.adminNav.dashboard, href: '/admin', icon: LayoutDashboard },
    { name: t.adminNav.users, href: '/admin/users', icon: Users },
    { name: t.adminNav.operators, href: '/admin/operators', icon: Briefcase },
    { name: t.adminNav.facilities, href: '/admin/facilities', icon: MapPin },
    { name: t.adminNav.bookings, href: '/admin/bookings', icon: CalendarCheck },
    { name: t.adminNav.financials, href: '/admin/revenue', icon: DollarSign },
  ];

  const moreNavItems = [
    { name: t.adminNav.pricing, href: '/admin/pricing', icon: Tags },
    { name: t.adminNav.disputes, href: '/admin/disputes', icon: AlertOctagon },
    ...(user && ['SUPER_ADMIN', 'OPS_ADMIN', 'SUPPORT_AGENT'].includes(user.role)
      ? [{ name: t.adminNav.vehicles, href: '/admin/vehicles', icon: Car }]
      : []),
    { name: t.adminNav.notifications, href: '/admin/notifications', icon: Bell },
    { name: t.adminNav.analytics, href: '/admin/analytics', icon: PieChart },
    ...(user?.role === 'SUPER_ADMIN' ? [{ name: t.adminNav.roles, href: '/admin/roles', icon: Shield }] : []),
    ...(user?.role === 'SUPER_ADMIN' ? [{ name: t.adminNav.operatorPermissions, href: '/admin/operators/permissions', icon: ShieldCheck }] : []),
    { name: t.adminNav.settings, href: '/admin/settings', icon: Settings },
  ];

  const closeSidebar = () => setIsSidebarOpen(false);

  const sidebarContent = (
    <>
      <div className={`h-20 flex items-center px-6 justify-between border-b ${
        isDark ? 'border-slate-800/80 bg-slate-900/50' : 'border-slate-200 bg-white/50'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <span className="font-extrabold text-white text-lg">P</span>
          </div>
          <div>
            <h2 className={`text-lg font-black tracking-tight leading-none ${isDark ? 'text-white' : 'text-slate-900'}`}>{t.nav.brand}</h2>
            <span className="text-[10px] font-bold text-emerald-500 tracking-widest uppercase">{t.nav.adminConsole}</span>
          </div>
        </div>
        <button className="lg:hidden text-slate-400 hover:text-white transition-colors" onClick={closeSidebar}>
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-6">
        <div>
          <div className={`text-[10px] font-extrabold uppercase tracking-widest mb-3 px-3 ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}>
            Core Modules
          </div>
          <div className="space-y-1">
            {mainNavItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={closeSidebar}
                  className={`flex items-center px-3.5 py-2.5 rounded-xl transition-all duration-200 text-sm font-semibold group ${
                    isActive
                      ? isDark
                        ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-emerald-400 border border-emerald-500/30 shadow-sm'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm'
                      : isDark
                      ? 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 mr-3 transition-colors ${
                    isActive ? 'text-emerald-500' : isDark ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-400 group-hover:text-slate-700'
                  }`} />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <div className={`text-[10px] font-extrabold uppercase tracking-widest mb-3 px-3 ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}>
            Governance & Ops
          </div>
          <div className="space-y-1">
            {moreNavItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={closeSidebar}
                  className={`flex items-center px-3.5 py-2.5 rounded-xl transition-all duration-200 text-sm font-semibold group ${
                    isActive
                      ? isDark
                        ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-emerald-400 border border-emerald-500/30 shadow-sm'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm'
                      : isDark
                      ? 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 mr-3 transition-colors ${
                    isActive ? 'text-emerald-500' : isDark ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-400 group-hover:text-slate-700'
                  }`} />
                  {item.name}
                </Link>
              );
            })}
            <button
              onClick={handleLogout}
              className="w-full flex items-center px-3.5 py-2.5 rounded-xl transition-all duration-200 text-sm font-semibold text-rose-500 hover:bg-rose-500/10"
            >
              <LogOut className="w-4 h-4 mr-3 text-rose-500" />
              {t.nav.signOut}
            </button>
          </div>
        </div>
      </nav>

      {/* User Info Footprint */}
      <div className={`p-4 border-t ${isDark ? 'border-slate-800/80 bg-slate-900/40' : 'border-slate-200 bg-slate-50'}`}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-600 dark:text-emerald-300 flex items-center justify-center font-bold text-xs">
            {user?.name ? user.name[0].toUpperCase() : 'A'}
          </div>
          <div className="overflow-hidden text-xs">
            <p className={`font-bold truncate ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{user?.name ?? 'Super Admin'}</p>
            <p className="text-slate-500 truncate">{user?.email ?? 'admin@parkhost.com'}</p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className={`min-h-screen flex font-sans transition-colors duration-300 ${
      isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Desktop Sidebar */}
      <aside className={`w-64 border-r flex-col hidden lg:flex fixed h-full z-20 shadow-2xl transition-colors ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-40 lg:hidden animate-in fade-in"
          onClick={closeSidebar}
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r flex flex-col lg:hidden transform transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}
      >
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        {/* Top Header */}
        <header className={`h-16 backdrop-blur-xl border-b flex items-center justify-between px-4 sm:px-6 z-10 sticky top-0 shadow-lg transition-colors ${
          isDark ? 'bg-slate-900/80 border-slate-800/80' : 'bg-white/80 border-slate-200'
        }`}>
          <div className="flex items-center gap-4 flex-1">
            <button
              className="lg:hidden p-2 -ml-2 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg transition-colors"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className={`hidden sm:flex items-center gap-2 border rounded-xl px-3 py-1.5 w-64 text-xs ${
              isDark ? 'bg-slate-800/60 border-slate-700/50 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}>
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder={t.nav.searchPlaceholder}
                className="bg-transparent outline-none w-full text-xs placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <ThemeToggle />
            <LanguageToggle />

            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setIsNotifOpen((v) => !v)}
                className="relative p-2 text-slate-400 hover:text-emerald-500 rounded-xl transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {isNotifOpen && (
                <div className={`absolute right-0 mt-2 w-80 rounded-xl shadow-xl border overflow-hidden animate-in fade-in z-50 ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}>
                  <div className={`px-4 py-3 border-b flex items-center justify-between ${
                    isDark ? 'border-slate-800 bg-slate-900/90' : 'border-slate-100 bg-slate-50'
                  }`}>
                    <span className="font-bold text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <button onClick={handleMarkAllRead} className="flex items-center gap-1 text-[11px] font-bold text-emerald-500 hover:underline">
                        <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/40">
                    {notifications.length === 0 ? (
                      <div className="text-center py-8 text-slate-400 text-xs">No notifications yet.</div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`px-4 py-3 ${n.readAt ? '' : 'bg-emerald-500/10'}`}>
                          <div className="flex items-center gap-2">
                            <span className={`w-1.5 h-1.5 rounded-full ${n.readAt ? 'bg-slate-500' : 'bg-emerald-500'}`} />
                            <p className="text-xs font-bold truncate">{n.title}</p>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 pl-3.5 line-clamp-2">{n.body}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5 pl-3.5">{new Date(n.createdAt).toLocaleString()}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <Link
                    href="/admin/notifications"
                    onClick={() => setIsNotifOpen(false)}
                    className="block text-center py-2.5 text-xs font-bold text-emerald-500 hover:bg-slate-800/50 border-t border-slate-800/50"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            {/* User Profile Pill */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setIsProfileOpen((v) => !v)}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-slate-800/40 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold shadow-sm border border-emerald-700">
                  {user ? initialsOf(user.name) : 'A'}
                </div>
                <span className="hidden md:block text-sm font-semibold max-w-[140px] truncate">
                  {user?.name ?? 'Super Admin'}
                </span>
              </button>
              {isProfileOpen && (
                <div className={`absolute right-0 mt-2 w-64 rounded-xl shadow-xl border overflow-hidden animate-in fade-in z-50 ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}>
                  <div className={`px-4 py-3 border-b ${isDark ? 'border-slate-800 bg-slate-900/90' : 'border-slate-100 bg-slate-50'}`}>
                    <p className="font-bold text-sm truncate">{user?.name}</p>
                    <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                    <span className="inline-block mt-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                      {user ? (ROLE_LABELS[user.role] ?? user.role) : ''}
                    </span>
                  </div>
                  <div className="py-1">
                    <Link
                      href="/admin/settings?tab=profile"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-slate-800/50"
                    >
                      <UserCircle className="w-4 h-4 text-slate-400" /> My Profile
                    </Link>
                    <Link
                      href="/admin/settings"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-slate-800/50"
                    >
                      <Settings className="w-4 h-4 text-slate-400" /> Settings
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-500 hover:bg-rose-500/10 border-t border-slate-800/50"
                    >
                      <LogOut className="w-4 h-4" /> Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content Viewport. overflow-x-clip (not overflow-x-hidden) deliberately - per the
            CSS spec, any overflow-x value other than visible/clip forces overflow-y to
            compute to auto, silently turning this into a scroll container even though it
            never actually scrolls (the window does) - that breaks position:sticky for every
            descendant, since sticky resolves against the nearest such container, not the
            real scrolling one. clip suppresses the same horizontal overflow without that
            side effect. */}
        <main className={`flex-1 p-4 sm:p-6 lg:p-8 overflow-x-clip ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
          {children}
        </main>
      </div>

      {/* AI Assistant Floating Widget */}
      <AiAssistantWidget role="admin" />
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
