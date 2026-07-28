"use client";

import { useState } from 'react';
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
  CloudOff
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { RoleGuard } from '@/components/RoleGuard';

function ProviderLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  async function handleLogout() {
    await logout();
    router.replace('/login');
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
    { name: 'Shift & Cash', href: '/provider/shift', icon: WalletCards },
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
            <div className="max-w-md w-full hidden sm:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search bookings, spots..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-shadow"
                />
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-3 sm:space-x-4">
            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-500 rounded-full border-2 border-white"></span>
            </button>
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
          
          {/* Global Advertisement Placeholder */}
          <div className="w-full bg-slate-100 border border-slate-200 rounded-2xl h-24 mb-6 flex items-center justify-center shrink-0">
            <span className="text-slate-400 text-sm font-bold tracking-[0.2em] uppercase">Advertisement Space</span>
          </div>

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
