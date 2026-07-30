"use client";

import { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp, Download, MapPin, Activity,
  XCircle, AlertTriangle, RefreshCcw, RefreshCw, Database, Loader2
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Line, BarChart, Bar
} from 'recharts';
import {
  getBookingsRevenueReport,
  getOccupancyReport,
  getRatesReport,
  getCashDigitalSplitReport,
  getPopularLocationsReport,
  triggerReportAggregation,
  downloadReportCsv,
  BookingsRevenueRow,
  OccupancyRow,
  RatesRow,
  CashDigitalSplitRow,
  PopularLocationRow,
} from '@/lib/reports';
import { useAuth } from '@/context/AuthContext';

function last30DaysRange() {
  const end = new Date();
  const start = new Date(end.getTime() - 30 * 86400000);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}

export default function AnalyticsDashboard() {
  const { user } = useAuth();
  const canExport = user?.role === 'SUPER_ADMIN' || (user?.permissions ?? []).includes('CAN_EXPORT_DATA');

  const [revenue, setRevenue] = useState<BookingsRevenueRow[]>([]);
  const [occupancy, setOccupancy] = useState<OccupancyRow[]>([]);
  const [rates, setRates] = useState<RatesRow[]>([]);
  const [split, setSplit] = useState<CashDigitalSplitRow[]>([]);
  const [popular, setPopular] = useState<PopularLocationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [backfilling, setBackfilling] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const range = last30DaysRange();
      const [rev, occ, rat, spl, pop] = await Promise.all([
        getBookingsRevenueReport(range),
        getOccupancyReport(range),
        getRatesReport(range),
        getCashDigitalSplitReport(range),
        getPopularLocationsReport(range),
      ]);
      setRevenue(rev);
      setOccupancy(occ);
      setRates(rat);
      setSplit(spl);
      setPopular(pop);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBackfill = async () => {
    setBackfilling(true);
    try {
      // Nightly aggregation only ever ran for "yesterday" by default - in a fresh
      // environment, run it explicitly for today so these reports have something to show.
      await triggerReportAggregation(new Date().toISOString());
      await loadData();
    } catch (err: any) {
      setError(err.message ?? 'Backfill failed');
    } finally {
      setBackfilling(false);
    }
  };

  const revenueByDate = useMemo(() => {
    const byDate = new Map<string, { date: string; revenue: number; bookings: number }>();
    for (const r of revenue) {
      const entry = byDate.get(r.date) ?? { date: r.date, revenue: 0, bookings: 0 };
      entry.revenue += r.revenueGross;
      entry.bookings += r.bookingsCreated;
      byDate.set(r.date, entry);
    }
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [revenue]);

  const totals = useMemo(() => {
    const totalRevenue = revenue.reduce((s, r) => s + r.revenueGross, 0);
    const totalBookings = revenue.reduce((s, r) => s + r.bookingsCreated, 0);
    const facilityIds = new Set(revenue.map((r) => r.facilityId));
    const avgOccupancy = occupancy.length > 0 ? occupancy.reduce((s, o) => s + o.occupancyRate, 0) / occupancy.length : 0;
    const avgCancel = rates.length > 0 ? rates.reduce((s, r) => s + r.cancellationRate, 0) / rates.length : 0;
    const avgNoShow = rates.length > 0 ? rates.reduce((s, r) => s + r.noShowRate, 0) / rates.length : 0;
    return { totalRevenue, totalBookings, activeFacilities: facilityIds.size, avgOccupancy, avgCancel, avgNoShow };
  }, [revenue, occupancy, rates]);

  const paymentSplitData = useMemo(() => {
    const cash = split.reduce((s, r) => s + r.revenueCash, 0);
    const digital = split.reduce((s, r) => s + r.revenueDigital, 0);
    return [
      { name: 'Digital', value: digital },
      { name: 'Cash', value: cash },
    ];
  }, [split]);
  const totalPayments = paymentSplitData.reduce((s, d) => s + d.value, 0);
  const digitalPct = totalPayments > 0 ? Math.round((paymentSplitData[0].value / totalPayments) * 100) : 0;

  const hasNoData = !loading && revenue.length === 0 && occupancy.length === 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Reports & Platform Analytics</h1>
          <p className="text-slate-500 mt-1 text-sm">Last 30 days, aggregated from nightly facility stats.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadData}
            className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {user?.role === 'SUPER_ADMIN' && (
            <button
              onClick={handleBackfill}
              disabled={backfilling}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm disabled:opacity-50"
            >
              {backfilling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
              Backfill Today&apos;s Stats
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      {hasNoData && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 rounded-xl">
          No aggregated data for this period yet. Reports read from a nightly snapshot (DailyFacilityStats) — use
          {user?.role === 'SUPER_ADMIN' ? ' "Backfill Today\'s Stats" above to' : ' ask a Super Admin to backfill it, or wait for the nightly job to'} populate it.
        </div>
      )}

      {/* Operational KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <MiniStat label="Total Revenue" value={`${totals.totalRevenue.toFixed(0)} ETB`} icon={TrendingUp} color="text-emerald-500" />
        <MiniStat label="Total Bookings" value={`${totals.totalBookings}`} icon={Activity} color="text-indigo-500" />
        <MiniStat label="Avg Occupancy" value={`${(totals.avgOccupancy * 100).toFixed(1)}%`} icon={MapPin} color="text-blue-500" />
        <MiniStat label="Cancel Rate" value={`${(totals.avgCancel * 100).toFixed(1)}%`} icon={XCircle} color="text-rose-500" />
        <MiniStat label="No-Show Rate" value={`${(totals.avgNoShow * 100).toFixed(1)}%`} icon={AlertTriangle} color="text-amber-500" />
        <MiniStat label="Facilities w/ Activity" value={`${totals.activeFacilities}`} icon={RefreshCcw} color="text-slate-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-2">
        {/* Main Revenue & Bookings Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              Revenue & Bookings Trend
            </h3>
            {canExport && (
              <button onClick={() => downloadReportCsv('bookings-revenue', last30DaysRange())} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700">
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            )}
          </div>
          <div className="h-80 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueByDate} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevAnalytics" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRevAnalytics)" name="Revenue (ETB)" />
                <Line yAxisId="right" type="monotone" dataKey="bookings" stroke="#6366f1" strokeWidth={3} dot={{r: 4}} name="Bookings" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Split Pie Chart */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col items-center justify-center">
          <div className="w-full flex items-center justify-between mb-2">
            <h3 className="font-bold text-slate-800 text-sm">Payment Method Split</h3>
            {canExport && (
              <button onClick={() => downloadReportCsv('cash-digital-split', last30DaysRange())} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700">
                <Download className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="h-64 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentSplitData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {paymentSplitData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : '#10b981'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-extrabold text-slate-800">{digitalPct}%</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Digital</span>
            </div>
          </div>
          <div className="flex gap-6 mt-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
              <span className="text-xs font-semibold text-slate-600">Digital</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
              <span className="text-xs font-semibold text-slate-600">Cash</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Occupancy by facility */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 text-sm">Occupancy Rate by Facility</h3>
            {canExport && (
              <button onClick={() => downloadReportCsv('occupancy', last30DaysRange())} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700">
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            )}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={occupancy} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                <XAxis dataKey="facilityName" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                <Tooltip formatter={(v) => `${(Number(v) * 100).toFixed(1)}%`} contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Bar dataKey="occupancyRate" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Popular Locations */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 text-sm">Most-Used Locations</h3>
            {canExport && (
              <button onClick={() => downloadReportCsv('popular-locations', last30DaysRange())} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700">
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            )}
          </div>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
            {popular.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No completed bookings in this period yet.</p>
            ) : (
              popular.slice(0, 8).map((loc) => (
                <div key={loc.facilityId} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-slate-700">{loc.facilityName}</span>
                      <p className="text-[11px] text-slate-400">{loc.city ?? '—'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-slate-900">{loc.bookingsCompleted} completed</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{loc.walkIns} walk-ins</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Cancellation / No-Show / Refund rates table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between p-6 pb-2">
          <h3 className="font-bold text-slate-800 text-sm">Cancellation, No-Show & Refund Rates by Facility</h3>
          {canExport && (
            <button onClick={() => downloadReportCsv('rates', last30DaysRange())} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700">
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 uppercase tracking-wider font-bold">
              <tr>
                <th className="px-6 py-3">Facility</th>
                <th className="px-6 py-3">Cancellation Rate</th>
                <th className="px-6 py-3">No-Show Rate</th>
                <th className="px-6 py-3">Refund Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rates.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-8 text-slate-400 text-xs">No data for this period.</td></tr>
              ) : (
                rates.map((r) => (
                  <tr key={r.facilityId} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-bold text-slate-900">{r.facilityName}</td>
                    <td className="px-6 py-3 font-mono">{(r.cancellationRate * 100).toFixed(1)}%</td>
                    <td className="px-6 py-3 font-mono">{(r.noShowRate * 100).toFixed(1)}%</td>
                    <td className="px-6 py-3 font-mono">{(r.refundRate * 100).toFixed(1)}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, icon: Icon, color }: { label: string, value: string, icon: React.ElementType, color: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3 hover:border-slate-300 transition-colors">
      <div className={`p-2 rounded-lg bg-slate-50 ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-lg font-bold text-slate-900 leading-none mb-1">{value}</p>
        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
      </div>
    </div>
  );
}
