"use client";

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { Car, MapPin, Calendar, Clock, ShieldCheck, ArrowRight, Smartphone, LogOut, LayoutDashboard, Building2, Sparkles, Zap } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LanguageToggle } from '@/components/LanguageToggle';
import { AgenticDriverAssistant } from '@/components/AgenticDriverAssistant';

export default function DriverPortalPage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans relative overflow-hidden pb-16">
      {/* Glow Background Effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-to-tr from-emerald-600/20 via-teal-500/10 to-transparent blur-[140px] pointer-events-none rounded-full" />

      {/* Top Header */}
      <header className="border-b border-white/10 bg-slate-900/60 backdrop-blur-xl sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-center">
            <Car className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-white text-base leading-tight">ParkSpot Driver Web Portal</h1>
            <p className="text-xs text-slate-400">Driver Account & Agentic Parking Assistant</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <LanguageToggle />
          {user && (
            <div className="flex items-center gap-3 pl-3 border-l border-white/10">
              <span className="text-xs font-semibold text-slate-300">{user.email}</span>
              <button
                onClick={() => logout().then(() => router.replace('/login'))}
                className="p-2 bg-white/5 hover:bg-rose-500/20 hover:text-rose-400 border border-white/10 rounded-xl text-slate-400 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8 relative z-10">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-slate-900/90 to-slate-900/40 border border-white/10 rounded-3xl p-8 backdrop-blur-xl shadow-2xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" /> Authenticated as {user?.role || 'DRIVER'}
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white">
              Welcome back, <span className="text-emerald-400">{user?.name || 'Driver'}</span>!
            </h2>
            <p className="text-sm text-slate-300">
              Use our Agentic AI Assistant below to query live database spots, view real rates, and book in seconds.
            </p>
          </div>

          {/* Quick Portal Switcher */}
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0">
            <button
              onClick={() => router.push('/provider')}
              className="px-5 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <Building2 className="w-4 h-4 text-amber-400" /> Facility Provider Portal
            </button>
            <button
              onClick={() => router.push('/admin')}
              className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4" /> Super Admin Portal
            </button>
          </div>
        </div>

        {/* AGENTIC AI PARKING ASSISTANT SECTION */}
        <AgenticDriverAssistant />

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Active Reservations */}
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 space-y-4 hover:border-emerald-500/30 transition-all">
            <div className="w-10 h-10 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Active Bookings</h3>
              <p className="text-xs text-slate-400 mt-1">View active parking holds & QR entry passes.</p>
            </div>
            <div className="pt-2 text-xs font-semibold text-slate-500 border-t border-white/5">
              No active reservations right now
            </div>
          </div>

          {/* Card 2: Nearby Parking Map */}
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 space-y-4 hover:border-emerald-500/30 transition-all">
            <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Live Parking Map</h3>
              <p className="text-xs text-slate-400 mt-1">Explore real-time occupancy and hourly rates across Addis Ababa.</p>
            </div>
            <button
              onClick={() => router.push('/admin/map')}
              className="text-xs font-bold text-emerald-400 hover:underline flex items-center gap-1.5 pt-2 border-t border-white/5"
            >
              Open Live Map <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Card 3: Mobile App Link */}
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 space-y-4 hover:border-emerald-500/30 transition-all">
            <div className="w-10 h-10 bg-teal-500/10 text-teal-400 border border-teal-500/20 rounded-xl flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">ParkSpot Mobile App</h3>
              <p className="text-xs text-slate-400 mt-1">Download ParkSpot for iOS and Android for turn-by-turn navigation & instant NFC gate entry.</p>
            </div>
            <div className="pt-2 text-xs font-bold text-teal-400 flex items-center gap-1 border-t border-white/5">
              <Clock className="w-3.5 h-3.5" /> Mobile App Sync Active
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
