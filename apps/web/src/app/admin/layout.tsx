"use client";

import { useState } from 'react';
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
  Search,
  Sparkles
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { RoleGuard } from '@/components/RoleGuard';
import { AiAssistantWidget } from '@/components/AiAssistantWidget';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const { theme } = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const isDark = theme === 'dark';

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  const mainNavItems = [
    { name: t.adminNav.dashboard, href: '/admin', icon: LayoutDashboard },
    { name: t.adminNav.users, href: '/admin/users', icon: Users },
    { name: t.adminNav.operators, href: '/admin/operators', icon: Briefcase },
    { name: t.adminNav.facilities, href: '/admin/facilities', icon: MapPin },
    { name: t.adminNav.bookings, href: '/admin/bookings', icon: CalendarCheck },
    { name: t.adminNav.financials, href: '/admin/finance', icon: DollarSign },
  ];

  const moreNavItems = [
    { name: t.adminNav.pricing, href: '/admin/pricing', icon: Tags },
    { name: t.adminNav.disputes, href: '/admin/disputes', icon: AlertOctagon },
    { name: t.adminNav.notifications, href: '/admin/notifications', icon: Bell },
    { name: t.adminNav.analytics, href: '/admin/analytics', icon: PieChart },
    ...(user?.role === 'SUPER_ADMIN' ? [{ name: t.adminNav.roles, href: '/admin/roles', icon: Shield }] : []),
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
            <Link
              href="/admin/notifications"
              className="p-2 text-slate-400 hover:text-emerald-500 rounded-xl transition-colors relative"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full"></span>
            </Link>
            <div className={`h-6 w-px ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}></div>
            <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {user?.role ?? 'SUPER_ADMIN'}
            </div>
          </div>
        </header>

        {/* Page Content Viewport */}
        <main className={`flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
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
