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
  LogOut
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

  const navItems = [
    { name: 'Overview', href: '/admin', icon: LayoutDashboard },
    { name: 'Live Map', href: '/admin/map', icon: MapIcon },
    { name: 'Users', href: '/admin/users', icon: Users },
    { name: 'Parking Spots', href: '/admin/spots', icon: MapPin },
    { name: 'Disputes', href: '/admin/disputes', icon: AlertOctagon },
    { name: 'Finance', href: '/admin/finance', icon: DollarSign },
    { name: 'Promotions', href: '/admin/promotions', icon: Tags },
    { name: 'Analytics', href: '/admin/analytics', icon: PieChart },
    { name: 'System Health', href: '/admin/system', icon: Activity },
    { name: 'Settings', href: '/admin/settings', icon: Settings },
  ];

  const closeSidebar = () => setIsSidebarOpen(false);

  const sidebarContent = (
    <>
      <div className="h-16 flex items-center px-6 border-b border-slate-800 justify-between">
        <div className="flex items-center">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center mr-3 shadow-sm shadow-indigo-500/20">
            <span className="text-white font-bold text-xl leading-none">S</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">SuperAdmin</h2>
        </div>
        <button className="md:hidden text-slate-400 hover:text-white transition-colors" onClick={closeSidebar}>
          <X className="w-6 h-6" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 px-2">Management</div>
        {navItems.map((item, index) => {
          const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
          const Icon = item.icon;
          
          return (
            <div key={item.name}>
              {index === 7 && <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-8 mb-4 px-2">Platform</div>}
              <Link
                href={item.href}
                onClick={closeSidebar}
                className={`flex items-center px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                  isActive
                    ? 'bg-indigo-600/10 text-indigo-400 font-semibold border border-indigo-500/20'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className={`w-5 h-5 mr-3 ${isActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                {item.name}
              </Link>
            </div>
          );
        })}
      </nav>
      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center bg-slate-800/50 p-3 rounded-xl border border-slate-700/50">
          <img
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name ?? 'Admin')}&background=4F46E5&color=fff`}
            alt={user?.name ?? 'Admin'}
            className="w-10 h-10 rounded-lg"
          />
          <div className="ml-3 min-w-0 flex-1">
            <p className="text-sm font-bold text-white truncate">{user?.name ?? 'System Admin'}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email ?? ''}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="text-slate-400 hover:text-white transition-colors p-1.5 hover:bg-slate-700/50 rounded-lg"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans">
      {/* Desktop Sidebar */}
      <aside className="w-72 bg-slate-950 border-r border-slate-900 flex-col hidden lg:flex fixed h-full z-20">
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
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-950 border-r border-slate-900 flex flex-col lg:hidden transform transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-72">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 z-10 sticky top-0">
          <div className="flex items-center flex-1">
            <button 
              className="lg:hidden p-2 -ml-2 mr-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="max-w-md w-full hidden sm:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search users, spots, disputes..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow"
                />
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-3 sm:space-x-4">
            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-px bg-slate-200 mx-1 hidden sm:block"></div>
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
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allow={['SUPER_ADMIN']}>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </RoleGuard>
  );
}
