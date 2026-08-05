"use client";

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { LayoutDashboard, MapPin, Users, DollarSign, Calendar, Plus, CalendarOff, LineChart as LineChartIcon, Loader2, X, Car, Clock, ArrowRight, Eye } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { listFacilityBookings, Booking } from '@/lib/bookings';
import { getBookingsRevenueReport, BookingsRevenueRow } from '@/lib/reports';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

type KpiDetail = 'spots' | 'occupied' | 'revenue' | 'upcoming' | null;

const COLORS = ['#10B981', '#6366F1', '#F59E0B'];

function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return { startDate: start.toISOString(), endDate: new Date().toISOString() };
}

function last7DaysRange() {
  const end = new Date();
  const start = new Date(end.getTime() - 7 * 86400000);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}

export default function ProviderDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { theme } = useTheme();
  const router = useRouter();
  const isDark = theme === 'dark';

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [todayRevenue, setTodayRevenue] = useState<BookingsRevenueRow[]>([]);
  const [weekRevenue, setWeekRevenue] = useState<BookingsRevenueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportsForbidden, setReportsForbidden] = useState(false);
  const [kpiDetail, setKpiDetail] = useState<KpiDetail>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const facRes = await listMyFacilities();
        setFacilities(facRes.facilities);

        const bookingLists = await Promise.all(
          facRes.facilities.map((f) => listFacilityBookings(f.id).catch(() => ({ bookings: [] }))),
        );
        setBookings(bookingLists.flatMap((r) => r.bookings));

        try {
          const [today, week] = await Promise.all([
            getBookingsRevenueReport(todayRange()),
            getBookingsRevenueReport(last7DaysRange()),
          ]);
          setTodayRevenue(today);
          setWeekRevenue(week);
        } catch (err: any) {
          if (err?.status === 403) setReportsForbidden(true);
          else throw err;
        }
      } catch (err: any) {
        setError(err.message ?? 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const activeSpots = facilities.filter((f) => f.operationalStatus === 'ACTIVE').length;
  const totalOccupied = facilities.reduce((s, f) => s + f.reservableOccupied + f.walkinOccupied, 0);
  const totalCapacity = facilities.reduce((s, f) => s + f.totalCapacity, 0) || 1;
  const occupancyPct = Math.round((totalOccupied / totalCapacity) * 100);
  const todayRevenueTotal = todayRevenue.reduce((s, r) => s + r.revenueGross, 0);
  const upcomingBookingsList = bookings
    .filter((b) => {
      if (b.status !== 'CONFIRMED') return false;
      const start = new Date(b.startTime).getTime();
      return start >= Date.now() && start <= Date.now() + 48 * 3600000;
    })
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  const upcomingBookings = upcomingBookingsList.length;

  const revenueByFacility = useMemo(() => {
    const byFacility = new Map<string, { name: string; revenue: number }>();
    for (const r of todayRevenue) {
      const existing = byFacility.get(r.facilityId);
      byFacility.set(r.facilityId, { name: r.facilityName, revenue: (existing?.revenue ?? 0) + r.revenueGross });
    }
    return [...byFacility.values()].sort((a, b) => b.revenue - a.revenue);
  }, [todayRevenue]);

  const revenueByDate = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const r of weekRevenue) {
      byDate.set(r.date, (byDate.get(r.date) ?? 0) + r.revenueGross);
    }
    return [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, revenue]) => ({
      name: new Date(date).toLocaleDateString(undefined, { weekday: 'short' }),
      revenue,
    }));
  }, [weekRevenue]);

  const occupancyData = [
    { name: 'Occupied', value: totalOccupied },
    { name: 'Available', value: Math.max(0, totalCapacity - totalOccupied) },
  ];

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  return (
    <div className={`max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12 ${
      isDark ? 'text-slate-100' : 'text-slate-900'
    }`}>
      {/* Header */}
      <div className={`flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b pb-6 ${
        isDark ? 'border-slate-800/80' : 'border-slate-200'
      }`}>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 uppercase tracking-widest">
              Operator Console
            </span>
          </div>
          <h1 className={`text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Facility Operations Command</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Welcome back, {firstName}! Monitor live occupancy, gate entries, and facility earnings.</p>
        </div>
        <div className="flex items-center space-x-3">
          <Link href="/provider/calendar" className={`px-4 py-2.5 border rounded-xl text-xs font-bold transition-all flex items-center shadow-sm ${
            isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}>
            <CalendarOff className="w-4 h-4 mr-2 text-slate-400" />
            Block Time
          </Link>
          <Link href="/provider/spots/add" className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white rounded-xl text-xs font-bold transition-all flex items-center shadow-lg shadow-emerald-500/20">
            <Plus className="w-4 h-4 mr-2" />
            Add Facility Spot
          </Link>
        </div>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm p-4 rounded-xl font-semibold">{error}</div>
      )}
      {reportsForbidden && (
        <div className="bg-amber-500/10 border border-amber-500/20 text-amber-500 text-sm p-4 rounded-xl font-semibold">
          Revenue figures need the CAN_VIEW_FINANCIAL_REPORTS permission — ask your Super Admin to grant it if you don&apos;t see revenue numbers below.
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400 gap-2 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-500" /> Loading facility dashboard…
        </div>
      ) : (
        <>
          {/* KPI Cards linked directly to detailed management pages */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <KpiCard
              isDark={isDark}
              title="Active Spots"
              value={`${activeSpots} Active`}
              sub={`${facilities.length} Total Facilities`}
              icon={MapPin}
              color="bg-emerald-500"
              href="/provider/spots"
              onQuickView={() => setKpiDetail('spots')}
            />
            <KpiCard
              isDark={isDark}
              title="Currently Occupied"
              value={`${totalOccupied} Occupied`}
              sub={`${occupancyPct}% Capacity`}
              icon={Users}
              color="bg-indigo-500"
              href="/provider/occupancy"
              onQuickView={() => setKpiDetail('occupied')}
            />
            <KpiCard
              isDark={isDark}
              title="Today's Revenue"
              value={reportsForbidden ? '—' : `${todayRevenueTotal.toFixed(0)} ETB`}
              sub="Financials & Cash Management"
              icon={DollarSign}
              color="bg-teal-500"
              href="/provider/earnings"
              onQuickView={reportsForbidden ? undefined : () => setKpiDetail('revenue')}
            />
            <KpiCard
              isDark={isDark}
              title="Upcoming Bookings"
              value={`${upcomingBookings} Bookings`}
              sub="Next 48 Hours"
              icon={Calendar}
              color="bg-amber-500"
              href="/provider/bookings"
              onQuickView={() => setKpiDetail('upcoming')}
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Revenue Chart */}
            <div className={`rounded-3xl border p-6 lg:col-span-2 shadow-xl ${
              isDark ? 'bg-slate-900/80 border-slate-800/80 backdrop-blur-xl' : 'bg-white border-slate-200'
            }`}>
              <div className="flex items-center justify-between mb-6">
                <h3 className={`font-bold flex items-center text-sm ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                  <LineChartIcon className="w-4 h-4 mr-2 text-emerald-500" />
                  Revenue (Last 7 Days)
                </h3>
                <Link href="/provider/earnings" className="text-xs text-emerald-500 font-bold hover:underline flex items-center gap-1">
                  Financial Reports <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {reportsForbidden ? (
                <div className="h-72 flex items-center justify-center text-slate-400 text-sm">Revenue data requires CAN_VIEW_FINANCIAL_REPORTS.</div>
              ) : revenueByDate.length === 0 ? (
                <div className="h-72 flex items-center justify-center text-slate-400 text-sm">No revenue recorded in the last 7 days.</div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={revenueByDate} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#334155" : "#f1f5f9"} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} tickFormatter={(val) => `${val}`} />
                      <Tooltip
                        contentStyle={{ backgroundColor: isDark ? '#0f172a' : '#ffffff', borderRadius: '12px', border: '1px solid #334155', color: isDark ? '#fff' : '#000' }}
                        formatter={(value: unknown) => [`${value} ETB`, 'Revenue']}
                      />
                      <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} dot={{r: 4, strokeWidth: 2, fill: '#fff'}} activeDot={{r: 6, fill: '#10b981', strokeWidth: 0}} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Occupancy Donut */}
            <div className={`rounded-3xl border p-6 shadow-xl ${
              isDark ? 'bg-slate-900/80 border-slate-800/80 backdrop-blur-xl' : 'bg-white border-slate-200'
            }`}>
              <div className="flex items-center justify-between mb-6">
                <h3 className={`font-bold text-sm ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Current Occupancy</h3>
                <Link href="/provider/occupancy" className="text-xs text-indigo-500 font-bold hover:underline flex items-center gap-1">
                  Gate Controls <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="h-48 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={occupancyData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={85}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {occupancyData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: isDark ? '#0f172a' : '#ffffff', borderRadius: '8px', border: '1px solid #334155', color: isDark ? '#fff' : '#000' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                  <span className={`text-3xl font-black font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{occupancyPct}%</span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Capacity</span>
                </div>
              </div>
              <div className="mt-6 space-y-2">
                {occupancyData.map((item, i) => (
                  <div key={item.name} className={`flex items-center justify-between text-xs p-2 rounded-xl border ${
                    isDark ? 'bg-slate-950/60 border-slate-800/50' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="flex items-center">
                      <span className="w-2.5 h-2.5 rounded-full mr-2.5" style={{ backgroundColor: COLORS[i] }}></span>
                      <span className="font-semibold">{item.name}</span>
                    </div>
                    <span className={`font-mono font-bold px-2 py-0.5 rounded ${isDark ? 'bg-slate-800 text-white' : 'bg-slate-200 text-slate-900'}`}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {kpiDetail && (
        <KpiDetailModal
          isDark={isDark}
          detail={kpiDetail}
          facilities={facilities}
          revenueByFacility={revenueByFacility}
          upcomingBookingsList={upcomingBookingsList}
          onClose={() => setKpiDetail(null)}
        />
      )}
    </div>
  );
}

function KpiCard({ title, value, sub, icon: Icon, color, href, onQuickView, isDark }: { title: string, value: string, sub: string, icon: React.ElementType, color: string, href: string, onQuickView?: () => void, isDark: boolean }) {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push(href)}
      className={`border rounded-2xl p-5 shadow-lg flex flex-col justify-between transition-all cursor-pointer group relative overflow-hidden ${
        isDark ? 'bg-slate-900/80 border-slate-800/80 backdrop-blur-xl hover:border-emerald-500/50 hover:shadow-emerald-500/10' : 'bg-white border-slate-200 hover:border-emerald-500/50 hover:shadow-emerald-500/10'
      }`}
    >
      <div className="flex justify-between items-start mb-4">
        <div className={`p-2.5 rounded-xl ${color} text-white shadow-md group-hover:scale-105 transition-transform`}>
          <Icon className="w-5 h-5" />
        </div>
        {onQuickView && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView();
            }}
            className="text-[11px] font-bold text-slate-400 hover:text-emerald-500 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-500/20 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 transition-all flex items-center gap-1 z-10"
            title="Quick Modal Preview"
          >
            <Eye className="w-3 h-3" /> Quick View
          </button>
        )}
      </div>
      <div>
        <p className={`text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{value}</p>
        <h3 className="text-slate-500 dark:text-slate-400 text-xs font-semibold mt-1">{title}</h3>
      </div>
      <div className={`mt-4 pt-3 border-t flex items-center justify-between text-xs text-slate-400 ${isDark ? 'border-slate-800/80' : 'border-slate-100'}`}>
        <span>{sub}</span>
        <span className="text-emerald-500 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
          Open Details <ArrowRight className="w-3 h-3" />
        </span>
      </div>
    </div>
  );
}

const STATUS_BADGE: Record<Facility['status'], string> = {
  PENDING: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
  APPROVED: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
  REJECTED: 'bg-red-500/20 text-red-400 border border-red-500/30',
  SUSPENDED: 'bg-slate-800 text-slate-400 border border-slate-700',
};
const OP_STATUS_BADGE: Record<Facility['operationalStatus'], string> = {
  ACTIVE: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
  FULL: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
  CLOSED: 'bg-slate-800 text-slate-400 border border-slate-700',
  MAINTENANCE: 'bg-orange-500/20 text-orange-400 border border-orange-500/30',
};

function KpiDetailModal({
  detail,
  facilities,
  revenueByFacility,
  upcomingBookingsList,
  onClose,
  isDark,
}: {
  detail: Exclude<KpiDetail, null>;
  facilities: Facility[];
  revenueByFacility: { name: string; revenue: number }[];
  upcomingBookingsList: Booking[];
  onClose: () => void;
  isDark: boolean;
}) {
  const titles: Record<Exclude<KpiDetail, null>, string> = {
    spots: 'Your Parking Spots Summary',
    occupied: 'Current Occupancy by Facility',
    revenue: "Today's Revenue by Facility",
    upcoming: 'Upcoming Bookings (Next 48 Hours)',
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className={`rounded-3xl border shadow-2xl w-full max-w-xl max-h-[85vh] overflow-y-auto ${
        isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        <div className={`flex items-center justify-between p-5 border-b sticky top-0 backdrop-blur-xl ${
          isDark ? 'border-slate-800 bg-slate-900/90' : 'border-slate-100 bg-white/90'
        }`}>
          <h2 className="font-bold text-lg">{titles[detail]}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-3">
          {detail === 'spots' && (
            facilities.length === 0 ? <p className="text-sm text-slate-400 text-center py-8">No parking spots yet.</p> :
            facilities.map((f) => (
              <div key={f.id} className={`flex items-center justify-between p-3 border rounded-xl ${
                isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div>
                  <p className="font-bold text-sm">{f.name}</p>
                  <p className="text-xs text-slate-400">{f.address}, {f.city}</p>
                </div>
                <div className="flex gap-1.5">
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${STATUS_BADGE[f.status]}`}>{f.status}</span>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${OP_STATUS_BADGE[f.operationalStatus]}`}>{f.operationalStatus}</span>
                </div>
              </div>
            ))
          )}

          {detail === 'occupied' && (
            facilities.length === 0 ? <p className="text-sm text-slate-400 text-center py-8">No parking spots yet.</p> :
            facilities.map((f) => {
              const occ = f.reservableOccupied + f.walkinOccupied;
              return (
                <div key={f.id} className={`p-3 border rounded-xl space-y-1.5 ${
                  isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-sm">{f.name}</p>
                    <span className="font-mono font-bold text-emerald-500 text-sm">{occ}/{f.totalCapacity}</span>
                  </div>
                  <div className="flex gap-4 text-xs text-slate-400 font-semibold">
                    <span>Reservable: {f.reservableOccupied}/{f.reservableCapacity}</span>
                    <span>Walk-in: {f.walkinOccupied}/{f.walkinCapacity}</span>
                  </div>
                </div>
              );
            })
          )}

          {detail === 'revenue' && (
            revenueByFacility.length === 0 ? <p className="text-sm text-slate-400 text-center py-8">No revenue recorded today.</p> :
            revenueByFacility.map((r) => (
              <div key={r.name} className={`flex items-center justify-between p-3 border rounded-xl ${
                isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <p className="font-bold text-sm">{r.name}</p>
                <span className="font-mono font-bold text-emerald-500 text-sm">{r.revenue.toFixed(2)} ETB</span>
              </div>
            ))
          )}

          {detail === 'upcoming' && (
            upcomingBookingsList.length === 0 ? <p className="text-sm text-slate-400 text-center py-8">No bookings arriving in the next 48 hours.</p> :
            upcomingBookingsList.map((b) => (
              <div key={b.id} className={`flex items-center justify-between p-3 border rounded-xl ${
                isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <div>
                    <p className="font-bold text-sm">{b.driver?.name ?? 'Driver'}</p>
                    <p className="text-xs text-slate-400 font-mono flex items-center gap-1"><Car className="w-3 h-3" /> {b.vehicle?.plateNumber ?? '—'}</p>
                  </div>
                </div>
                <span className="text-xs font-mono text-slate-400">{new Date(b.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
