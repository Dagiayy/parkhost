import Link from 'next/link';
import { 
  ShieldCheck, MapPin, Zap, Smartphone, ArrowRight, CheckCircle2, 
  Activity, Radio, ScanLine, WalletCards, Server, Sparkles
} from 'lucide-react';
import { AiAssistantWidget } from '@/components/AiAssistantWidget';

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-950 text-white selection:bg-emerald-500 selection:text-white flex flex-col font-sans relative overflow-hidden">
      {/* Background Ambient Mesh Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-to-tr from-emerald-600/20 via-indigo-600/10 to-transparent blur-[120px] pointer-events-none rounded-full" />
      <div className="absolute top-1/3 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-indigo-500/15 via-emerald-500/10 to-transparent blur-[140px] pointer-events-none rounded-full" />

      {/* Top Navbar */}
      <header className="relative z-20 border-b border-white/10 backdrop-blur-xl bg-slate-950/80">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <span className="font-extrabold text-white text-xl">P</span>
            </div>
            <span className="text-2xl font-black tracking-tight text-white">ParkHost</span>
            <span className="px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full">
              v1.2 OS
            </span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-300">
            <a href="#features" className="hover:text-emerald-400 transition-colors">Features</a>
            <a href="#architecture" className="hover:text-emerald-400 transition-colors">Infrastructure</a>
            <a href="#portals" className="hover:text-emerald-400 transition-colors">Portals</a>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-sm shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2"
            >
              Sign In to Portal <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 relative z-10">
        <section className="pt-20 pb-16 px-6 max-w-7xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-md mb-8 shadow-inner">
            <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className="text-xs font-bold text-slate-200 tracking-wide uppercase">
              Next-Gen Smart Parking & Gate Operations
            </span>
          </div>

          <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-[1.1] max-w-5xl mx-auto bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            Real-Time Spatial Search, Automated Gate Verification & Settlement
          </h1>

          <p className="mt-6 text-lg md:text-xl text-slate-400 max-w-3xl mx-auto font-medium leading-relaxed">
            Enterprise multi-tenant platform for parking operators, attendants, and drivers. Powered by PostGIS spatial queries, dynamic pricing, and offline gate sync.
          </p>

          {/* KPI Stats Pill Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto mt-12 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
            <div className="p-4 border-r border-white/5 last:border-0">
              <p className="text-3xl font-black text-emerald-400 font-mono">15ms</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Spatial Search Latency</p>
            </div>
            <div className="p-4 border-r border-white/5 last:border-0">
              <p className="text-3xl font-black text-indigo-400 font-mono">99.9%</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Uptime SLA</p>
            </div>
            <div className="p-4 border-r border-white/5 last:border-0">
              <p className="text-3xl font-black text-teal-400 font-mono">12</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Core Modules</p>
            </div>
            <div className="p-4">
              <p className="text-3xl font-black text-amber-400 font-mono">Offline</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">Gate Sync Enabled</p>
            </div>
          </div>
        </section>

        {/* Portal Quick Selector Section */}
        <section id="portals" className="py-16 px-6 max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-extrabold text-white tracking-tight">Access Management Console</h2>
            <p className="text-slate-400 text-sm mt-2">Select your access portal to log in to your specialized workspace.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Super Admin Console */}
            <Link href="/login" className="group block">
              <div className="h-full p-8 rounded-3xl bg-slate-900/80 border border-white/10 hover:border-emerald-500/50 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 shadow-2xl hover:shadow-emerald-500/10 flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
                  <ShieldCheck className="w-40 h-40 text-emerald-400" />
                </div>
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-6 group-hover:bg-emerald-500 group-hover:text-white transition-colors shadow-lg">
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-emerald-400 transition-colors">
                    Super Admin Console
                  </h3>
                  <p className="text-slate-400 text-sm leading-relaxed mb-6">
                    Full platform governance: approve facilities, manage RBAC roles, audit Rule #9 refund requests, and calculate operator settlements.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm pt-4 border-t border-white/5">
                  Launch Admin Portal <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>

            {/* Provider & Attendant Workspace */}
            <Link href="/login" className="group block">
              <div className="h-full p-8 rounded-3xl bg-slate-900/80 border border-white/10 hover:border-indigo-500/50 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 shadow-2xl hover:shadow-indigo-500/10 flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
                  <ScanLine className="w-40 h-40 text-indigo-400" />
                </div>
                <div>
                  <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-6 group-hover:bg-indigo-600 group-hover:text-white transition-colors shadow-lg">
                    <ScanLine className="w-7 h-7" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-indigo-400 transition-colors">
                    Facility Operator & Attendant Gate
                  </h3>
                  <p className="text-slate-400 text-sm leading-relaxed mb-6">
                    Live spot occupancy, gate check-in/check-out verification, attendant shift cash reconciliation, and transaction earnings dashboard.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm pt-4 border-t border-white/5">
                  Launch Operator Portal <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          </div>
        </section>

        {/* Feature Grid */}
        <section id="features" className="py-16 px-6 max-w-7xl mx-auto border-t border-white/10">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold text-white tracking-tight">Platform Core Capabilities</h2>
            <p className="text-slate-400 text-sm mt-2">Built to handle complex city-scale parking infrastructure with high reliability.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard
              icon={MapPin}
              title="PostGIS Spatial Radius Search"
              desc="Sub-millisecond spatial queries using PostGIS ST_DWithin and bounding box filtering for live map pins."
              color="text-emerald-400"
            />
            <FeatureCard
              icon={ScanLine}
              title="Gate Verification Engine"
              desc="Instant 6-digit verification code, license plate recognition, and walk-in entry management."
              color="text-indigo-400"
            />
            <FeatureCard
              icon={WalletCards}
              title="Cash & Shift Reconciliation"
              desc="Attendant shift cash float logging and Rule #9 drawer discrepancy tracking."
              color="text-teal-400"
            />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-20 border-t border-white/10 bg-slate-950 py-12 text-slate-400 text-xs">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 font-bold text-white">
            <span>ParkHost Platform OS</span>
            <span className="text-slate-500 font-normal">• All 12 Engine Phases Integrated</span>
          </div>
          <div>© 2026 ParkHost. Enterprise Smart Parking Infrastructure.</div>
        </div>
      </footer>

      {/* AI Assistant Floating Widget */}
      <AiAssistantWidget role="driver" />
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc, color }: { icon: React.ElementType; title: string; desc: string; color: string }) {
  return (
    <div className="p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl hover:border-white/20 transition-all">
      <div className={`p-3 rounded-xl bg-white/5 w-fit ${color} mb-4`}>
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
      <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
    </div>
  );
}
