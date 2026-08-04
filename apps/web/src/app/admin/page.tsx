"use client";

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { 
  Users, MapPin, CalendarCheck, TrendingUp, DollarSign, Activity, 
  ArrowUpRight, FileText, Zap,
  CheckCircle, XCircle, AlertOctagon, BarChart2, LayoutGrid, Sparkles, RefreshCw, Briefcase
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Line, BarChart, Bar
} from 'recharts';
import { getBookingsRevenueReport, getOccupancyReport, getPopularLocationsReport, BookingsRevenueRow, OccupancyRow, PopularLocationRow } from '@/lib/reports';
import { listAdminFacilities, Facility } from '@/lib/facilities';
import { listCompanies } from '@/lib/companies';
import { listIncidents } from '@/lib/incidents';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

interface AuditLog {
  id: string;
  action: string;
  success: boolean;
  entityType: string | null;
  createdAt: string;
  actor: { id: string; name: string; email: string } | null;
}

function last30DaysRange() {
  const end = new Date();
  const start = new Date(end.getTime() - 30 * 86400000);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}

export default function AdminOverview() {
  const { t } = useLanguage();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [revenue, setRevenue] = useState<BookingsRevenueRow[]>([]);
  const [occupancy, setOccupancy] = useState<OccupancyRow[]>([]);
  const [popular, setPopular] = useState<PopularLocationRow[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [companyCount, setCompanyCount] = useState(0);
  const [driverCount, setDriverCount] = useState(0);
  const [pendingIncidents, setPendingIncidents] = useState(0);
  const [recentLogs, setRecentLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const range = last30DaysRange();
      const [rev, occ, pop, facRes, compRes, driverRes, incidentRes, logsRes] = await Promise.all([
        getBookingsRevenueReport(range),
        getOccupancyReport(range),
        getPopularLocationsReport(range),
        listAdminFacilities(),
        listCompanies(),
        apiFetch<{ total: number }>('/admin/users?role=DRIVER&pageSize=1'),
        listIncidents({ status: 'OPEN', pageSize: 1 }),
        apiFetch<{ logs: AuditLog[] }>('/admin/audit-logs?pageSize=6').catch(() => ({ logs: [] })),
      ]);
      setRevenue(rev);
      setOccupancy(occ);
      setPopular(pop);
      setFacilities(facRes.facilities);
      setCompanyCount(compRes.companies.length);
      setDriverCount(driverRes.total);
      setPendingIncidents(incidentRes.total);
      setRecentLogs(logsRes.logs);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const revenueByDate = useMemo(() => {
    const byDate = new Map<string, { name: string; revenue: number; bookings: number }>();
    for (const r of revenue) {
      const entry = byDate.get(r.date) ?? { name: r.date, revenue: 0, bookings: 0 };
      entry.revenue += r.revenueGross;
      entry.bookings += r.bookingsCreated;
      byDate.set(r.date, entry);
    }
    return [...byDate.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [revenue]);

  const totalRevenue = revenue.reduce((s, r) => s + r.revenueGross, 0);
  const totalBookings = revenue.reduce((s, r) => s + r.bookingsCreated, 0);
  const activeFacilities = facilities.filter((f) => f.status === 'APPROVED' && f.operationalStatus === 'ACTIVE').length;
  const pendingFacilities = facilities.filter((f) => f.status === 'PENDING').length;
  const offlineFacilities = facilities.filter((f) => f.operationalStatus === 'CLOSED' || f.operationalStatus === 'MAINTENANCE').length;
  const totalReservableSpaces = facilities.reduce((s, f) => s + f.reservableCapacity, 0);

  return (
    <div className={`max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12 ${
      isDark ? 'text-slate-100' : 'text-slate-900'
    }`}>
      <div className={`flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b pb-6 ${
        isDark ? 'border-slate-800/80' : 'border-slate-200'
      }`}>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 uppercase tracking-widest">
              Live Governance
            </span>
          </div>
          <h1 className={`text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Super Admin Command Center</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Real-time platform infrastructure, bookings, and operator governance.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className={`flex items-center gap-2 border font-semibold text-xs px-4 py-2.5 rounded-xl transition-colors shadow-sm ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm p-4 rounded-xl font-semibold">{error}</div>
      )}

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard isDark={isDark} title="Total Registered Drivers" value={driverCount.toLocaleString()} icon={Users} color="bg-blue-500" href="/admin/users" />
        <KpiCard isDark={isDark} title="Active Parking Facilities" value={activeFacilities.toLocaleString()} icon={MapPin} color="bg-emerald-500" />
        <KpiCard isDark={isDark} title="Total Reservable Spaces" value={totalReservableSpaces.toLocaleString()} icon={LayoutGrid} color="bg-amber-500" href="/admin/capacity" />
        <KpiCard isDark={isDark} title="Bookings (30 days)" value={totalBookings.toLocaleString()} icon={CalendarCheck} color="bg-purple-500" href="/admin/bookings?range=30d" />
        <KpiCard isDark={isDark} title="Registered Operators" value={companyCount.toLocaleString()} icon={Briefcase} color="bg-indigo-500" href="/admin/operators" />
        <KpiCard isDark={isDark} title="Revenue (30 days)" value={`${totalRevenue.toFixed(0)} ETB`} icon={DollarSign} color="bg-emerald-600" href="/admin/revenue" />
        <KpiCard isDark={isDark} title="Facilities Offline" value={offlineFacilities.toLocaleString()} icon={Activity} color="bg-rose-500" href="/admin/facilities/offline" />
        <KpiCard isDark={isDark} title="Total Facilities" value={facilities.length.toLocaleString()} icon={BarChart2} color="bg-sky-500" href="/admin/facilities" />
      </div>

      {/* Alerts & Action Items */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <AlertCard
          isDark={isDark}
          title="Pending Facility Applications"
          count={pendingFacilities}
          icon={FileText}
          color="text-amber-500"
          bg={isDark ? "bg-amber-500/10 border-amber-500/20" : "bg-amber-50 border-amber-200"}
          href="/admin/facilities"
        />
        <AlertCard
          isDark={isDark}
          title="Open Incidents & Disputes"
          count={pendingIncidents}
          icon={AlertOctagon}
          color="text-rose-500"
          bg={isDark ? "bg-rose-500/10 border-rose-500/20" : "bg-rose-50 border-rose-200"}
          href="/admin/disputes"
        />
        <AlertCard
          isDark={isDark}
          title="Locations Currently Offline"
          count={offlineFacilities}
          icon={XCircle}
          color="text-slate-400"
          bg={isDark ? "bg-slate-900/80 border-slate-800" : "bg-slate-50 border-slate-200"}
          href="/admin/facilities"
        />
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
        <div className={`rounded-3xl border p-6 shadow-xl ${
          isDark ? 'bg-slate-900/80 border-slate-800/80 backdrop-blur-xl' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center justify-between mb-6">
            <h3 className={`font-bold text-sm ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Revenue & Booking Trends</h3>
            <span className="text-xs font-semibold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">Last 30 Days</span>
          </div>
          <div className="h-72 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueByDate} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#334155" : "#f1f5f9"} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <Tooltip contentStyle={{ backgroundColor: isDark ? '#0f172a' : '#ffffff', borderRadius: '12px', border: '1px solid #334155', color: isDark ? '#fff' : '#000' }} />
                <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                <Line yAxisId="right" type="monotone" dataKey="bookings" stroke="#6366f1" strokeWidth={2} strokeDasharray="4 4" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`rounded-3xl border p-6 shadow-xl ${
          isDark ? 'bg-slate-900/80 border-slate-800/80 backdrop-blur-xl' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center justify-between mb-6">
            <h3 className={`font-bold text-sm ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Occupancy Rate by Facility</h3>
            <span className="text-xs font-semibold text-blue-500 bg-blue-500/10 border border-blue-500/20 px-3 py-1 rounded-full">Last 30 Days</span>
          </div>
          <div className="h-72 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={occupancy} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#334155" : "#f1f5f9"} />
                <XAxis dataKey="facilityName" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} tickFormatter={(val) => `${(val * 100).toFixed(0)}%`} />
                <Tooltip formatter={(v) => `${(Number(v) * 100).toFixed(1)}%`} contentStyle={{ backgroundColor: isDark ? '#0f172a' : '#ffffff', borderRadius: '12px', border: '1px solid #334155', color: isDark ? '#fff' : '#000' }} />
                <Bar dataKey="occupancyRate" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Most-Used Locations + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`rounded-3xl border p-6 overflow-hidden flex flex-col shadow-xl ${
          isDark ? 'bg-slate-900/80 border-slate-800/80 backdrop-blur-xl' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={`font-bold text-sm ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Most-Used Locations</h3>
            <ArrowUpRight className="w-4 h-4 text-slate-400" />
          </div>
          <div className="space-y-4 flex-1 overflow-y-auto pr-2 max-h-72">
            {popular.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No completed bookings in this period yet.</p>
            ) : (
              popular.slice(0, 6).map((loc) => (
                <LocationRow isDark={isDark} key={loc.facilityId} name={loc.facilityName} bookings={`${loc.bookingsCompleted} completed`} sub={`${loc.walkIns} walk-ins`} />
              ))
            )}
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className={`lg:col-span-2 rounded-3xl border p-6 shadow-xl ${
          isDark ? 'bg-slate-900/80 border-slate-800/80 backdrop-blur-xl' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center justify-between mb-6">
            <h3 className={`font-bold text-sm ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Recent Platform Activity</h3>
            <a href="/admin/settings" className="text-xs font-bold text-emerald-500 hover:underline uppercase tracking-wider">
              View Audit Log
            </a>
          </div>
          <div className="space-y-3">
            {recentLogs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No recent activity recorded.</p>
            ) : (
              recentLogs.map((log) => (
                <ActivityRow isDark={isDark} key={log.id} log={log} />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, icon: Icon, color, isDark, href }: { title: string, value: string, icon: React.ElementType, color: string, isDark: boolean, href?: string }) {
  const className = `border rounded-2xl p-5 shadow-lg flex flex-col justify-between transition-all group relative overflow-hidden ${
    href ? 'cursor-pointer' : 'cursor-default'
  } ${
    isDark ? 'bg-slate-900/80 border-slate-800/80 backdrop-blur-xl hover:border-emerald-500/40' : 'bg-white border-slate-200 hover:border-emerald-500/40'
  }`;
  const content = (
    <>
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <div className="relative z-10">
        <p className={`text-2xl font-black font-mono tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{value}</p>
        <h3 className="text-slate-500 dark:text-slate-400 text-xs font-semibold mt-1">{title}</h3>
      </div>
    </>
  );
  // Link (not a plain <a>) - a raw href triggers a full page reload (white flash while the
  // whole app shell re-fetches/re-hydrates); Link does client-side navigation instead.
  return href ? <Link href={href} className={className}>{content}</Link> : <div className={className}>{content}</div>;
}

function AlertCard({ title, count, icon: Icon, color, bg, href, isDark }: { title: string, count: number, icon: React.ElementType, color: string, bg: string, href: string, isDark: boolean }) {
  return (
    <Link href={href} className={`rounded-2xl p-5 border ${bg} backdrop-blur-xl flex items-center justify-between cursor-pointer hover:shadow-md transition-all group`}>
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-xl ${isDark ? 'bg-slate-950/60' : 'bg-white'} ${color} shadow-inner`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <h3 className={`font-black text-2xl ${color}`}>{count} <span className="text-xs font-bold opacity-80 uppercase tracking-wider">Items</span></h3>
          <p className={`text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{title}</p>
        </div>
      </div>
      <ArrowUpRight className={`w-5 h-5 ${color} opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all`} />
    </Link>
  );
}

function LocationRow({ name, bookings, sub, isDark }: { name: string, bookings: string, sub: string, isDark: boolean }) {
  return (
    <div className={`flex items-center justify-between py-2 border-b last:border-0 group cursor-default ${
      isDark ? 'border-slate-800' : 'border-slate-100'
    }`}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
          <MapPin className="w-5 h-5" />
        </div>
        <span className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{name}</span>
      </div>
      <div className="text-right">
        <p className={`text-sm font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{bookings}</p>
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{sub}</p>
      </div>
    </div>
  );
}

function ActivityRow({ log, isDark }: { log: AuditLog, isDark: boolean }) {
  const getIcon = () => {
    if (log.action.startsWith('booking')) return <CalendarCheck className="w-5 h-5 text-purple-500" />;
    if (log.action.startsWith('payment') || log.action.startsWith('settlement')) return <DollarSign className="w-5 h-5 text-emerald-500" />;
    if (log.action.startsWith('incident')) return <AlertOctagon className="w-5 h-5 text-rose-500" />;
    if (log.action.startsWith('facility')) return <MapPin className="w-5 h-5 text-blue-500" />;
    if (log.action.startsWith('company') || log.action.startsWith('user')) return <Users className="w-5 h-5 text-indigo-500" />;
    return <Zap className="w-5 h-5 text-slate-400" />;
  };

  return (
    <div className={`flex gap-4 p-4 rounded-xl border transition-all ${
      isDark ? 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-800/60' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
    }`}>
      <div className={`w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center border ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        {getIcon()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start gap-2">
          <h4 className={`text-sm font-bold flex items-center gap-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
            {log.action}
            {!log.success && <span className="text-[9px] font-bold uppercase text-rose-500 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded">Failed</span>}
          </h4>
          <span className={`text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 py-0.5 rounded-md border whitespace-nowrap ml-2 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            {new Date(log.createdAt).toLocaleString()}
          </span>
        </div>
        <p className="text-sm font-medium text-slate-500 mt-1 truncate">
          {log.actor?.name ?? 'System'} {log.entityType ? `on ${log.entityType}` : ''}
        </p>
      </div>
    </div>
  );
}
