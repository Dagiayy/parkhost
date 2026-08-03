"use client";

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import {
  LayoutGrid, CheckCircle2, Users, ParkingSquare, Wrench, Search, AlertTriangle,
  Loader2, ChevronRight, Car, Bike, Truck,
} from 'lucide-react';
import { Facility, listAdminFacilities } from '@/lib/facilities';

const VEHICLE_TYPES = ['MOTORCYCLE', 'SMALL_CAR', 'SEDAN', 'SUV', 'MINIBUS', 'DELIVERY'] as const;
const VEHICLE_TYPE_LABELS: Record<string, string> = {
  MOTORCYCLE: 'Motorcycle', SMALL_CAR: 'Small Car', SEDAN: 'Sedan', SUV: 'SUV', MINIBUS: 'Minibus', DELIVERY: 'Delivery',
};
const VEHICLE_TYPE_ICONS: Record<string, React.ElementType> = {
  MOTORCYCLE: Bike, SMALL_CAR: Car, SEDAN: Car, SUV: Car, MINIBUS: Truck, DELIVERY: Truck,
};

// Dataviz-skill-validated 2-slot categorical pair (blue/orange) - see references/palette.md;
// re-validated for this exact pair via scripts/validate_palette.js before use (light + dark
// both pass lightness/chroma/CVD/contrast). Single-hue blue reused for the one-series bar chart.
const COLOR_RESERVABLE = '#2a78d6';
const COLOR_WALKIN = '#eb6834';

