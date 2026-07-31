"use client";

import { useEffect, useMemo, useState } from 'react';
import {
  Plus, Search, MapPin, Clock, CheckCircle, XCircle, AlertCircle, X, Loader2,
  Car, ShieldCheck, Camera, Moon, Accessibility, Users,
} from 'lucide-react';
import Link from 'next/link';
import { ApiError } from '@/lib/api';
import { listMyFacilities, type Facility } from '@/lib/facilities';
import { listFacilityBookings, type Booking } from '@/lib/bookings';

const STATUS_STYLES: Record<Facility['status'], { label: string; badge: string; icon: typeof Clock }> = {
  PENDING: { label: 'Pending Review', badge: 'bg-amber-100 text-amber-700', icon: Clock },
  APPROVED: { label: 'Active', badge: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
  REJECTED: { label: 'Rejected', badge: 'bg-red-100 text-red-700', icon: XCircle },
  SUSPENDED: { label: 'Suspended', badge: 'bg-slate-200 text-slate-700', icon: AlertCircle },
};

export default function SpotManagement() {
  const [spots, setSpots] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Facility | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await listMyFacilities();
        setSpots(data.facilities);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load your parking spots.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filteredSpots = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return spots;
    return spots.filter(
      (spot) => spot.name.toLowerCase().includes(q) || spot.address.toLowerCase().includes(q) || spot.city.toLowerCase().includes(q),
    );
  }, [spots, search]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <MapPin className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">My Parking Spots</h1>
            <p className="text-emerald-100/80 text-lg leading-relaxed">
              Track your submissions, live occupancy, and review status.
            </p>
          </div>
          <Link href="/provider/spots/add" className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-500 hover:shadow-lg hover:shadow-emerald-500/30 transition-all flex items-center whitespace-nowrap">
            <Plus className="w-5 h-5 mr-2" />
            Add New Spot
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or address..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="text-center text-slate-400 py-16">Loading your spots…</div>
      ) : filteredSpots.length === 0 ? (
        <div className="text-center bg-white rounded-2xl border border-slate-100 shadow-sm py-16">
          <p className="text-slate-500 font-medium">
            {spots.length === 0 ? "You haven't listed any parking spots yet." : 'No spots match your search.'}
          </p>
          {spots.length === 0 && (
            <Link href="/provider/spots/add" className="inline-flex items-center mt-4 px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-colors">
              <Plus className="w-4 h-4 mr-2" />
              Add your first spot
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredSpots.map((spot) => {
            const statusInfo = STATUS_STYLES[spot.status];
            const StatusIcon = statusInfo.icon;
            const occupied = spot.reservableOccupied + spot.walkinOccupied;
            const occupancyPct = spot.totalCapacity > 0 ? Math.round((occupied / spot.totalCapacity) * 100) : 0;
            return (
              <button
                key={spot.id}
                onClick={() => setSelected(spot)}
                className="text-left bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md hover:border-emerald-200 transition-all"
              >
                <div className="p-5">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg text-slate-900 line-clamp-1">{spot.name}</h3>
                    <span className="font-bold text-emerald-600 ml-2 whitespace-nowrap">{Number(spot.pricePerHour).toFixed(2)} ETB/hr</span>
                  </div>
                  <div className="flex items-center text-slate-500 text-sm mb-3">
                    <MapPin className="w-4 h-4 mr-1 shrink-0" />
                    <span className="line-clamp-1">{spot.address}, {spot.city}</span>
                  </div>
                  <div className="flex items-center gap-2 mb-4">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${statusInfo.badge}`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {statusInfo.label}
                    </span>
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-medium">
                      {spot.totalCapacity} {spot.totalCapacity === 1 ? 'slot' : 'slots'}
                    </span>
                  </div>

                  {spot.status === 'APPROVED' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-500">Occupied</span>
                        <span className="text-slate-800">{occupied}/{spot.totalCapacity} ({occupancyPct}%)</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${occupancyPct >= 90 ? 'bg-rose-500' : occupancyPct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(100, occupancyPct)}%` }}
                        />
                      </div>
                      <div className="flex gap-3 text-[11px] text-slate-400 pt-0.5">
                        <span>Reservable {spot.reservableOccupied}/{spot.reservableCapacity}</span>
                        <span>Walk-in {spot.walkinOccupied}/{spot.walkinCapacity}</span>
                      </div>
                    </div>
                  )}

                  {spot.status === 'REJECTED' && spot.rejectionReason && (
                    <div className="bg-red-50 border-l-4 border-red-400 p-3 rounded-r-lg text-sm text-red-700">
                      {spot.rejectionReason}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selected && <SpotDetailModal spot={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

const AMENITY_ITEMS: { key: keyof Facility; label: string; icon: React.ElementType }[] = [
  { key: 'isCovered', label: 'Covered', icon: ShieldCheck },
  { key: 'hasSecurityGuard', label: 'Security Guard', icon: ShieldCheck },
  { key: 'hasCctv', label: 'CCTV', icon: Camera },
  { key: 'allowsOvernight', label: 'Overnight Parking', icon: Moon },
  { key: 'isAccessible', label: 'Accessible', icon: Accessibility },
];

function SpotDetailModal({ spot, onClose }: { spot: Facility; onClose: () => void }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await listFacilityBookings(spot.id);
        setBookings(res.bookings.slice(0, 8));
      } catch (err) {
        console.error('Failed loading spot bookings', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [spot.id]);

  const occupied = spot.reservableOccupied + spot.walkinOccupied;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white">
          <div>
            <h2 className="font-bold text-slate-900 text-lg">{spot.name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{spot.address}, {spot.city}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-6">
          {spot.landmarks && (
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-sm text-slate-700">
              <span className="font-bold text-slate-900">Landmarks: </span>{spot.landmarks}
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Capacity</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <p className="text-xl font-bold text-slate-900">{spot.totalCapacity}</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Total</p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <p className="text-xl font-bold text-emerald-700">{spot.reservableOccupied}/{spot.reservableCapacity}</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Reservable</p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <p className="text-xl font-bold text-emerald-700">{spot.walkinOccupied}/{spot.walkinCapacity}</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">Walk-in</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-2 text-center">{occupied} of {spot.totalCapacity} spaces currently occupied - updates automatically on every check-in, walk-in, and check-out.</p>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Amenities</h3>
            <div className="flex flex-wrap gap-2">
              {AMENITY_ITEMS.filter((a) => spot[a.key]).map((a) => (
                <span key={a.key} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-100 rounded-lg text-xs font-bold text-emerald-700">
                  <a.icon className="w-3.5 h-3.5" /> {a.label}
                </span>
              ))}
              {AMENITY_ITEMS.every((a) => !spot[a.key]) && <span className="text-xs text-slate-400">None listed.</span>}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Accepted Vehicles</h3>
            <div className="flex flex-wrap gap-2">
              {spot.acceptedVehicleTypes.map((v) => (
                <span key={v} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700">
                  <Car className="w-3.5 h-3.5" /> {v.replace('_', ' ')}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> Recent Bookings
            </h3>
            {loading ? (
              <div className="flex items-center gap-2 text-slate-400 text-sm py-4"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>
            ) : bookings.length === 0 ? (
              <p className="text-sm text-slate-400 py-2">No bookings yet at this facility.</p>
            ) : (
              <div className="space-y-2">
                {bookings.map((b) => (
                  <div key={b.id} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-sm">
                    <div>
                      <span className="font-bold text-slate-800">{b.driver?.name ?? 'Driver'}</span>
                      <span className="text-slate-400 ml-2 font-mono text-xs">{new Date(b.startTime).toLocaleDateString()}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700">{b.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/provider/settings"
            onClick={onClose}
            className="block w-full text-center py-2.5 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors text-sm"
          >
            Edit This Facility
          </Link>
        </div>
      </div>
    </div>
  );
}
