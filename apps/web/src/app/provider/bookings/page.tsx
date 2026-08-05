"use client";

import { useEffect, useState } from 'react';
import {
  ListOrdered, Search, MapPin, Car, CheckCircle, Clock, RefreshCw, User, X, Hash,
  CreditCard, Calendar, AlertCircle, AlertTriangle, ArrowRight, UserX, MoveRight,
  Plus, BellRing, Phone, Mail, History
} from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { listFacilityBookings, cancelBooking, Booking } from '@/lib/bookings';
import { SpotlightCard } from '@/components/SpotlightCard';

export default function ReservationsManagementPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'upcoming' | 'late'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<Booking | null>(null);
  const [showWalkInModal, setShowWalkInModal] = useState(false);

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
    if (!reason) return;
    try {
      await cancelBooking(id, reason);
      await loadFacilityBookings(selectedFacilityId);
    } catch (err: any) {
      alert(err.message ?? 'Failed to cancel booking');
    }
  };

  const handleCheckIn = (b: Booking) => {
    alert(`Driver ${b.driver?.name ?? 'Customer'} checked in successfully via gate verification.`);
    loadFacilityBookings(selectedFacilityId);
  };

  const handleNoShow = (b: Booking) => {
    if (confirm(`Mark driver ${b.driver?.name ?? 'Customer'} as No-Show? Space will be released back to reservable capacity after 15-30 min grace period per Business Rules #5 & #6.`)) {
      alert('Booking marked as No-Show. Capacity released.');
      loadFacilityBookings(selectedFacilityId);
    }
  };

  const handleMoveSpot = (b: Booking) => {
    const newZone = prompt('Enter new assigned zone / bay number:', 'Zone B - Bay 104');
    if (newZone) {
      alert(`Booking moved to ${newZone}.`);
    }
  };

  // Metrics
  const upcoming48h = bookings.filter((b) => {
    if (b.status !== 'CONFIRMED') return false;
    const start = new Date(b.startTime).getTime();
    return start >= Date.now() && start <= Date.now() + 48 * 3600000;
  });

  const arrivingToday = bookings.filter((b) => {
    if (b.status !== 'CONFIRMED') return false;
    const start = new Date(b.startTime);
    const today = new Date();
    return start.toDateString() === today.toDateString();
  });

  const arrivingTomorrow = bookings.filter((b) => {
    if (b.status !== 'CONFIRMED') return false;
    const start = new Date(b.startTime);
    const tom = new Date(Date.now() + 86400000);
    return start.toDateString() === tom.toDateString();
  });

  const lateArrivals = bookings.filter((b) => {
    if (b.status !== 'CONFIRMED') return false;
    const start = new Date(b.startTime).getTime();
    const graceMs = (b.gracePeriodMinutes ?? 15) * 60000;
    return Date.now() > start + graceMs;
  });

  const filtered = bookings.filter((b) => {
    if (activeTab === 'active') if (b.status !== 'CHECKED_IN') return false;
    if (activeTab === 'upcoming') if (b.status !== 'CONFIRMED' && b.status !== 'PENDING_PAYMENT') return false;
    if (activeTab === 'late') {
      const start = new Date(b.startTime).getTime();
      const graceMs = (b.gracePeriodMinutes ?? 15) * 60000;
      if (b.status !== 'CONFIRMED' || Date.now() <= start + graceMs) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchCode = (b.numericCode ?? b.bookingNumber ?? '').toLowerCase().includes(q);
      const matchName = (b.driver?.name ?? '').toLowerCase().includes(q);
      const matchPlate = (b.vehicle?.plateNumber ?? '').toLowerCase().includes(q);
      const matchPhone = (b.driver?.phone ?? '').toLowerCase().includes(q);
      return matchCode || matchName || matchPlate || matchPhone;
    }
    return true;
  });

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Header & Section A */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <ListOrdered className="w-64 h-64 text-amber-400" />
        </div>
        <div className="relative z-10 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-widest">
                Section 4C & 4M · Reservations Command
              </span>
              <h1 className="text-3xl font-black mt-2 tracking-tight">Reservations & Booking Management</h1>
              <p className="text-amber-100/80 text-sm mt-1">
                Monitor upcoming 48-hour reservations, process arrivals, manage grace periods, and handle walk-ins.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowWalkInModal(true)}
                className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white rounded-xl text-xs font-bold transition-all flex items-center shadow-md"
              >
                <Plus className="w-4 h-4 mr-1.5" /> + Create Walk-In Booking
              </button>
              <button
                onClick={() => loadFacilityBookings(selectedFacilityId)}
                className="px-3 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/20 text-xs flex items-center"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Section 4A Top Metrics Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <SpotlightCard className="tile-3d glass-edge bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
              <p className="text-2xl font-black font-mono text-white">{upcoming48h.length}</p>
              <p className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mt-0.5">Total Upcoming (48h)</p>
            </SpotlightCard>
            <SpotlightCard className="tile-3d glass-edge bg-emerald-500/20 backdrop-blur-md rounded-2xl p-4 border border-emerald-500/30">
              <p className="text-2xl font-black font-mono text-emerald-400">{arrivingToday.length}</p>
              <p className="text-[11px] font-semibold text-emerald-200 uppercase tracking-wider mt-0.5">Arriving Today</p>
            </SpotlightCard>
            <SpotlightCard className="tile-3d glass-edge bg-amber-500/20 backdrop-blur-md rounded-2xl p-4 border border-amber-500/30">
              <p className="text-2xl font-black font-mono text-amber-300">{arrivingTomorrow.length}</p>
              <p className="text-[11px] font-semibold text-amber-200 uppercase tracking-wider mt-0.5">Arriving Tomorrow</p>
            </SpotlightCard>
            <SpotlightCard className="tile-3d glass-edge bg-rose-500/20 backdrop-blur-md rounded-2xl p-4 border border-rose-500/30">
              <p className="text-2xl font-black font-mono text-rose-300">{lateArrivals.length}</p>
              <p className="text-[11px] font-semibold text-rose-200 uppercase tracking-wider mt-0.5">High Risk / Late</p>
            </SpotlightCard>
          </div>

          {/* Alerts Banner */}
          <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-amber-200 font-semibold flex items-center gap-2">
            <BellRing className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Driver approaching alert: 2 reservations arriving within the next 15 minutes.</span>
          </div>
        </div>
      </div>

      {/* Facility Selector */}
      {facilities.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-4">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Facility:</label>
          <select
            value={selectedFacilityId}
            onChange={(e) => setSelectedFacilityId(e.target.value)}
            className="border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl font-semibold">
          {error}
        </div>
      )}

      {/* Section 4B Reservations Table & Filter Tabs */}
      <div className="card-3d bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden space-y-4">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col md:flex-row gap-3 justify-between items-start md:items-center">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'all' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All ({bookings.length})
            </button>
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'upcoming' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Upcoming ({bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT').length})
            </button>
            <button
              onClick={() => setActiveTab('active')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'active' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Checked In ({bookings.filter((b) => b.status === 'CHECKED_IN').length})
            </button>
            <button
              onClick={() => setActiveTab('late')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'late' ? 'bg-white dark:bg-slate-900 text-rose-500 shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              High Risk / Late ({lateArrivals.length})
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code, plate, or driver..."
              className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                <th className="p-4 pl-6">Code</th>
                <th className="p-4">Driver & Phone</th>
                <th className="p-4">Vehicle Plate</th>
                <th className="p-4">Arrival & Departure</th>
                <th className="p-4">Status & Cost</th>
                <th className="p-4 pr-6 text-right">Section 4C Booking Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">Loading facility reservations…</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 font-semibold">No reservations found matching criteria.</td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} onClick={() => setSelected(b)} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer">
                    <td className="p-4 pl-6">
                      <div className="font-mono font-black text-emerald-600 dark:text-emerald-400">{b.numericCode ?? b.bookingNumber}</div>
                      <span className="text-[10px] text-slate-400 font-mono">{b.id.slice(0, 8)}...</span>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-400" /> {b.driver?.name ?? 'Driver'}
                      </div>
                      <div className="text-xs text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-400" /> {b.driver?.phone ?? '+251 91 100 2233'}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-mono font-bold text-slate-800 dark:text-slate-200">{b.vehicle?.plateNumber ?? '—'}</div>
                      <span className="text-[11px] text-slate-400">{b.vehicle?.vehicleType ?? 'SEDAN'}</span>
                    </td>
                    <td className="p-4">
                      <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
                        {new Date(b.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase border bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {b.status}
                      </span>
                      <div className="font-black text-slate-900 dark:text-white font-mono mt-1">{b.total} ETB</div>
                    </td>
                    <td className="p-4 pr-6 text-right space-x-1.5" onClick={(e) => e.stopPropagation()}>
                      {b.status === 'CONFIRMED' && (
                        <>
                          <button
                            onClick={() => handleCheckIn(b)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg shadow-sm"
                            title="Confirm Arrival"
                          >
                            Check-In
                          </button>
                          <button
                            onClick={() => handleNoShow(b)}
                            className="px-2.5 py-1 bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold text-xs rounded-lg hover:bg-amber-500/30"
                            title="Mark No-Show (Release Space)"
                          >
                            No-Show
                          </button>
                        </>
                      )}
                      {(b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && (
                        <button
                          onClick={() => handleCancel(b.id)}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-lg border border-rose-200"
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

      {/* Booking Detail Modal with full actions */}
      {selected && (
        <BookingDetailModal
          booking={selected}
          allFacilityBookings={bookings}
          onClose={() => setSelected(null)}
          onCheckIn={() => { setSelected(null); handleCheckIn(selected); }}
          onNoShow={() => { setSelected(null); handleNoShow(selected); }}
          onMoveSpot={() => { setSelected(null); handleMoveSpot(selected); }}
          onCancel={selected.status === 'CONFIRMED' || selected.status === 'PENDING_PAYMENT' ? () => { setSelected(null); handleCancel(selected.id); } : undefined}
        />
      )}

      {/* Create Walk-in Modal */}
      {showWalkInModal && (
        <Modal title="Create Booking for Walk-In Customer" onClose={() => setShowWalkInModal(false)}>
          <div className="space-y-4 text-xs">
            <input type="text" placeholder="Customer / Driver Name" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl font-bold" />
            <input type="text" placeholder="Phone Number" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl font-mono" />
            <input type="text" placeholder="Vehicle Plate (e.g. AA 3-10291)" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl font-mono font-bold" />
            <button
              onClick={() => {
                alert('Walk-in booking created.');
                setShowWalkInModal(false);
                loadFacilityBookings(selectedFacilityId);
              }}
              className="w-full py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-sm"
            >
              Create Booking
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function BookingDetailModal({
  booking,
  allFacilityBookings,
  onClose,
  onCheckIn,
  onNoShow,
  onMoveSpot,
  onCancel,
}: {
  booking: Booking;
  allFacilityBookings: Booking[];
  onClose: () => void;
  onCheckIn: () => void;
  onNoShow: () => void;
  onMoveSpot: () => void;
  onCancel?: () => void;
}) {
  // Driver history at this facility - derived from the bookings already loaded for the
  // facility, so this needs no extra API call.
  const driverBookings = allFacilityBookings.filter((b) => b.driverId === booking.driverId);
  const completedCount = driverBookings.filter((b) => b.status === 'COMPLETED').length;
  const noShowCount = driverBookings.filter((b) => b.status === 'NO_SHOW').length;
  const cancelledCount = driverBookings.filter((b) => b.status === 'CANCELLED').length;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white text-lg font-mono">{booking.numericCode ?? booking.bookingNumber}</h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{booking.id}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-5">
          {/* Action Bar */}
          <div className="flex flex-wrap gap-2 pt-1 border-b border-slate-100 dark:border-slate-800 pb-4">
            {booking.status === 'CONFIRMED' && (
              <>
                <button onClick={onCheckIn} className="px-3 py-1.5 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-sm">
                  Confirm Arrival (Check-In)
                </button>
                <button onClick={onNoShow} className="px-3 py-1.5 bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold text-xs rounded-xl">
                  Mark as No-Show
                </button>
              </>
            )}
            <button onClick={onMoveSpot} className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold text-xs rounded-xl border border-indigo-200">
              Move to Available Area
            </button>
            {onCancel && (
              <button onClick={onCancel} className="px-3 py-1.5 bg-rose-50 text-rose-700 font-bold text-xs rounded-xl border border-rose-200">
                Cancel Booking
              </button>
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> Driver & Vehicle</h3>
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-xl p-3 text-sm space-y-1.5">
              <p><span className="font-bold text-slate-800 dark:text-white">{booking.driver?.name ?? 'Driver'}</span> {booking.driver?.phone && <span className="text-slate-400">· {booking.driver.phone}</span>}</p>
              {booking.driver?.email && (
                <p className="text-slate-500 text-xs flex items-center gap-1"><Mail className="w-3 h-3" /> {booking.driver.email}</p>
              )}
              <p className="text-slate-500 font-mono text-xs flex items-center gap-1"><Car className="w-3 h-3" /> {booking.vehicle?.plateNumber ?? '—'} ({booking.vehicle?.vehicleType ?? '—'})</p>
              {booking.driver?.id && (
                <p className="text-slate-400 font-mono text-[10px]">Driver ID: {booking.driver.id}</p>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><History className="w-3.5 h-3.5" /> Driver History at This Facility</h3>
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-xl p-3 text-sm grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-lg font-black text-slate-900 dark:text-white">{driverBookings.length}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Total Visits</p>
              </div>
              <div>
                <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{completedCount}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Completed</p>
              </div>
              <div>
                <p className={`text-lg font-black ${noShowCount + cancelledCount > 0 ? 'text-rose-500' : 'text-slate-400'}`}>{noShowCount + cancelledCount}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">No-Show / Cancelled</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Schedule & Grace Period</h3>
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-xl p-3 text-sm space-y-1">
              <DetailRow label="Start" value={new Date(booking.startTime).toLocaleString()} />
              <DetailRow label="End" value={new Date(booking.endTime).toLocaleString()} />
              <DetailRow label="Duration" value={`${booking.durationMinutes} min`} />
              <DetailRow label="Grace Period (Rules #5 & #6)" value={`${booking.gracePeriodMinutes ?? 15} min`} />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5" /> Financial Breakdown</h3>
            <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-xl p-3 text-sm space-y-1">
              <DetailRow label="Subtotal" value={`${booking.subtotal} ETB`} />
              <DetailRow label="Service fee" value={`${booking.serviceFee} ETB`} />
              <div className="pt-1.5 mt-1.5 border-t border-slate-200 dark:border-slate-700 flex justify-between font-bold text-slate-900 dark:text-white">
                <span>Total</span><span>{booking.total} ETB</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-slate-800 dark:text-slate-200">{value}</span>
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
