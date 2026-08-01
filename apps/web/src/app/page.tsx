'use client';

import Link from 'next/link';
import { 
  ShieldCheck, MapPin, Zap, Smartphone, ArrowRight, CheckCircle2, 
  Activity, Radio, ScanLine, WalletCards, Server, Sparkles
} from 'lucide-react';
import { AiAssistantWidget } from '@/components/AiAssistantWidget';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

export default function Home() {
  const { t } = useLanguage();
  const { theme } = useTheme();

  const isDark = theme === 'dark';

  return (
    <div className={`min-h-screen flex flex-col font-sans relative overflow-hidden transition-colors duration-300 ${
      isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Background Ambient Mesh Glows */}
      <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] blur-[120px] pointer-events-none rounded-full ${
        isDark ? 'bg-gradient-to-tr from-emerald-600/20 via-indigo-600/10 to-transparent' : 'bg-gradient-to-tr from-emerald-300/30 via-indigo-200/20 to-transparent'
      }`} />

      {/* Top Navbar */}
      <header className={`relative z-20 border-b backdrop-blur-xl transition-colors ${
        isDark ? 'border-white/10 bg-slate-950/80' : 'border-slate-200 bg-white/80'
      }`}>
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <span className="font-extrabold text-white text-xl">P</span>
            </div>
            <span className={`text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{t.nav.brand}</span>
            <span className="px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 rounded-full">
              {t.nav.version}
            </span>
          </div>

          <div className={`hidden md:flex items-center gap-8 text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            <a href="#features" className="hover:text-emerald-500 transition-colors">{t.nav.features}</a>
            <a href="#architecture" className="hover:text-emerald-500 transition-colors">{t.nav.infrastructure}</a>
            <a href="#portals" className="hover:text-emerald-500 transition-colors">{t.nav.portals}</a>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <LanguageToggle />
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-sm shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2"
            >
              {t.nav.signIn} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 relative z-10">
        <section className="pt-20 pb-16 px-6 max-w-7xl mx-auto text-center">
          {/* Badge */}
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border backdrop-blur-md mb-8 shadow-sm ${
            isDark ? 'bg-white/5 border-white/10 text-slate-200' : 'bg-white border-slate-200 text-slate-700'
          }`}>
            <Sparkles className="w-4 h-4 text-emerald-500 animate-pulse" />
            <span className="text-xs font-bold tracking-wide uppercase">
              {t.hero.badge}
            </span>
          </div>

          <h1 className={`text-4xl md:text-6xl font-black tracking-tight leading-[1.1] max-w-5xl mx-auto ${
            isDark ? 'bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent' : 'bg-gradient-to-b from-slate-900 via-slate-800 to-slate-600 bg-clip-text text-transparent'
          }`}>
            {t.hero.title}
          </h1>

          <p className={`mt-6 text-lg md:text-xl max-w-3xl mx-auto font-medium leading-relaxed ${
            isDark ? 'text-slate-400' : 'text-slate-600'
          }`}>
            {t.hero.subtitle}
          </p>

          {/* KPI Stats Pill Bar */}
          <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto mt-12 p-4 rounded-2xl border backdrop-blur-xl ${
            isDark ? 'bg-slate-900/80 border-white/10' : 'bg-white/90 border-slate-200 shadow-md'
          }`}>
            <div className={`p-4 border-r ${isDark ? 'border-white/5' : 'border-slate-100'} last:border-0`}>
              <p className="text-3xl font-black text-emerald-500 font-mono">{t.hero.kpiSearchLatency}</p>
              <p className={`text-xs font-bold uppercase tracking-wider mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{t.hero.kpiSearchLabel}</p>
            </div>
            <div className={`p-4 border-r ${isDark ? 'border-white/5' : 'border-slate-100'} last:border-0`}>
              <p className="text-3xl font-black text-indigo-500 font-mono">{t.hero.kpiUptime}</p>
              <p className={`text-xs font-bold uppercase tracking-wider mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{t.hero.kpiUptimeLabel}</p>
            </div>
            <div className={`p-4 border-r ${isDark ? 'border-white/5' : 'border-slate-100'} last:border-0`}>
              <p className="text-3xl font-black text-teal-500 font-mono">{t.hero.kpiModules}</p>
              <p className={`text-xs font-bold uppercase tracking-wider mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{t.hero.kpiModulesLabel}</p>
            </div>
            <div className="p-4">
              <p className="text-3xl font-black text-amber-500 font-mono">{t.hero.kpiSync}</p>
              <p className={`text-xs font-bold uppercase tracking-wider mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{t.hero.kpiSyncLabel}</p>
            </div>
          </div>
        </section>

        {/* Portal Quick Selector Section */}
        <section id="portals" className="py-16 px-6 max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{t.portals.title}</h2>
            <p className={`text-sm mt-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{t.portals.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Super Admin Console */}
            <Link href="/login" className="group block">
              <div className={`h-full p-8 rounded-3xl border backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 shadow-2xl flex flex-col justify-between relative overflow-hidden ${
                isDark ? 'bg-slate-900/80 border-white/10 hover:border-emerald-500/50 shadow-emerald-500/5' : 'bg-white border-slate-200 hover:border-emerald-500/50 shadow-slate-200/80'
              }`}>
                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
                  <ShieldCheck className="w-40 h-40 text-emerald-500" />
                </div>
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mb-6 group-hover:bg-emerald-500 group-hover:text-white transition-colors shadow-lg">
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <h3 className={`text-2xl font-bold mb-2 group-hover:text-emerald-500 transition-colors ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {t.portals.adminTitle}
                  </h3>
                  <p className={`text-sm leading-relaxed mb-6 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {t.portals.adminDesc}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-emerald-500 font-bold text-sm pt-4 border-t border-slate-200 dark:border-white/5">
                  {t.portals.adminBtn} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>

            {/* Provider & Attendant Workspace */}
            <Link href="/login" className="group block">
              <div className={`h-full p-8 rounded-3xl border backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 shadow-2xl flex flex-col justify-between relative overflow-hidden ${
                isDark ? 'bg-slate-900/80 border-white/10 hover:border-indigo-500/50 shadow-indigo-500/5' : 'bg-white border-slate-200 hover:border-indigo-500/50 shadow-slate-200/80'
              }`}>
                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
                  <ScanLine className="w-40 h-40 text-indigo-500" />
                </div>
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 flex items-center justify-center mb-6 group-hover:bg-indigo-600 group-hover:text-white transition-colors shadow-lg">
                    <ScanLine className="w-7 h-7" />
                  </div>
                  <h3 className={`text-2xl font-bold mb-2 group-hover:text-indigo-500 transition-colors ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {t.portals.providerTitle}
                  </h3>
                  <p className={`text-sm leading-relaxed mb-6 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {t.portals.providerDesc}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-indigo-500 font-bold text-sm pt-4 border-t border-slate-200 dark:border-white/5">
                  {t.portals.providerBtn} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className={`relative z-20 border-t py-12 text-xs transition-colors ${
        isDark ? 'border-white/10 bg-slate-950 text-slate-400' : 'border-slate-200 bg-white text-slate-600'
      }`}>
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 font-bold">
            <span className={isDark ? 'text-white' : 'text-slate-900'}>ParkHost Platform OS</span>
            <span className="font-normal opacity-70">• Amharic & English Multilingual Enabled</span>
          </div>
          <div>© 2026 ParkHost. Enterprise Smart Parking Infrastructure.</div>
        </div>
      </footer>

      {/* AI Assistant Floating Widget */}
      <AiAssistantWidget role="driver" />
    </div>
  );
}
