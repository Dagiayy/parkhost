"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  MapPin,
  CalendarDays,
  ListOrdered,
  DollarSign,
  ReceiptText,
  Star,
  LifeBuoy,
  Settings,
  ShieldCheck,
  Bell,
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
  CheckCheck
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { RoleGuard } from '@/components/RoleGuard';
import { listNotifications, markAllNotificationsRead, AppNotification } from '@/lib/notifications';

function ProviderLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef<HTMLDivElement>(null);

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  async function refreshNotifications() {
    try {
      const res = await listNotifications({ pageSize: 6 });
      setNotifications(res.notifications);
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
    { name: 'Dashboard', href: '/provider', icon: LayoutDashboard },
    { name: 'My Parking Spots', href: '/provider/spots', icon: MapPin },
    { name: 'Availability Calendar', href: '/provider/calendar', icon: CalendarDays },
    { name: 'Bookings', href: '/provider/bookings', icon: ListOrdered },
  ];

  const operationsNavItems = [
    { name: 'Vehicle Entry', href: '/provider/entry', icon: ScanLine },
    { name: 'Vehicle Exit', href: '/provider/exit', icon: LogOut },
    { name: 'Cash Reconciliation', href: '/provider/shift', icon: WalletCards },
    { name: 'Staff', href: '/provider/staff', icon: Users },
  ];

  const moreNavItems = [
    { name: 'Pricing', href: '/provider/pricing', icon: Tag },
    { name: 'Reports', href: '/provider/reports', icon: BarChart3 },
    { name: 'Transactions', href: '/provider/transactions', icon: ReceiptText },
    { name: 'Incidents', href: '/provider/incidents', icon: ShieldAlert },
    { name: 'Offline Sync', href: '/provider/sync', icon: CloudOff },
    { name: 'Notifications', href: '/provider/notifications', icon: Bell },
    { name: 'Reviews', href: '/provider/reviews', icon: Star },
    { name: 'Support', href: '/provider/support', icon: LifeBuoy },
    { name: 'Settings', href: '/provider/settings', icon: Settings },
    { name: 'Commercial', href: '/provider/commercial', icon: ShieldCheck },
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
              const isActive = pathname === item.href || (item.href !== '/provider' && pathname.startsWith(item.href));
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
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-3">OPERATIONS</div>
          <div className="space-y-1">
            {operationsNavItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/provider' && pathname.startsWith(item.href));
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
              const isActive = pathname === item.href || (item.href !== '/provider' && pathname.startsWith(item.href));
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
      </nav>
      
      <div className="p-4 mt-auto">
        <div className="text-xs text-center text-slate-400">
          v1.1.5 | Provider Dashboard
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans">
      {/* Desktop Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex-col hidden md:flex fixed h-full z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 md:hidden animate-in fade-in"
          onClick={closeSidebar}
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col md:hidden transform transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 md:ml-64">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 z-10 sticky top-0">
          <div className="flex items-center flex-1">
            <button
              className="md:hidden p-2 -ml-2 mr-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
          <div className="flex items-center space-x-3 sm:space-x-4">
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setIsNotifOpen((v) => !v)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors relative"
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
                    href="/provider/notifications"
                    onClick={() => setIsNotifOpen(false)}
                    className="block text-center py-2.5 text-xs font-bold text-emerald-700 hover:bg-slate-50 border-t border-slate-100"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>
            <div className="h-8 w-px bg-slate-200 mx-1 hidden sm:block"></div>
            <div className="flex items-center space-x-3 p-1 pr-3 rounded-full border border-transparent">
              <img
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name ?? 'Provider')}&background=059669&color=fff`}
                alt={user?.name ?? 'Profile'}
                className="w-8 h-8 rounded-full"
              />
              <div className="hidden sm:block text-sm">
                <p className="font-medium text-slate-700 leading-none mb-1">{user?.name ?? 'Provider'}</p>
                <p className="text-slate-500 text-xs leading-none">{user?.email ?? 'Host Account'}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors px-2 py-1.5 rounded-lg hover:bg-slate-100"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden flex flex-col">
          <div className="flex-1">
            {children}
          </div>
        </main>
      </div>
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
