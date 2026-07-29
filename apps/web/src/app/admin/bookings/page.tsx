"use client";

import { useEffect, useState } from 'react';
import { 
  CalendarCheck, Search, Filter, Plus, Clock, 
  MapPin, User, Car, AlertTriangle, 
  CheckCircle, XCircle, Power, Activity, RefreshCw
} from 'lucide-react';
import {
  listAdminBookings,
  adminOverrideBooking,
  Booking,
  BookingStatus,
} from '@/lib/bookings';

export default function BookingManagement() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const loadBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAdminBookings({
        q: searchTerm.trim() || undefined,
        status: (statusFilter as BookingStatus) || undefined,
        pageSize: 50,
      });
      setBookings(res.bookings);
      setTotalCount(res.total);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadBookings();
  };

  const handleOverride = async (id: string, action: 'CANCEL' | 'EXPIRE' | 'FORCE_COMPLETE' | 'RESET_HOLD') => {
    const notes = prompt(`Enter notes for override action (${action}):`) ?? undefined;
    try {
      await adminOverrideBooking(id, action, notes);
      await loadBookings();
    } catch (err: any) {
      alert(err.message ?? 'Override action failed');
    }
  };

  const activeCount = bookings.filter((b) => b.status === 'CHECKED_IN').length;
  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
  const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;
  const cancelledCount = bookings.filter((b) => b.status === 'CANCELLED').length;
  const expiredCount = bookings.filter((b) => b.status === 'EXPIRED' || b.status === 'NO_SHOW').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Booking Engine & Overrides</h1>
          <p className="text-slate-500 mt-1 text-sm">Monitor live reservations, state transitions, and administrative overrides.</p>
        </div>
        <button
          onClick={loadBookings}
          className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard title="Checked-In Sessions" value={activeCount.toString()} icon={Clock} color="text-emerald-500" bg="bg-emerald-50" />
        <KpiCard title="Confirmed Upcoming" value={confirmedCount.toString()} icon={CalendarCheck} color="text-blue-500" bg="bg-blue-50" />
        <KpiCard title="Completed" value={completedCount.toString()} icon={CheckCircle} color="text-indigo-500" bg="bg-indigo-50" />
        <KpiCard title="Cancelled" value={cancelledCount.toString()} icon={XCircle} color="text-amber-500" bg="bg-amber-50" />
        <KpiCard title="Expired / No-Show" value={expiredCount.toString()} icon={AlertTriangle} color="text-rose-500" bg="bg-rose-50" />
      </div>

      {/* Filters and Search */}
      <form onSubmit={handleSearchSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by Code, Driver Name, Phone, Plate, or Facility..." 
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium"
            >
              <option value="">All Statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CHECKED_IN">Checked In</option>
              <option value="COMPLETED">Completed</option>
              <option value="PENDING_PAYMENT">Pending Hold</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="EXPIRED">Expired</option>
              <option value="DISPUTED">Disputed</option>
            </select>
            <button type="submit" className="flex items-center justify-center px-4 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700">
              Filter
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      {/* Bookings Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 uppercase tracking-wider font-bold">
              <tr>
                <th className="px-6 py-4">Booking & Code</th>
                <th className="px-6 py-4">Driver & Vehicle</th>
                <th className="px-6 py-4">Facility & Schedule</th>
                <th className="px-6 py-4">Status & Cost</th>
                <th className="px-6 py-4 text-right">Admin Overrides</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400 text-sm">Loading reservations...</td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-500 text-sm">No bookings found matching your search.</td>
                </tr>
              ) : (
                bookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-emerald-700 font-mono">{booking.verificationCode}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">{booking.id.slice(0, 8)}...</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <User className="w-3.5 h-3.5 text-slate-400" /> {booking.driver?.name ?? 'Driver'}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 font-mono">
                          <Car className="w-3.5 h-3.5 text-slate-400" /> {booking.plateNumber} ({booking.vehicleType})
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800">
                          <MapPin className="w-3.5 h-3.5 text-blue-500" /> {booking.facility?.name ?? 'Facility'}
                        </div>
                        <div className="text-xs text-slate-500 font-mono">
                          {new Date(booking.scheduledArrival).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(booking.scheduledDeparture).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <StatusBadge status={booking.status} />
                        <div className="font-extrabold text-slate-900 text-sm">{booking.totalPrice} ETB</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOverride(booking.id, 'CANCEL')}
                          className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-[11px] rounded border border-rose-200"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleOverride(booking.id, 'FORCE_COMPLETE')}
                          className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-[11px] rounded border border-emerald-200"
                        >
                          Complete
                        </button>
                      </div>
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

function KpiCard({ title, value, icon: Icon, color, bg }: { title: string; value: string; icon: React.ElementType; color: string; bg: string }) {
  return (
    <div className="bg-white rounded-xl p-4 border border-slate-200 flex flex-col justify-between">
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-lg ${bg} ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        <h3 className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">{title}</h3>
      </div>
      <p className="text-2xl font-extrabold text-slate-900 tracking-tight pl-1">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: BookingStatus }) {
  let color = 'bg-slate-100 text-slate-700 border-slate-200';
  if (status === 'CHECKED_IN') color = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'CONFIRMED') color = 'bg-blue-50 text-blue-700 border-blue-200';
  if (status === 'COMPLETED') color = 'bg-indigo-50 text-indigo-700 border-indigo-200';
  if (status === 'CANCELLED') color = 'bg-slate-100 text-slate-600 border-slate-200';
  if (status === 'EXPIRED' || status === 'NO_SHOW') color = 'bg-rose-50 text-rose-700 border-rose-200';
  if (status === 'DISPUTED') color = 'bg-amber-50 text-amber-700 border-amber-200';

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${color}`}>
      {status}
    </span>
  );
}
