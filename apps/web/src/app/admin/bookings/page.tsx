"use client";

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CalendarCheck, Search, Plus, Clock,
  MapPin, User, Car, AlertTriangle, Phone, Mail, CreditCard,
  CheckCircle, XCircle, RefreshCw, X, Loader2, LogIn, LogOut, Ban,
  ShieldAlert, ReceiptText, AlertOctagon,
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
import { checkInByCode, checkOutSession } from '@/lib/sessions';
import { listIncidents, Incident } from '@/lib/incidents';
import { listRefundRequests, createRefundRequest, approveRefundRequest, rejectRefundRequest, RefundRequest } from '@/lib/payments';
import { apiFetch, ApiError } from '@/lib/api';

interface DriverOption {
  id: string;
  name: string;
  email: string;
}

const PAGE_SIZE = 20;

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function BookingManagementInner() {
  const searchParams = useSearchParams();
  const defaultRange = searchParams.get('range') === '30d';

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // ?search= deep-link (e.g. from the dispute detail page's "View Booking" link) -
  // pre-fills the search box the same way ?range=30d pre-fills the date filter above.
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') ?? '');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [dateFrom, setDateFrom] = useState(defaultRange ? daysAgoIso(30).slice(0, 10) : '');
  const [dateTo, setDateTo] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [viewing, setViewing] = useState<Booking | null>(null);
  const [actingOn, setActingOn] = useState<string | null>(null);

  const loadBookings = async (p: number = page) => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAdminBookings({
        search: searchTerm.trim() || undefined,
        status: (statusFilter as BookingStatus) || undefined,
        dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
        dateTo: dateTo ? new Date(dateTo).toISOString() : undefined,
        page: p,
        pageSize: PAGE_SIZE,
      });
      setBookings(res.bookings);
      setTotal(res.total);
      setPage(res.page);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, dateFrom, dateTo]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadBookings(1);
  };

  const handleOverride = async (id: string, action: AdminOverrideAction, times?: { newStartTime: string; newEndTime: string }) => {
    const reason = prompt(`Reason for this override (${action}) - min 5 characters:`);
    if (!reason || reason.trim().length < 5) {
      if (reason !== null) alert('A reason of at least 5 characters is required.');
      return;
    }
    setActingOn(id);
    try {
      await adminOverrideBooking(id, action, reason.trim(), times);
      await loadBookings();
      setViewing(null);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Override action failed');
    } finally {
      setActingOn(null);
    }
  };

  const handleCheckIn = async (booking: Booking) => {
    if (!booking.numericCode && !booking.qrCode) {
      alert('This booking has no check-in code yet.');
      return;
    }
    setActingOn(booking.id);
    try {
      await checkInByCode((booking.numericCode ?? booking.qrCode)!, booking.facilityId);
      await loadBookings();
      setViewing(null);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Check-in failed');
    } finally {
      setActingOn(null);
    }
  };

  const handleCheckOut = async (booking: Booking) => {
    if (!booking.session?.id) {
      alert('No active parking session found for this booking.');
      return;
    }
    setActingOn(booking.id);
    try {
      await checkOutSession(booking.session.id);
      await loadBookings();
      setViewing(null);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Check-out failed');
    } finally {
      setActingOn(null);
    }
  };

  const activeCount = bookings.filter((b) => b.status === 'CHECKED_IN').length;
  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
  const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;
  const cancelledCount = bookings.filter((b) => b.status === 'CANCELLED').length;
  const expiredCount = bookings.filter((b) => b.status === 'EXPIRED' || b.status === 'NO_SHOW').length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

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
            onClick={() => loadBookings()}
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
          <div className="flex flex-wrap gap-2">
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
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="border border-slate-200 rounded-lg px-2 py-2 text-xs bg-slate-50" />
              <span>–</span>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="border border-slate-200 rounded-lg px-2 py-2 text-xs bg-slate-50" />
            </div>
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
                <th className="px-6 py-4">Code & ID</th>
                <th className="px-6 py-4">Driver & Vehicle</th>
                <th className="px-6 py-4">Schedule</th>
                <th className="px-6 py-4">Status & Cost</th>
                <th className="px-6 py-4 text-right">Actions</th>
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
                bookings.map((booking) => {
                  const latestPayment = booking.payments?.[0];
                  const durationH = Math.floor(booking.durationMinutes / 60);
                  const durationM = booking.durationMinutes % 60;
                  return (
                    <tr key={booking.id} onClick={() => setViewing(booking)} className="hover:bg-slate-50/80 transition-colors cursor-pointer">
                      <td className="px-6 py-4">
                        <div className="font-bold text-emerald-700 font-mono">{booking.numericCode ?? booking.bookingNumber}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{booking.id.slice(0, 8)}...</div>
                        <div className="text-[10px] text-slate-400 mt-0.5 uppercase font-bold">{booking.bookingType}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900">
                            <User className="w-3.5 h-3.5 text-slate-400" /> {booking.driver?.name ?? 'Driver'}
                          </div>
                          {booking.driver?.phone && (
                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                              <Phone className="w-3.5 h-3.5 text-slate-400" /> {booking.driver.phone}
                            </div>
                          )}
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
                            {new Date(booking.startTime).toLocaleDateString()} {new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(booking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          <div className="text-[10px] text-slate-400">{durationH}h {durationM}m</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <StatusBadge status={booking.status} />
                          <div className="font-extrabold text-slate-900 text-sm">{booking.total} ETB</div>
                          {latestPayment && <PaymentBadge status={latestPayment.status} method={latestPayment.method} />}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {booking.status === 'CONFIRMED' && (
                            <button
                              disabled={actingOn === booking.id}
                              onClick={(e) => { e.stopPropagation(); handleCheckIn(booking); }}
                              className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-[11px] rounded border border-emerald-200 disabled:opacity-50"
                            >
                              Mark Arrived
                            </button>
                          )}
                          {booking.status === 'CHECKED_IN' && (
                            <button
                              disabled={actingOn === booking.id}
                              onClick={(e) => { e.stopPropagation(); handleCheckOut(booking); }}
                              className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold text-[11px] rounded border border-indigo-200 disabled:opacity-50"
                            >
                              End Session
                            </button>
                          )}
                          {(booking.status === 'PENDING_PAYMENT' || booking.status === 'CONFIRMED') && (
                            <button
                              disabled={actingOn === booking.id}
                              onClick={(e) => { e.stopPropagation(); handleOverride(booking.id, 'CANCEL'); }}
                              className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-[11px] rounded border border-rose-200 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          )}
                          {booking.status === 'PENDING_PAYMENT' && (
                            <button
                              disabled={actingOn === booking.id}
                              onClick={(e) => { e.stopPropagation(); handleOverride(booking.id, 'FORCE_CONFIRM'); }}
                              className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-[11px] rounded border border-blue-200 disabled:opacity-50"
                            >
                              Force Confirm
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-sm">
          <span className="text-slate-500 font-medium">
            Showing {bookings.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1} to {(page - 1) * PAGE_SIZE + bookings.length} of {total} bookings
          </span>
          <div className="flex gap-1">
            <button disabled={page <= 1} onClick={() => loadBookings(page - 1)} className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium disabled:text-slate-300 disabled:cursor-not-allowed disabled:hover:bg-white">
              Previous
            </button>
            <button disabled={page >= totalPages} onClick={() => loadBookings(page + 1)} className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium disabled:text-slate-300 disabled:cursor-not-allowed disabled:hover:bg-white">
              Next
            </button>
          </div>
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

      {viewing && (
        <BookingDetailModal
          booking={viewing}
          busy={actingOn === viewing.id}
          onClose={() => setViewing(null)}
          onOverride={handleOverride}
          onCheckIn={handleCheckIn}
          onCheckOut={handleCheckOut}
        />
      )}
    </div>
  );
}

export default function BookingManagement() {
  return (
    <Suspense fallback={null}>
      <BookingManagementInner />
    </Suspense>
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

function PaymentBadge({ status, method }: { status: string; method: string }) {
  const color =
    status === 'SUCCESSFUL' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : status === 'FAILED' ? 'bg-rose-50 text-rose-700 border-rose-200'
    : status === 'REFUNDED' ? 'bg-slate-100 text-slate-600 border-slate-200'
    : 'bg-amber-50 text-amber-700 border-amber-200';
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${color}`}>
      {status} · {method}
    </span>
  );
}

/** Rule #5: 15-30 min arrival grace period. Real-time, computed from startTime/gracePeriodMinutes - never a stored field. */
function graceStatus(booking: Booking): string {
  if (booking.checkedInAt) return `Checked in ${new Date(booking.checkedInAt).toLocaleString()}`;
  if (booking.noShowAt) return `No-show recorded ${new Date(booking.noShowAt).toLocaleString()}`;
  if (booking.status !== 'CONFIRMED') return 'Not applicable';
  const start = new Date(booking.startTime).getTime();
  const deadline = start + booking.gracePeriodMinutes * 60 * 1000;
  const now = Date.now();
  if (now < start) return 'Upcoming - not yet arrived';
  if (now <= deadline) return `Within grace period (until ${new Date(deadline).toLocaleTimeString()})`;
  return 'Grace period expired - eligible for no-show';
}

/**
 * Mirrors the exact button conditions above - kept as one source of truth so the
 * empty-state message and the button list can never silently drift out of sync.
 */
function hasAnyOverrideAction(booking: Booking): boolean {
  if (booking.status === 'CONFIRMED' || booking.status === 'CHECKED_IN' || booking.status === 'PENDING_PAYMENT') return true;
  return false;
}

/**
 * Per bookingStateMachine.ts's ALLOWED_TRANSITIONS: a terminal-ish status here
 * (COMPLETED/CANCELLED/EXPIRED/NO_SHOW/DISPUTED/REFUNDED) only has DISPUTED or REFUNDED
 * as a legal next state, and both of those are side effects of other real actions
 * (filing an incident against this booking, or approving its refund above) rather than a
 * direct status-override button - there's deliberately no "force back to CONFIRMED" path
 * for a NO_SHOW/EXPIRED booking.
 */
function noActionsReason(booking: Booking): string {
  switch (booking.status) {
    case 'COMPLETED':
      return 'This booking has completed its lifecycle. If a refund is owed, use the Payment section above; a dispute can still be filed against it.';
    case 'CANCELLED':
      return 'This booking is cancelled - a terminal state. It can still be disputed if the cancellation itself is contested.';
    case 'EXPIRED':
      return 'This hold expired before payment completed - a terminal state with no further transitions.';
    case 'NO_SHOW':
      return 'This booking is recorded as a no-show - a terminal state. There is no "undo" by design; if this was recorded in error, it must be resolved through a filed dispute, not a direct status override.';
    case 'DISPUTED':
      return 'This booking is under dispute. Resolve it via the linked incident below, or approve/reject its refund above - both are real status-changing actions on a DISPUTED booking, just not through this button row.';
    case 'REFUNDED':
      return 'This booking has been refunded - a terminal state with no further transitions.';
    default:
      return 'No administrative actions are available for this booking right now.';
  }
}

function BookingDetailModal({
  booking, busy, onClose, onOverride, onCheckIn, onCheckOut,
}: {
  booking: Booking;
  busy: boolean;
  onClose: () => void;
  onOverride: (id: string, action: AdminOverrideAction, times?: { newStartTime: string; newEndTime: string }) => void;
  onCheckIn: (booking: Booking) => void;
  onCheckOut: (booking: Booking) => void;
}) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [loadingExtra, setLoadingExtra] = useState(true);
  const [showModifyTimes, setShowModifyTimes] = useState(false);
  const [newStartTime, setNewStartTime] = useState('');
  const [newEndTime, setNewEndTime] = useState('');
  const [refundBusy, setRefundBusy] = useState(false);
  const [refundError, setRefundError] = useState<string | null>(null);

  const latestPayment = booking.payments?.[0];

  useEffect(() => {
    (async () => {
      setLoadingExtra(true);
      try {
        const [incRes, refundList] = await Promise.all([
          listIncidents({ linkedBookingId: booking.id, pageSize: 20 }),
          latestPayment ? listRefundRequests() : Promise.resolve([]),
        ]);
        setIncidents(incRes.incidents);
        setRefunds(latestPayment ? refundList.filter((r) => r.paymentId === latestPayment.id) : []);
      } catch {
        // Non-fatal - the rest of the modal still works without incidents/refunds.
      } finally {
        setLoadingExtra(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking.id]);

  async function handleRequestRefund() {
    if (!latestPayment) return;
    const amountStr = prompt(`Refund amount (ETB, max ${latestPayment.amount}):`, latestPayment.amount);
    if (!amountStr) return;
    const amount = Number(amountStr);
    if (!Number.isFinite(amount) || amount <= 0) {
      setRefundError('Enter a valid positive amount.');
      return;
    }
    const reason = prompt('Refund reason:');
    if (!reason || reason.trim().length < 3) {
      setRefundError('A refund reason is required.');
      return;
    }
    setRefundBusy(true);
    setRefundError(null);
    try {
      const result = await createRefundRequest(latestPayment.id, amount, reason.trim());
      setRefunds((prev) => [...prev, result.refundRequest]);
    } catch (err) {
      setRefundError(err instanceof ApiError ? err.message : 'Failed to request refund');
    } finally {
      setRefundBusy(false);
    }
  }

  async function handleApproveRefund(id: string) {
    setRefundBusy(true);
    setRefundError(null);
    try {
      const updated = await approveRefundRequest(id);
      setRefunds((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } catch (err) {
      setRefundError(err instanceof ApiError ? err.message : 'Failed to approve refund');
    } finally {
      setRefundBusy(false);
    }
  }

  async function handleRejectRefund(id: string) {
    const reason = prompt('Rejection reason:');
    if (!reason) return;
    setRefundBusy(true);
    setRefundError(null);
    try {
      const updated = await rejectRefundRequest(id, reason);
      setRefunds((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } catch (err) {
      setRefundError(err instanceof ApiError ? err.message : 'Failed to reject refund');
    } finally {
      setRefundBusy(false);
    }
  }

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
              {booking.driver?.phone && (
                <a href={`tel:${booking.driver.phone}`} onClick={(e) => e.stopPropagation()} className="text-xs text-emerald-600 hover:underline flex items-center gap-1 mt-0.5">
                  <Phone className="w-3 h-3" /> {booking.driver.phone}
                </a>
              )}
              {booking.driver?.email && (
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Mail className="w-3 h-3" /> {booking.driver.email}</p>
              )}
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
              <p className="text-[11px] font-bold text-slate-400 uppercase">Scheduled Arrival</p>
              <p className="font-semibold text-slate-800">{new Date(booking.startTime).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">Scheduled Departure</p>
              <p className="font-semibold text-slate-800">{new Date(booking.endTime).toLocaleString()}</p>
            </div>
            <div className="col-span-2">
              <p className="text-[11px] font-bold text-slate-400 uppercase flex items-center gap-1"><ShieldAlert className="w-3 h-3" /> Grace Period Status</p>
              <p className="font-semibold text-slate-800 text-xs">{graceStatus(booking)}</p>
            </div>
          </div>

          {booking.cancellationReason && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-lg">
              <span className="font-bold">Cancellation reason:</span> {booking.cancellationReason}
              {booking.cancelledByRole && <span className="block mt-0.5 opacity-80">Cancelled by {booking.cancelledByRole}</span>}
            </div>
          )}

          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><ReceiptText className="w-3 h-3" /> Pricing Breakdown</p>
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

          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><CreditCard className="w-3 h-3" /> Payment</p>
            {latestPayment ? (
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-xs space-y-1">
                <div className="flex justify-between"><span className="text-slate-500">Method</span><span className="font-semibold text-slate-700">{latestPayment.method}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Status</span><PaymentBadge status={latestPayment.status} method="" /></div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">No payment recorded yet.</p>
            )}
            {refundError && <p className="text-xs text-rose-600 mt-1.5">{refundError}</p>}
            {refunds.map((r) => (
              <div key={r.id} className="mt-2 bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-xs space-y-1">
                <div className="flex justify-between"><span className="font-semibold text-amber-800">Refund {r.amount} ETB</span><span className="font-bold uppercase text-[10px]">{r.status}</span></div>
                <p className="text-amber-700">{r.reason}</p>
                {r.status === 'PENDING' && (
                  <div className="flex gap-2 pt-1">
                    <button disabled={refundBusy} onClick={() => handleApproveRefund(r.id)} className="px-2 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold disabled:opacity-50">Approve</button>
                    <button disabled={refundBusy} onClick={() => handleRejectRefund(r.id)} className="px-2 py-1 bg-rose-100 text-rose-700 rounded text-[10px] font-bold disabled:opacity-50">Reject</button>
                  </div>
                )}
              </div>
            ))}
            {latestPayment?.status === 'SUCCESSFUL' && refunds.every((r) => r.status === 'REJECTED') && (
              <button disabled={refundBusy} onClick={handleRequestRefund} className="mt-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold disabled:opacity-50">
                Request Refund
              </button>
            )}
          </div>

          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><AlertOctagon className="w-3 h-3" /> Linked Incidents</p>
            {loadingExtra ? (
              <p className="text-xs text-slate-400">Loading…</p>
            ) : incidents.length === 0 ? (
              <p className="text-xs text-slate-400">No incidents linked to this booking.</p>
            ) : (
              <div className="space-y-1.5">
                {incidents.map((inc) => (
                  <div key={inc.id} className="bg-slate-50 border border-slate-100 rounded-lg p-2 text-xs">
                    <div className="flex justify-between"><span className="font-semibold text-slate-800">{inc.type.replace(/_/g, ' ')}</span><span className="text-[10px] font-bold uppercase text-slate-500">{inc.status}</span></div>
                    <p className="text-slate-500 mt-0.5">{inc.notes}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {timeline.length > 0 && (
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Status Timeline</p>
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

          <div className="pt-3 border-t border-slate-100">
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Administrative Actions</p>
            <div className="flex flex-wrap gap-2">
              {booking.status === 'CONFIRMED' && (
                <ActionButton icon={LogIn} label="Mark Arrived" tone="emerald" busy={busy} onClick={() => onCheckIn(booking)} />
              )}
              {booking.status === 'CHECKED_IN' && (
                <ActionButton icon={LogOut} label="End Session" tone="indigo" busy={busy} onClick={() => onCheckOut(booking)} />
              )}
              {(booking.status === 'PENDING_PAYMENT' || booking.status === 'CONFIRMED') && (
                <>
                  <ActionButton icon={Ban} label="Cancel Booking" tone="rose" busy={busy} onClick={() => onOverride(booking.id, 'CANCEL')} />
                  <ActionButton icon={Clock} label="Modify Times" tone="slate" busy={busy} onClick={() => setShowModifyTimes((v) => !v)} />
                </>
              )}
              {booking.status === 'PENDING_PAYMENT' && (
                <ActionButton icon={CheckCircle} label="Force Confirm" tone="blue" busy={busy} onClick={() => onOverride(booking.id, 'FORCE_CONFIRM')} />
              )}
              {booking.status === 'CONFIRMED' && !booking.checkedInAt && (
                <ActionButton icon={AlertTriangle} label="Record No-Show" tone="amber" busy={busy} onClick={() => onOverride(booking.id, 'RECORD_NO_SHOW')} />
              )}
            </div>
            {!hasAnyOverrideAction(booking) && (
              <p className="text-xs text-slate-400 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2.5">
                {noActionsReason(booking)}
              </p>
            )}

            {showModifyTimes && (
              <div className="mt-3 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">New Start</label>
                    <input type="datetime-local" value={newStartTime} onChange={(e) => setNewStartTime(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-lg px-2 py-1.5 text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase">New End</label>
                    <input type="datetime-local" value={newEndTime} onChange={(e) => setNewEndTime(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-lg px-2 py-1.5 text-xs" />
                  </div>
                </div>
                <button
                  disabled={busy || !newStartTime || !newEndTime}
                  onClick={() => onOverride(booking.id, 'MODIFY_TIMES', { newStartTime: new Date(newStartTime).toISOString(), newEndTime: new Date(newEndTime).toISOString() })}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                >
                  Apply New Times
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionButton({ icon: Icon, label, tone, busy, onClick }: { icon: React.ElementType; label: string; tone: 'emerald' | 'indigo' | 'rose' | 'blue' | 'amber' | 'slate'; busy: boolean; onClick: () => void }) {
  const toneClass: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200',
    indigo: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-200',
    rose: 'bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200',
    blue: 'bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200',
    amber: 'bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200',
    slate: 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200',
  };
  return (
    <button disabled={busy} onClick={onClick} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border disabled:opacity-50 ${toneClass[tone]}`}>
      <Icon className="w-3.5 h-3.5" /> {label}
    </button>
  );
}
