"use client";

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Map as MapIcon,
  Users,
  MapPin,
  AlertOctagon,
  DollarSign,
  PieChart,
  Activity,
  Settings,
  Bell,
  Search,
  Menu,
  X,
  Tags,
  LogOut,
  Link as LinkIcon,
  Plus,
  Sun,
  Moon,
  Zap,
  Briefcase,
  CalendarCheck,
  Shield
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { RoleGuard } from '@/components/RoleGuard';

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  async function handleLogout() {
    await logout();
    router.replace('/login');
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
            <div className="hidden lg:flex items-center gap-4 text-slate-400">
               <button className="hover:text-emerald-600 transition-colors"><Menu className="w-5 h-5" /></button>
               <button className="hover:text-emerald-600 transition-colors"><LinkIcon className="w-5 h-5" /></button>
               <button className="hover:text-emerald-600 transition-colors"><Plus className="w-5 h-5" /></button>
               <button className="hover:text-emerald-600 transition-colors text-emerald-500"><Zap className="w-5 h-5 fill-current" /></button>
            </div>
          </div>
          <div className="flex items-center space-x-3 sm:space-x-5">
            <button className="text-slate-400 hover:text-slate-600 transition-colors hidden sm:block">
               A <span className="text-xs align-super">A</span>
            </button>
            <button className="text-slate-400 hover:text-slate-600 transition-colors">
              <Sun className="w-5 h-5" />
            </button>
            <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold shadow-sm cursor-pointer border border-emerald-700">
               CM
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

