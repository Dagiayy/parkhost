"use client";

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { LayoutDashboard, MapPin, Users, DollarSign, Calendar, Plus, CalendarOff, LineChart as LineChartIcon, Loader2, X, Car, Clock } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Link from 'next/link';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { listFacilityBookings, Booking } from '@/lib/bookings';
import { getBookingsRevenueReport, BookingsRevenueRow } from '@/lib/reports';

type KpiDetail = 'spots' | 'occupied' | 'revenue' | 'upcoming' | null;

const COLORS = ['#2563EB', '#10B981', '#F59E0B'];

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
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <LayoutDashboard className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Provider Dashboard</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Welcome back! Here&apos;s an overview of your parking operations and revenue.
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">{error}</div>
      )}
      {reportsForbidden && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 rounded-xl">
          Revenue figures need the CAN_VIEW_FINANCIAL_REPORTS permission — ask your Super Admin to grant it if you don&apos;t see revenue numbers below.
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Good day, {firstName}!</h1>
          <p className="text-slate-500 mt-1">Here is what&apos;s happening with your spots today.</p>
        </div>
        <div className="flex items-center space-x-3">
          <Link href="/provider/calendar" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-50 hover:shadow-sm transition-all flex items-center shadow-sm">
            <CalendarOff className="w-4 h-4 mr-2" />
            Block Time
          </Link>
          <Link href="/provider/spots/add" className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700 hover:shadow-md transition-all flex items-center shadow-sm shadow-emerald-500/20">
            <Plus className="w-4 h-4 mr-2" />
            Add Spot
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading dashboard…
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <KpiCard title="Active Spots" value={String(activeSpots)} sub={`${facilities.length} total`} icon={MapPin} color="bg-emerald-100 text-emerald-600" onClick={() => setKpiDetail('spots')} />
            <KpiCard title="Currently Occupied" value={String(totalOccupied)} sub={`${occupancyPct}% capacity`} icon={Users} color="bg-emerald-100 text-emerald-600" onClick={() => setKpiDetail('occupied')} />
            <KpiCard title="Today's Revenue" value={reportsForbidden ? '—' : `${todayRevenueTotal.toFixed(0)} ETB`} sub="So far today" icon={DollarSign} color="bg-emerald-100 text-emerald-600" onClick={reportsForbidden ? undefined : () => setKpiDetail('revenue')} />
            <KpiCard title="Upcoming Bookings" value={String(upcomingBookings)} sub="Next 48 hours" icon={Calendar} color="bg-amber-100 text-amber-600" onClick={() => setKpiDetail('upcoming')} />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Revenue Chart */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 lg:col-span-2">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-slate-800 flex items-center">
                  <LineChartIcon className="w-5 h-5 mr-2 text-slate-400" />
                  Revenue (Last 7 Days)
                </h3>
              </div>
              {reportsForbidden ? (
                <div className="h-72 flex items-center justify-center text-slate-400 text-sm">Revenue data requires CAN_VIEW_FINANCIAL_REPORTS.</div>
              ) : revenueByDate.length === 0 ? (
                <div className="h-72 flex items-center justify-center text-slate-400 text-sm">No revenue recorded in the last 7 days.</div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={revenueByDate} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} tickFormatter={(val) => `${val}`} />
                      <Tooltip
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        formatter={(value: unknown) => [`${value} ETB`, 'Revenue']}
                      />
                      <Line type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={3} dot={{r: 4, strokeWidth: 2, fill: '#fff'}} activeDot={{r: 6, fill: '#2563EB', strokeWidth: 0}} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Occupancy Donut */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-semibold text-slate-800 mb-6">Current Occupancy</h3>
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
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-3xl font-bold text-slate-800">{occupancyPct}%</span>
                  <span className="text-xs text-slate-500 font-medium">Capacity</span>
                </div>
              </div>
              <div className="mt-6 space-y-3">
                {occupancyData.map((item, i) => (
                  <div key={item.name} className="flex items-center justify-between text-sm p-2 rounded-lg hover:bg-slate-50 transition-colors">
                    <div className="flex items-center">
                      <span className="w-3 h-3 rounded-full mr-3 shadow-sm" style={{ backgroundColor: COLORS[i] }}></span>
                      <span className="text-slate-600 font-medium">{item.name}</span>
                    </div>
                    <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {kpiDetail && (
        <KpiDetailModal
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

function KpiCard({ title, value, sub, icon: Icon, color, onClick }: { title: string, value: string, sub: string, icon: React.ElementType, color: string, onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md hover:border-emerald-100 transition-all duration-300 group ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
    >
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${color} transition-transform group-hover:scale-110 duration-300`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      <div>
        <h3 className="text-slate-500 text-sm font-medium mb-1">{title}</h3>
        <p className="text-3xl font-bold text-slate-900">{value}</p>
      </div>
      <div className="mt-4 pt-4 border-t border-slate-100 flex items-center text-sm text-slate-500">
        {sub}
        {onClick && <span className="ml-auto text-emerald-600 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">View details →</span>}
      </div>
    </div>
  );
}

const STATUS_BADGE: Record<Facility['status'], string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  APPROVED: 'bg-emerald-100 text-emerald-700',
  REJECTED: 'bg-red-100 text-red-700',
  SUSPENDED: 'bg-slate-200 text-slate-700',
};
const OP_STATUS_BADGE: Record<Facility['operationalStatus'], string> = {
  ACTIVE: 'bg-emerald-100 text-emerald-700',
  FULL: 'bg-amber-100 text-amber-700',
  CLOSED: 'bg-slate-200 text-slate-700',
  MAINTENANCE: 'bg-orange-100 text-orange-700',
};

function KpiDetailModal({
  detail,
  facilities,
  revenueByFacility,
  upcomingBookingsList,
  onClose,
}: {
  detail: Exclude<KpiDetail, null>;
  facilities: Facility[];
  revenueByFacility: { name: string; revenue: number }[];
  upcomingBookingsList: Booking[];
  onClose: () => void;
}) {
  const titles: Record<Exclude<KpiDetail, null>, string> = {
    spots: 'Your Parking Spots',
    occupied: 'Current Occupancy by Facility',
    revenue: "Today's Revenue by Facility",
    upcoming: 'Upcoming Bookings (Next 48 Hours)',
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
          <h2 className="font-bold text-slate-900 text-lg">{titles[detail]}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-3">
          {detail === 'spots' && (
            facilities.length === 0 ? <p className="text-sm text-slate-400 text-center py-8">No parking spots yet.</p> :
            facilities.map((f) => (
              <div key={f.id} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-lg">
                <div>
                  <p className="font-bold text-slate-800 text-sm">{f.name}</p>
                  <p className="text-xs text-slate-500">{f.address}, {f.city}</p>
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
                <div key={f.id} className="p-3 bg-slate-50 border border-slate-100 rounded-lg space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-800 text-sm">{f.name}</p>
                    <span className="font-mono font-bold text-emerald-700 text-sm">{occ}/{f.totalCapacity}</span>
                  </div>
                  <div className="flex gap-4 text-xs text-slate-500">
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
              <div key={r.name} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-lg">
                <p className="font-bold text-slate-800 text-sm">{r.name}</p>
                <span className="font-mono font-bold text-emerald-700 text-sm">{r.revenue.toFixed(2)} ETB</span>
              </div>
            ))
          )}

          {detail === 'upcoming' && (
            upcomingBookingsList.length === 0 ? <p className="text-sm text-slate-400 text-center py-8">No bookings arriving in the next 48 hours.</p> :
            upcomingBookingsList.map((b) => (
              <div key={b.id} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-lg">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <div>
                    <p className="font-bold text-slate-800 text-sm">{b.driver?.name ?? 'Driver'}</p>
                    <p className="text-xs text-slate-500 font-mono flex items-center gap-1"><Car className="w-3 h-3" /> {b.vehicle?.plateNumber ?? '—'}</p>
                  </div>
                </div>
                <span className="text-xs font-mono text-slate-600">{new Date(b.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
