"use client";

import { useEffect, useMemo, useState } from 'react';
import {
  Users, MapPin, CalendarCheck, TrendingUp, DollarSign, Activity,
  ArrowUpRight, Zap, FileText, LayoutGrid,
  CheckCircle, XCircle, AlertOctagon, BarChart2, RefreshCw, Briefcase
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
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Super Admin Dashboard</h1>
          <p className="text-slate-500 mt-1 text-sm">Platform overview — last 30 days.</p>
        </div>
        <button
          onClick={loadData}
          className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">{error}</div>
      )}

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Registered Drivers" value={driverCount.toLocaleString()} icon={Users} color="bg-blue-500" />
        <KpiCard title="Active Parking Facilities" value={activeFacilities.toLocaleString()} icon={MapPin} color="bg-emerald-500" />
        <KpiCard title="Total Reservable Spaces" value={totalReservableSpaces.toLocaleString()} icon={LayoutGrid} color="bg-amber-500" />
        <KpiCard title="Bookings (30 days)" value={totalBookings.toLocaleString()} icon={CalendarCheck} color="bg-purple-500" />
        <KpiCard title="Registered Operators" value={companyCount.toLocaleString()} icon={Briefcase} color="bg-indigo-500" />
        <KpiCard title="Revenue (30 days)" value={`${totalRevenue.toFixed(0)} ETB`} icon={DollarSign} color="bg-emerald-600" />
        <KpiCard title="Facilities Offline" value={offlineFacilities.toLocaleString()} icon={Activity} color="bg-rose-500" />
        <KpiCard title="Total Facilities" value={facilities.length.toLocaleString()} icon={BarChart2} color="bg-sky-500" />
      </div>

      {/* Alerts & Action Items */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <AlertCard
          title="Pending Facility Applications"
          count={pendingFacilities}
          icon={FileText}
          color="text-amber-600"
          bg="bg-amber-50 border-amber-200"
          href="/admin/facilities"
        />
        <AlertCard
          title="Open Incidents & Disputes"
          count={pendingIncidents}
          icon={AlertOctagon}
          color="text-rose-600"
          bg="bg-rose-50 border-rose-200"
          href="/admin/disputes"
        />
        <AlertCard
          title="Locations Currently Offline"
          count={offlineFacilities}
          icon={XCircle}
          color="text-slate-600"
          bg="bg-slate-50 border-slate-200"
          href="/admin/facilities"
        />
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-sm">Revenue & Booking Trends</h3>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full">Last 30 Days</span>
          </div>
          <div className="h-72 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueByDate} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                <Line yAxisId="right" type="monotone" dataKey="bookings" stroke="#6366f1" strokeWidth={2} strokeDasharray="4 4" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-sm">Occupancy Rate by Facility</h3>
            <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-3 py-1 rounded-full">Last 30 Days</span>
          </div>
          <div className="h-72 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={occupancy} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                <XAxis dataKey="facilityName" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} tickFormatter={(val) => `${(val * 100).toFixed(0)}%`} />
                <Tooltip formatter={(v) => `${(Number(v) * 100).toFixed(1)}%`} contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="occupancyRate" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Most-Used Locations + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 overflow-hidden flex flex-col hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 text-sm">Most-Used Locations</h3>
            <ArrowUpRight className="w-4 h-4 text-slate-400" />
          </div>
          <div className="space-y-4 flex-1 overflow-y-auto pr-2 max-h-72">
            {popular.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No completed bookings in this period yet.</p>
            ) : (
              popular.slice(0, 6).map((loc) => (
                <LocationRow key={loc.facilityId} name={loc.facilityName} bookings={`${loc.bookingsCompleted} completed`} sub={`${loc.walkIns} walk-ins`} />
              ))
            )}
          </div>
        </div>

        {/* Recent Activity Feed - real audit log entries */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-sm">Recent Platform Activity</h3>
            <a href="/admin/settings" className="text-xs font-bold text-emerald-600 hover:text-emerald-700 transition-colors uppercase tracking-wider">
              View Audit Log
            </a>
          </div>
          <div className="space-y-3">
            {recentLogs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No recent activity recorded.</p>
            ) : (
              recentLogs.map((log) => (
                <ActivityRow key={log.id} log={log} />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, icon: Icon, color }: { title: string, value: string, icon: React.ElementType, color: string }) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between hover:border-emerald-200 hover:shadow-md transition-all cursor-default group relative overflow-hidden">
      <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full ${color} opacity-5 group-hover:opacity-10 transition-opacity`}></div>
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center text-white shadow-sm group-hover:scale-110 group-hover:rotate-3 transition-transform`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      <div className="relative z-10">
        <p className="text-3xl font-extrabold text-slate-900 tracking-tight">{value}</p>
        <h3 className="text-slate-500 text-xs font-semibold mt-1">{title}</h3>
      </div>
    </div>
  );
}

function AlertCard({ title, count, icon: Icon, color, bg, href }: { title: string, count: number, icon: React.ElementType, color: string, bg: string, href: string }) {
  return (
    <a href={href} className={`rounded-xl p-5 border ${bg} flex items-center justify-between cursor-pointer hover:shadow-md transition-all group`}>
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-xl bg-white/60 backdrop-blur-sm ${color} group-hover:scale-110 transition-transform shadow-sm`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <h3 className={`font-bold text-xl ${color}`}>{count} <span className="text-sm font-semibold opacity-80">Action Items</span></h3>
          <p className="text-sm text-slate-700 font-semibold">{title}</p>
        </div>
      </div>
      <ArrowUpRight className={`w-5 h-5 ${color} opacity-40 group-hover:opacity-100 transition-opacity`} />
    </a>
  );
}

function LocationRow({ name, bookings, sub }: { name: string, bookings: string, sub: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0 group cursor-default">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
          <MapPin className="w-5 h-5" />
        </div>
        <span className="text-sm font-bold text-slate-700 group-hover:text-emerald-700 transition-colors">{name}</span>
      </div>
      <div className="text-right">
        <p className="text-sm font-extrabold text-slate-900">{bookings}</p>
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{sub}</p>
      </div>
    </div>
  );
}

function ActivityRow({ log }: { log: AuditLog }) {
  const getIcon = () => {
    if (log.action.startsWith('booking')) return <CalendarCheck className="w-5 h-5 text-purple-600" />;
    if (log.action.startsWith('payment') || log.action.startsWith('settlement')) return <DollarSign className="w-5 h-5 text-emerald-600" />;
    if (log.action.startsWith('incident')) return <AlertOctagon className="w-5 h-5 text-rose-600" />;
    if (log.action.startsWith('facility')) return <MapPin className="w-5 h-5 text-blue-600" />;
    if (log.action.startsWith('company') || log.action.startsWith('user')) return <Users className="w-5 h-5 text-indigo-600" />;
    return <Zap className="w-5 h-5 text-slate-600" />;
  };

  return (
    <div className="flex gap-4 p-4 rounded-xl border border-transparent hover:border-slate-200 hover:bg-slate-50 transition-all">
      <div className="w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center border bg-slate-50 border-slate-100">
        {getIcon()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start gap-2">
          <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            {log.action}
            {!log.success && <span className="text-[9px] font-bold uppercase text-rose-600 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">Failed</span>}
          </h4>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-sm whitespace-nowrap ml-2">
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
