"use client";

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  MapPin,
  CalendarDays,
  ListOrdered,
  ReceiptText,
  Star,
  LifeBuoy,
  Settings,
  ShieldCheck,
  Bell,
  Search,
  Menu,
  X,
  LogOut,
  ScanLine,
  Tag,
  Users,
  WalletCards,
  BarChart3,
  ShieldAlert,
  CloudOff,
  Building2,
  Sparkles
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { RoleGuard } from '@/components/RoleGuard';
import { AiAssistantWidget } from '@/components/AiAssistantWidget';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLanguage } from '@/context/LanguageContext';

function ProviderLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  const mainNavItems = [
    { name: t.providerNav.dashboard, href: '/provider', icon: LayoutDashboard },
    { name: t.providerNav.spots, href: '/provider/spots', icon: MapPin },
    { name: t.providerNav.calendar, href: '/provider/calendar', icon: CalendarDays },
    { name: t.providerNav.bookings, href: '/provider/bookings', icon: ListOrdered },
  ];

  const operationsNavItems = [
    { name: t.providerNav.entryGate, href: '/provider/entry', icon: ScanLine },
    { name: t.providerNav.exitGate, href: '/provider/exit', icon: LogOut },
    { name: t.providerNav.shiftCash, href: '/provider/shift', icon: WalletCards },
    { name: t.providerNav.staff, href: '/provider/staff', icon: Users },
  ];

  const moreNavItems = [
    { name: t.providerNav.pricing, href: '/provider/pricing', icon: Tag },
    { name: t.providerNav.reports, href: '/provider/reports', icon: BarChart3 },
    { name: t.providerNav.transactions, href: '/provider/transactions', icon: ReceiptText },
    { name: t.providerNav.incidents, href: '/provider/incidents', icon: ShieldAlert },
    { name: t.providerNav.syncQueue, href: '/provider/sync', icon: CloudOff },
    { name: t.providerNav.notifications, href: '/provider/notifications', icon: Bell },
    { name: t.providerNav.reviews, href: '/provider/reviews', icon: Star },
    { name: t.providerNav.support, href: '/provider/support', icon: LifeBuoy },
    { name: t.providerNav.settings, href: '/provider/settings', icon: Settings },
    { name: t.providerNav.commercialSla, href: '/provider/commercial', icon: ShieldCheck },
  ];

  const closeSidebar = () => setIsSidebarOpen(false);

  const sidebarContent = (
    <>
      <div className="h-20 flex items-center px-6 justify-between border-b border-slate-800/80 bg-slate-900/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <span className="font-extrabold text-white text-lg">P</span>
          </div>
          <div>
            <h2 className="text-lg font-black text-white tracking-tight leading-none">{t.nav.brand}</h2>
            <span className="text-[10px] font-bold text-emerald-400 tracking-widest uppercase">{t.nav.providerConsole}</span>
          </div>
        </div>
        <button className="md:hidden text-slate-400 hover:text-white transition-colors" onClick={closeSidebar}>
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-6">
        <div>
          <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-3 px-3">
            Main Management
          </div>
          <div className="space-y-1">
            {mainNavItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/provider' && pathname.startsWith(item.href));
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={closeSidebar}
                  className={`flex items-center px-3.5 py-2.5 rounded-xl transition-all duration-200 text-sm font-semibold group ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-emerald-400 border border-emerald-500/30 shadow-sm'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 mr-3 transition-colors ${isActive ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-3 px-3">
            Gate Operations
          </div>
          <div className="space-y-1">
            {operationsNavItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/provider' && pathname.startsWith(item.href));
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={closeSidebar}
                  className={`flex items-center px-3.5 py-2.5 rounded-xl transition-all duration-200 text-sm font-semibold group ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-emerald-400 border border-emerald-500/30 shadow-sm'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 mr-3 transition-colors ${isActive ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-3 px-3">
            Analytics & Setup
          </div>
          <div className="space-y-1">
            {moreNavItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/provider' && pathname.startsWith(item.href));
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={closeSidebar}
                  className={`flex items-center px-3.5 py-2.5 rounded-xl transition-all duration-200 text-sm font-semibold group ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-emerald-400 border border-emerald-500/30 shadow-sm'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 mr-3 transition-colors ${isActive ? 'text-emerald-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                  {item.name}
                </Link>
              );
            })}
            <button
              onClick={handleLogout}
              className="w-full flex items-center px-3.5 py-2.5 rounded-xl transition-all duration-200 text-sm font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
            >
              <LogOut className="w-4 h-4 mr-3 text-rose-400" />
              {t.nav.signOut}
            </button>
          </div>
        </div>
      </nav>

      {/* User Info Footprint */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-900/40">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 flex items-center justify-center font-bold text-xs">
            {user?.name ? user.name[0].toUpperCase() : 'P'}
          </div>
          <div className="overflow-hidden text-[11px]">
            <p className="font-bold text-slate-200 truncate">{user?.name ?? 'Facility Manager'}</p>
            <p className="text-slate-500 truncate">{user?.email ?? 'host@parkhost.com'}</p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans">
      {/* Desktop Dark Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex-col hidden md:flex fixed h-full z-20 shadow-2xl">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-40 md:hidden animate-in fade-in"
          onClick={closeSidebar}
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 border-r border-slate-800 flex flex-col md:hidden transform transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 md:ml-64">
        {/* Top Dark Header */}
        <header className="h-16 bg-slate-900/80 backdrop-blur-xl border-b border-slate-800/80 flex items-center justify-between px-4 sm:px-6 z-10 sticky top-0 shadow-lg">
          <div className="flex items-center gap-4 flex-1">
            <button
              className="md:hidden p-2 -ml-2 text-slate-400 hover:text-white rounded-lg transition-colors"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="hidden sm:flex items-center gap-2 bg-slate-800/60 border border-slate-700/50 rounded-xl px-3 py-1.5 w-64 text-slate-400 text-xs">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder={t.nav.searchPlaceholder}
                className="bg-transparent text-slate-200 outline-none w-full text-xs placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <LanguageToggle />
            <Link
              href="/provider/notifications"
              className="p-2 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-xl transition-colors relative"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full"></span>
            </Link>
            <div className="h-6 w-px bg-slate-800"></div>
            <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              OPERATOR
            </div>
          </div>
        </header>

        {/* Page Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden bg-slate-950">
          {children}
        </main>
      </div>

      {/* AI Assistant Floating Widget */}
      <AiAssistantWidget role="provider" />
    </div>
  );
}

export default function ProviderLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allow={['COMPANY_ADMIN']}>
      <ProviderLayoutInner>{children}</ProviderLayoutInner>
    </RoleGuard>
  );
}
