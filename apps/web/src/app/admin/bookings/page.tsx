"use client";

import { useEffect, useState } from 'react';
import {
  CalendarCheck, Search, Plus, Clock,
  MapPin, User, Car, AlertTriangle,
  CheckCircle, XCircle, RefreshCw, X, Loader2
} from 'lucide-react';
import {
  listAdminBookings,
  adminOverrideBooking,
  createBookingOnBehalf,
  Booking,
  BookingStatus,
  AdminOverrideAction,
} from '@/lib/bookings';
import { listAdminFacilities, Facility } from '@/lib/facilities';
import { apiFetch, ApiError } from '@/lib/api';

interface DriverOption {
  id: string;
  name: string;
  email: string;
}

export default function BookingManagement() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showCreate, setShowCreate] = useState(false);
  const [viewing, setViewing] = useState<Booking | null>(null);

  const loadBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAdminBookings({
        search: searchTerm.trim() || undefined,
        status: (statusFilter as BookingStatus) || undefined,
      });
      setBookings(res.bookings);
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

  const handleOverride = async (id: string, action: AdminOverrideAction) => {
    const reason = prompt(`Reason for this override (${action}) - min 5 characters:`);
    if (!reason || reason.trim().length < 5) {
      if (reason !== null) alert('A reason of at least 5 characters is required.');
      return;
    }
    try {
      await adminOverrideBooking(id, action, reason.trim());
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
        <div className="flex gap-2">
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Create on Behalf
          </button>
          <button
            onClick={loadBookings}
            className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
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
              placeholder="Search by booking number, numeric code, or driver name..."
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
              <option value="NO_SHOW">No-Show</option>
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
                  <tr key={booking.id} onClick={() => setViewing(booking)} className="hover:bg-slate-50/80 transition-colors cursor-pointer">
                    <td className="px-6 py-4">
                      <div className="font-bold text-emerald-700 font-mono">{booking.numericCode ?? booking.bookingNumber}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">{booking.id.slice(0, 8)}...</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <User className="w-3.5 h-3.5 text-slate-400" /> {booking.driver?.name ?? 'Driver'}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 font-mono">
                          <Car className="w-3.5 h-3.5 text-slate-400" /> {booking.vehicle?.plateNumber ?? '—'} ({booking.vehicle?.vehicleType ?? '—'})
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800">
                          <MapPin className="w-3.5 h-3.5 text-blue-500" /> {booking.facility?.name ?? 'Facility'}
                        </div>
                        <div className="text-xs text-slate-500 font-mono">
                          {new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(booking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <StatusBadge status={booking.status} />
                        <div className="font-extrabold text-slate-900 text-sm">{booking.total} ETB</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {(booking.status === 'PENDING_PAYMENT' || booking.status === 'CONFIRMED') && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleOverride(booking.id, 'CANCEL'); }}
                            className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-[11px] rounded border border-rose-200"
                          >
                            Cancel
                          </button>
                        )}
                        {booking.status === 'PENDING_PAYMENT' && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleOverride(booking.id, 'FORCE_CONFIRM'); }}
                            className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-[11px] rounded border border-emerald-200"
                          >
                            Force Confirm
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <CreateOnBehalfModal
          onClose={() => setShowCreate(false)}
          onCreated={async () => {
            setShowCreate(false);
            await loadBookings();
          }}
        />
      )}

      {viewing && <BookingDetailModal booking={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

function CreateOnBehalfModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [facRes, userRes] = await Promise.all([
          listAdminFacilities('APPROVED'),
          apiFetch<{ users: DriverOption[] }>('/admin/users?role=DRIVER&pageSize=100'),
        ]);
        setFacilities(facRes.facilities);
        setDrivers(userRes.users);
      } catch (e) {
        setErr(e instanceof ApiError ? e.message : 'Failed to load facilities/drivers');
      }
    })();
  }, []);

  async function handleCreate() {
    if (!facilityId || !driverId || !vehicleId || !startTime || !endTime) {
      setErr('All fields are required.');
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      await createBookingOnBehalf({
        facilityId,
        driverId,
        vehicleId,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
      });
      onCreated();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to create booking');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-lg">Create Booking on Behalf</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          {err && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-lg">{err}</div>}

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Facility</label>
            <select value={facilityId} onChange={(e) => setFacilityId(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm">
              <option value="">Select facility…</option>
              {facilities.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.city})</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Driver</label>
            <select value={driverId} onChange={(e) => setDriverId(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm">
              <option value="">Select driver…</option>
              {drivers.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.email})</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Vehicle ID</label>
            <input
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              placeholder="UUID of one of the driver's saved vehicles"
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              There is no admin lookup for a driver&apos;s vehicles yet — get the vehicle UUID from the driver or the database.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase">Start Time</label>
              <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase">End Time</label>
              <input type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 p-5 border-t border-slate-100">
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
          <button onClick={handleCreate} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg flex items-center gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Create Booking
          </button>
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

function BookingDetailModal({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const timeline: Array<{ label: string; value?: string | null }> = [
    { label: 'Created', value: booking.createdAt },
    { label: 'Confirmed', value: booking.confirmedAt },
    { label: 'Checked In', value: booking.checkedInAt },
    { label: 'Checked Out', value: booking.checkedOutAt },
    { label: 'Cancelled', value: booking.cancelledAt },
    { label: 'No-Show Detected', value: booking.noShowAt },
  ].filter((t) => t.value);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-slate-900 text-lg font-mono">{booking.numericCode ?? booking.bookingNumber}</h2>
            <p className="text-xs text-slate-400">{booking.bookingNumber}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-5">
          <StatusBadge status={booking.status} />

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">Driver</p>
              <p className="font-semibold text-slate-800 flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-slate-400" /> {booking.driver?.name ?? '—'}</p>
              {booking.driver?.phone && <p className="text-xs text-slate-500">{booking.driver.phone}</p>}
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">Vehicle</p>
              <p className="font-semibold text-slate-800 flex items-center gap-1.5"><Car className="w-3.5 h-3.5 text-slate-400" /> {booking.vehicle?.plateNumber ?? '—'}</p>
              <p className="text-xs text-slate-500">{booking.vehicle?.vehicleType ?? '—'}</p>
            </div>
            <div className="col-span-2">
              <p className="text-[11px] font-bold text-slate-400 uppercase">Facility</p>
              <p className="font-semibold text-slate-800 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {booking.facility?.name ?? '—'}</p>
              <p className="text-xs text-slate-500">{[booking.facility?.address, booking.facility?.city].filter(Boolean).join(', ')}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">Start</p>
              <p className="font-semibold text-slate-800">{new Date(booking.startTime).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">End</p>
              <p className="font-semibold text-slate-800">{new Date(booking.endTime).toLocaleString()}</p>
            </div>
          </div>

          {booking.cancellationReason && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-lg">
              <span className="font-bold">Cancellation reason:</span> {booking.cancellationReason}
              {booking.cancelledByRole && <span className="block mt-0.5 opacity-80">Cancelled by {booking.cancelledByRole}</span>}
            </div>
          )}

          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Pricing Breakdown</p>
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-xs space-y-1.5">
              <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="font-mono text-slate-700">{booking.subtotal} ETB</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Service Fee</span><span className="font-mono text-slate-700">{booking.serviceFee} ETB</span></div>
              {parseFloat(booking.bookingFee) > 0 && (
                <div className="flex justify-between"><span className="text-slate-500">Booking Fee</span><span className="font-mono text-slate-700">{booking.bookingFee} ETB</span></div>
              )}
              {parseFloat(booking.deposit) > 0 && (
                <div className="flex justify-between"><span className="text-slate-500">Deposit</span><span className="font-mono text-slate-700">{booking.deposit} ETB</span></div>
              )}
              <div className="flex justify-between pt-1.5 border-t border-slate-200 font-bold"><span className="text-slate-700">Total</span><span className="font-mono text-emerald-700">{booking.total} ETB</span></div>
            </div>
          </div>

          {timeline.length > 0 && (
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Timeline</p>
              <div className="space-y-1.5">
                {timeline.map((t) => (
                  <div key={t.label} className="flex justify-between text-xs">
                    <span className="text-slate-500">{t.label}</span>
                    <span className="font-mono text-slate-700">{new Date(t.value!).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