export default function CapacityManagement() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('');
  const [nearFullOnly, setNearFullOnly] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await listAdminFacilities();
        setFacilities(res.facilities);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load facilities');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    return facilities.filter((f) => {
      if (search && !(`${f.name} ${f.city}`.toLowerCase().includes(search.toLowerCase()))) return false;
      if (statusFilter && f.operationalStatus !== statusFilter) return false;
      if (vehicleTypeFilter && !f.acceptedVehicleTypes.includes(vehicleTypeFilter)) return false;
      if (nearFullOnly) {
        const rate = f.reservableCapacity > 0 ? f.reservableOccupied / f.reservableCapacity : 0;
        if (rate < 0.9) return false;
      }
      return true;
    });
  }, [facilities, search, statusFilter, vehicleTypeFilter, nearFullOnly]);

  const totals = useMemo(
    () =>
      facilities.reduce(
        (acc, f) => ({
          totalCapacity: acc.totalCapacity + f.totalCapacity,
          reservable: acc.reservable + f.reservableCapacity,
          walkin: acc.walkin + f.walkinCapacity,
          reservableOccupied: acc.reservableOccupied + f.reservableOccupied,
          walkinOccupied: acc.walkinOccupied + f.walkinOccupied,
        }),
        { totalCapacity: 0, reservable: 0, walkin: 0, reservableOccupied: 0, walkinOccupied: 0 },
      ),
    [facilities],
  );

  const maintenanceFacilities = facilities.filter((f) => f.operationalStatus === 'MAINTENANCE');
  const nearFullFacilities = facilities.filter((f) => f.reservableCapacity > 0 && f.reservableOccupied / f.reservableCapacity >= 0.9);
  const zeroWalkinFacilities = facilities.filter((f) => f.walkinCapacity === 0 && f.totalCapacity > 0);

  const pieData = [
    { name: 'Reservable', value: totals.reservable },
    { name: 'Walk-in', value: totals.walkin },
  ];
  const barData = [...facilities]
    .sort((a, b) => b.reservableCapacity - a.reservableCapacity)
    .map((f) => ({ name: f.name.length > 18 ? `${f.name.slice(0, 18)}…` : f.name, reservable: f.reservableCapacity }));
  const vehicleCoverage = VEHICLE_TYPES.map((vt) => ({
    type: VEHICLE_TYPE_LABELS[vt],
    count: facilities.filter((f) => f.acceptedVehicleTypes.includes(vt)).length,
  }));

  if (loading) {
    return <div className="max-w-7xl mx-auto py-24 text-center text-slate-400 text-sm font-medium flex items-center justify-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Loading capacity data…</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-16">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Capacity Management</h1>
        <p className="text-slate-500 mt-1 text-sm">Platform-wide reservable and walk-in inventory across every facility.</p>
      </div>

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-4 py-3 rounded-lg">{error}</div>}

      {/* 1. Top-Level Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <KpiCard title="Total Reservable Spaces" value={totals.reservable.toLocaleString()} icon={ParkingSquare} color="text-blue-600" bg="bg-blue-50" />
        <KpiCard title="Available Now" value={(totals.reservable - totals.reservableOccupied).toLocaleString()} icon={CheckCircle2} color="text-emerald-600" bg="bg-emerald-50" />
        <KpiCard title="Reserved Now" value={totals.reservableOccupied.toLocaleString()} icon={Users} color="text-amber-600" bg="bg-amber-50" />
        <KpiCard title="Total Walk-in Capacity" value={totals.walkin.toLocaleString()} icon={LayoutGrid} color="text-orange-600" bg="bg-orange-50" />
        <KpiCard title="Facilities Under Maintenance" value={String(maintenanceFacilities.length)} icon={Wrench} color="text-rose-600" bg="bg-rose-50" />
      </div>

      {/* 3. Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 lg:col-span-1">
          <h3 className="font-bold text-slate-800 text-sm mb-4">Reservable vs Walk-in Ratio</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={2}>
                  <Cell fill={COLOR_RESERVABLE} />
                  <Cell fill={COLOR_WALKIN} />
                </Pie>
                <Tooltip formatter={(v) => `${Number(v).toLocaleString()} spaces`} />
                <Legend verticalAlign="bottom" height={24} iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 lg:col-span-2">
          <h3 className="font-bold text-slate-800 text-sm mb-4">Reservable Capacity by Facility</h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
                <Bar dataKey="reservable" fill={COLOR_RESERVABLE} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h3 className="font-bold text-slate-800 text-sm mb-1">Facilities Accepting Each Vehicle Type</h3>
        <p className="text-xs text-slate-400 mb-4">
          Capacity isn&apos;t allocated per vehicle type in this system - shown is how many facilities accept each type, not a space-level breakdown.
        </p>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={vehicleCoverage} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
              <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} allowDecimals={false} />
              <YAxis type="category" dataKey="type" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} width={80} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} formatter={(v) => `${v} facilit${Number(v) === 1 ? 'y' : 'ies'}`} />
              <Bar dataKey="count" fill={COLOR_RESERVABLE} radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 6. Actionable Alerts */}
      {(nearFullFacilities.length > 0 || zeroWalkinFacilities.length > 0 || maintenanceFacilities.length > 0) && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500" /> Capacity Alerts</h3>
          {nearFullFacilities.length > 0 && (
            <AlertRow text={`${nearFullFacilities.length} facilit${nearFullFacilities.length === 1 ? 'y is' : 'ies are'} ≥90% reserved: ${nearFullFacilities.map((f) => f.name).join(', ')}`} tone="amber" />
          )}
          {zeroWalkinFacilities.length > 0 && (
            <AlertRow text={`${zeroWalkinFacilities.length} facilit${zeroWalkinFacilities.length === 1 ? 'y has' : 'ies have'} zero walk-in capacity: ${zeroWalkinFacilities.map((f) => f.name).join(', ')}`} tone="sky" />
          )}
          {maintenanceFacilities.length > 0 && (
            <AlertRow text={`${maintenanceFacilities.length} facilit${maintenanceFacilities.length === 1 ? 'y is' : 'ies are'} under maintenance: ${maintenanceFacilities.map((f) => f.name).join(', ')}`} tone="rose" />
          )}
        </div>
      )}

      {/* 4. Advanced Filters & Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by facility name or city..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="FULL">Full</option>
            <option value="CLOSED">Closed</option>
            <option value="MAINTENANCE">Maintenance</option>
          </select>
          <select value={vehicleTypeFilter} onChange={(e) => setVehicleTypeFilter(e.target.value)} className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
            <option value="">All Vehicle Types</option>
            {VEHICLE_TYPES.map((vt) => <option key={vt} value={vt}>{VEHICLE_TYPE_LABELS[vt]}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 cursor-pointer whitespace-nowrap">
            <input type="checkbox" checked={nearFullOnly} onChange={(e) => setNearFullOnly(e.target.checked)} className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
            ≥90% Reserved Only
          </label>
        </div>
      </div>

      {/* 2. Facility Capacity Breakdown */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 uppercase tracking-wider font-bold">
              <tr>
                <th className="px-6 py-4">Facility</th>
                <th className="px-6 py-4">Total</th>
                <th className="px-6 py-4">Reservable</th>
                <th className="px-6 py-4">Walk-in</th>
                <th className="px-6 py-4">Reservable Occupancy</th>
                <th className="px-6 py-4">Vehicle Types</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((f) => {
                const occPct = f.reservableCapacity > 0 ? Math.round((f.reservableOccupied / f.reservableCapacity) * 100) : 0;
                return (
                  <tr key={f.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{f.name}</div>
                      <div className="text-xs text-slate-400">{f.city}</div>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-700">{f.totalCapacity}</td>
                    <td className="px-6 py-4 font-semibold text-slate-700">{f.reservableCapacity}</td>
                    <td className="px-6 py-4 font-semibold text-slate-700">{f.walkinCapacity}</td>
                    <td className="px-6 py-4 min-w-[140px]">
                      <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                        <span>{f.reservableOccupied}/{f.reservableCapacity}</span>
                        <span className="font-bold">{occPct}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full ${occPct > 90 ? 'bg-rose-500' : occPct > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(occPct, 100)}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        {f.acceptedVehicleTypes.map((vt) => {
                          const Icon = VEHICLE_TYPE_ICONS[vt] ?? Car;
                          return <Icon key={vt} className="w-3.5 h-3.5 text-slate-400" aria-label={VEHICLE_TYPE_LABELS[vt] ?? vt} />;
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        f.operationalStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : f.operationalStatus === 'FULL' ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : f.operationalStatus === 'MAINTENANCE' ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}>{f.operationalStatus}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link href={`/admin/facilities/${f.id}`} className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700 text-xs font-semibold">
                        View Details <ChevronRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="px-6 py-10 text-center text-slate-400 text-sm">No facilities match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-slate-400">
        Zone/floor/individual-space breakdowns are available per facility via <span className="font-semibold">View Details → Manage Spaces</span>.
      </p>
    </div>
  );
}

function KpiCard({ title, value, icon: Icon, color, bg }: { title: string; value: string; icon: React.ElementType; color: string; bg: string }) {
  return (
    <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex items-center gap-3 hover:border-slate-300 transition-colors">
      <div className={`p-2.5 rounded-xl ${bg} ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xl font-extrabold text-slate-900 tracking-tight">{value}</p>
        <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">{title}</h3>
      </div>
    </div>
  );
}

function AlertRow({ text, tone }: { text: string; tone: 'amber' | 'sky' | 'rose' }) {
  const toneClass = tone === 'amber' ? 'bg-amber-50 border-amber-200 text-amber-800' : tone === 'sky' ? 'bg-sky-50 border-sky-200 text-sky-800' : 'bg-rose-50 border-rose-200 text-rose-800';
  return <div className={`text-xs font-medium px-3 py-2 rounded-lg border ${toneClass}`}>{text}</div>;
}
