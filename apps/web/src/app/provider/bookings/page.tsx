"use client";

import { useEffect, useState } from 'react';
import {
  ListOrdered, Search, MapPin, Car,
  CheckCircle, Clock, RefreshCw, User, X, Hash, CreditCard, Calendar,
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
  const [selected, setSelected] = useState<Booking | null>(null);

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
                  <tr key={b.id} onClick={() => setSelected(b)} className="hover:bg-slate-50/50 transition-colors cursor-pointer">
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
                          onClick={(e) => { e.stopPropagation(); handleCancel(b.id); }}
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

      {selected && (
        <BookingDetailModal
          booking={selected}
          onClose={() => setSelected(null)}
          onCancel={selected.status === 'CONFIRMED' || selected.status === 'PENDING_PAYMENT' ? () => { setSelected(null); handleCancel(selected.id); } : undefined}
        />
      )}
    </div>
  );
}

function BookingDetailModal({ booking, onClose, onCancel }: { booking: Booking; onClose: () => void; onCancel?: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
          <div>
            <h2 className="font-bold text-slate-900 text-lg font-mono">{booking.numericCode ?? booking.bookingNumber}</h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{booking.id}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase border bg-slate-100 text-slate-700">{booking.status}</span>
            <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase border bg-slate-50 text-slate-500">{booking.bookingType}</span>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> Driver & Vehicle</h3>
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-sm space-y-1">
              <p><span className="font-bold text-slate-800">{booking.driver?.name ?? 'Driver'}</span> {booking.driver?.phone && <span className="text-slate-400">· {booking.driver.phone}</span>}</p>
              <p className="text-slate-500 font-mono text-xs flex items-center gap-1"><Car className="w-3 h-3" /> {booking.vehicle?.plateNumber ?? '—'} ({booking.vehicle?.vehicleType ?? '—'})</p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Schedule</h3>
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-sm space-y-1">
              <DetailRow label="Start" value={new Date(booking.startTime).toLocaleString()} />
              <DetailRow label="End" value={new Date(booking.endTime).toLocaleString()} />
              <DetailRow label="Duration" value={`${booking.durationMinutes} min`} />
              <DetailRow label="Grace period" value={`${booking.gracePeriodMinutes} min`} />
              {booking.checkedInAt && <DetailRow label="Checked in" value={new Date(booking.checkedInAt).toLocaleString()} />}
              {booking.checkedOutAt && <DetailRow label="Checked out" value={new Date(booking.checkedOutAt).toLocaleString()} />}
              {booking.cancelledAt && <DetailRow label="Cancelled" value={`${new Date(booking.cancelledAt).toLocaleString()} (${booking.cancelledByRole ?? '—'})`} />}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5" /> Charges</h3>
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-sm space-y-1">
              <DetailRow label="Subtotal" value={`${booking.subtotal} ETB`} />
              <DetailRow label="Service fee" value={`${booking.serviceFee} ETB`} />
              <DetailRow label="Booking fee" value={`${booking.bookingFee} ETB`} />
              <DetailRow label="Deposit" value={`${booking.deposit} ETB`} />
              {booking.cancellationFee && <DetailRow label="Cancellation fee" value={`${booking.cancellationFee} ETB`} />}
              <div className="pt-1.5 mt-1.5 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                <span>Total</span><span>{booking.total} ETB</span>
              </div>
            </div>
          </div>

          {booking.cancellationReason && (
            <div className="bg-rose-50 border border-rose-100 rounded-lg p-3 text-sm text-rose-700">
              <span className="font-bold">Cancellation reason: </span>{booking.cancellationReason}
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Hash className="w-3.5 h-3.5" /> Codes</h3>
            <div className="flex gap-2">
              {booking.numericCode && <span className="px-3 py-1.5 bg-slate-100 rounded-lg font-mono text-sm font-bold text-slate-700">{booking.numericCode}</span>}
              {!booking.numericCode && !booking.qrCode && <span className="text-xs text-slate-400">Not generated yet (booking not confirmed).</span>}
            </div>
          </div>

          {onCancel && (
            <button onClick={onCancel} className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl border border-rose-200 transition-colors text-sm">
              Cancel This Booking
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-slate-800">{value}</span>
    </div>
  );
}
