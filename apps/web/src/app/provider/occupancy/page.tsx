"use client";

import { useEffect, useState } from 'react';
import { Activity, Car, AlertTriangle, Navigation, RefreshCw } from 'lucide-react';
import { listMyFacilities, Facility, updateOperationalStatus } from '@/lib/facilities';
import { listFacilityBookings, Booking } from '@/lib/bookings';

export default function LiveOccupancy() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const facRes = await listMyFacilities().catch(() => ({ facilities: [] }));
      setFacilities(facRes.facilities);
      let facilityId = selectedFacilityId;
      if (facRes.facilities.length > 0) {
        const fac = facRes.facilities.find((f) => f.id === selectedFacilityId) ?? facRes.facilities[0];
        facilityId = fac.id;
        setSelectedFacilityId(fac.id);
        setSelectedFacility(fac);
      }
      if (facilityId) {
        const bookRes = await listFacilityBookings(facilityId).catch(() => ({ bookings: [] }));
        setBookings(bookRes.bookings);
      } else {
        setBookings([]);
      }
    } catch (err: any) {
      setError(err.message ?? 'Failed to load live occupancy');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleFull = async () => {
    if (!selectedFacility) return;
    const newStatus = selectedFacility.operationalStatus === 'ACTIVE' ? 'FULL' : 'ACTIVE';
    try {
      await updateOperationalStatus(selectedFacility.id, newStatus);
      await loadData();
    } catch (err: any) {
      alert(err.message ?? 'Status update failed');
    }
  };

  const activeSessions = bookings.filter((b) => b.facilityId === selectedFacilityId && b.status === 'CHECKED_IN');
  const upcomingArrivals = bookings.filter((b) => b.facilityId === selectedFacilityId && b.status === 'CONFIRMED');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Activity className="w-48 h-48" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">Live Occupancy & Capacity</h1>
            <p className="text-emerald-100/80 text-lg">
              Monitor active parking sessions and manage live facility capacity.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleToggleFull}
              className="flex items-center px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow-lg transition-colors border border-rose-400 text-sm"
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              {selectedFacility?.operationalStatus === 'ACTIVE' ? 'MARK FACILITY FULL' : 'RESTORE ACTIVE STATUS'}
            </button>
            <button
              onClick={loadData}
              className="flex items-center px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/20 transition-colors text-sm"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Facility Selector */}
      {facilities.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
          <label className="text-sm font-bold text-slate-700">Facility:</label>
          <select
            value={selectedFacilityId}
            onChange={(e) => {
              setSelectedFacilityId(e.target.value);
              const fac = facilities.find((f) => f.id === e.target.value) ?? null;
              setSelectedFacility(fac);
            }}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.city})
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      {/* Capacity Dashboard */}
      {selectedFacility && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <DashboardCard title="Total Capacity" value={selectedFacility.totalCapacity} color="blue" />
          <DashboardCard title="Reservable Spots" value={selectedFacility.reservableCapacity} color="indigo" />
          <DashboardCard title="Walk-In Spots" value={selectedFacility.walkinCapacity} color="cyan" />
          <DashboardCard title="Operational Status" value={selectedFacility.operationalStatus} color="emerald" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Active Sessions */}
        <div className="lg:col-span-3 space-y-4">
          <h2 className="text-xl font-bold text-slate-900 flex items-center">
            <Car className="w-6 h-6 mr-2 text-emerald-600" /> Active Checked-In Sessions ({activeSessions.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeSessions.length === 0 ? (
              <div className="col-span-2 bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
                No active checked-in sessions for this facility.
              </div>
            ) : (
              activeSessions.map((session) => (
                <div key={session.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-3">
                  <div className="flex justify-between items-center border-b pb-2">
                    <span className="text-xs font-mono font-bold text-slate-500">{session.numericCode ?? session.bookingNumber}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                      CHECKED IN
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <div>
                      <p className="text-xs text-slate-400">Driver ID</p>
                      <p className="font-bold text-slate-900">{session.driverId.slice(0, 8)}...</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Plate Number</p>
                      <p className="font-mono font-bold text-slate-900">{session.vehicle?.plateNumber ?? 'N/A'}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sidebar: Upcoming Arrivals */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900 flex items-center">
            <Navigation className="w-6 h-6 mr-2 text-emerald-600" /> Upcoming ({upcomingArrivals.length})
          </h2>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
            {upcomingArrivals.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No upcoming arrivals.</p>
            ) : (
              upcomingArrivals.map((arr) => (
                <div key={arr.id} className="p-3 bg-slate-50 rounded-xl space-y-1 text-xs">
                  <div className="flex justify-between font-mono font-bold text-slate-800">
                    <span>{arr.numericCode ?? arr.bookingNumber}</span>
                    <span className="text-emerald-600">{new Date(arr.startTime).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-slate-500 font-mono">Plate: {arr.vehicle?.plateNumber ?? 'N/A'}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardCard({ title, value, color }: { title: string, value: string | number, color: string }) {
  return (
    <div className="p-4 rounded-xl border bg-white border-slate-200 shadow-sm">
      <h3 className="text-xs font-bold uppercase tracking-wider mb-1 text-slate-500">{title}</h3>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
