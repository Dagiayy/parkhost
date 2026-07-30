"use client";

import { useEffect, useState } from 'react';
import { 
  ListOrdered, Search, MapPin, Car, 
  CheckCircle, Clock, RefreshCw, User
} from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { listFacilityBookings, cancelBooking, Booking, BookingStatus } from '@/lib/bookings';

export default function BookingsPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'upcoming'>('all');

  useEffect(() => {
    (async () => {
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) {
          setSelectedFacilityId(res.facilities[0].id);
        }
      } catch (err) {
        console.error('Failed loading facilities', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const loadFacilityBookings = async (facilityId: string) => {
    if (!facilityId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await listFacilityBookings(facilityId);
      setBookings(res.bookings);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load facility bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedFacilityId) {
      loadFacilityBookings(selectedFacilityId);
    }
  }, [selectedFacilityId]);

  const handleCancel = async (id: string) => {
    const reason = prompt('Enter cancellation reason:') ?? undefined;
    try {
      await cancelBooking(id, reason);
      await loadFacilityBookings(selectedFacilityId);
    } catch (err: any) {
      alert(err.message ?? 'Failed to cancel booking');
    }
  };

  const filtered = bookings.filter((b) => {
    if (activeTab === 'active') return b.status === 'CHECKED_IN';
    if (activeTab === 'upcoming') return b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT';
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <ListOrdered className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Facility Bookings & Reservations</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Monitor real-time reservations, verification codes, and active parking sessions.
          </p>
        </div>
        <button
          onClick={() => loadFacilityBookings(selectedFacilityId)}
          className="relative z-10 mt-4 md:mt-0 flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg transition-colors border border-emerald-400 text-sm"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Facility Selector */}
      {facilities.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
          <label className="text-sm font-bold text-slate-700">Select Facility:</label>
          <select
            value={selectedFacilityId}
            onChange={(e) => setSelectedFacilityId(e.target.value)}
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

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {/* Tabs */}
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex gap-2">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              activeTab === 'all' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            All Reservations ({bookings.length})
          </button>
          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              activeTab === 'active' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            Checked In ({bookings.filter((b) => b.status === 'CHECKED_IN').length})
          </button>
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              activeTab === 'upcoming' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            Upcoming ({bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT').length})
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b border-slate-100 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <th className="p-4 pl-6">Code & ID</th>
                <th className="p-4">Driver & Vehicle</th>
                <th className="p-4">Schedule</th>
                <th className="p-4">Status & Cost</th>
                <th className="p-4 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400">Loading facility bookings...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400 font-medium">No bookings found in this category.</td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 pl-6">
                      <div className="font-mono font-bold text-emerald-700">{b.numericCode ?? b.bookingNumber}</div>
                      <div className="text-xs text-slate-400 font-mono">{b.id.slice(0, 8)}...</div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400" /> {b.driver?.name ?? 'Driver'}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 font-mono mt-0.5">
                        <Car className="w-3.5 h-3.5 text-slate-400" /> {b.vehicle?.plateNumber ?? '—'} ({b.vehicle?.vehicleType ?? '—'})
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="text-xs font-mono text-slate-700">
                        {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase border bg-slate-100 text-slate-700">
                        {b.status}
                      </span>
                      <div className="font-bold text-slate-900 mt-1">{b.total} ETB</div>
                    </td>
                    <td className="p-4 pr-6 text-right">
                      {(b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && (
                        <button
                          onClick={() => handleCancel(b.id)}
                          className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded border border-rose-200"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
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
