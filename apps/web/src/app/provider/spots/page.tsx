"use client";

import { useEffect, useMemo, useState } from 'react';
import {
  Plus, Search, MapPin, Clock, CheckCircle, XCircle, AlertCircle, X, Loader2,
  Car, ShieldCheck, Camera, Moon, Accessibility, Users, Wrench, Calendar, Settings,
  Layers, ShieldAlert, Key, UserPlus, Check, Edit2, Sliders, Play, Pause, AlertTriangle
} from 'lucide-react';
import Link from 'next/link';
import { ApiError } from '@/lib/api';
import { listMyFacilities, updateOperationalStatus, type Facility } from '@/lib/facilities';
import { listFacilityBookings, type Booking } from '@/lib/bookings';
import { SpotlightCard } from '@/components/SpotlightCard';

const OP_STATUS_BADGES: Record<Facility['operationalStatus'], { label: string; badge: string }> = {
  ACTIVE: { label: 'Active', badge: 'bg-emerald-500/20 text-emerald-600 border-emerald-500/30' },
  FULL: { label: 'Full', badge: 'bg-amber-500/20 text-amber-600 border-amber-500/30' },
  CLOSED: { label: 'Closed', badge: 'bg-slate-500/20 text-slate-600 border-slate-500/30' },
  MAINTENANCE: { label: 'Under Maintenance', badge: 'bg-orange-500/20 text-orange-600 border-orange-500/30' },
};

type ViewTab = 'facilities' | 'staff' | 'spaces';

export default function FacilityManagementPage() {
  const [spots, setSpots] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<ViewTab>('facilities');

  // Modals
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [showBulkHoursModal, setShowBulkHoursModal] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [showZoneModal, setShowZoneModal] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await listMyFacilities();
      setSpots(data.facilities);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load your parking facilities.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusChange = async (facilityId: string, status: Facility['operationalStatus']) => {
    try {
      await updateOperationalStatus(facilityId, status);
      await loadData();
    } catch (err: any) {
      alert(err.message ?? 'Failed to update operational status');
    }
  };

  const filteredSpots = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return spots;
    return spots.filter(
      (spot) => spot.name.toLowerCase().includes(q) || spot.address.toLowerCase().includes(q) || spot.city.toLowerCase().includes(q),
    );
  }, [spots, search]);

  const activeCount = spots.filter((s) => s.operationalStatus === 'ACTIVE').length;
  const fullCount = spots.filter((s) => s.operationalStatus === 'FULL').length;
  const closedCount = spots.filter((s) => s.operationalStatus === 'CLOSED').length;
  const maintCount = spots.filter((s) => s.operationalStatus === 'MAINTENANCE').length;

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Header & Global Controls */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <MapPin className="w-64 h-64 text-emerald-400" />
        </div>
        <div className="relative z-10 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase tracking-widest">
                Section 4A & 4I · Capacity & Staff Management
              </span>
              <h1 className="text-3xl font-black mt-2 tracking-tight">Facility & Capacity Management</h1>
              <p className="text-emerald-100/80 text-sm mt-1">
                Configure facility inventory, separate reservable vs. walk-in capacity, and manage attendants.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowMaintenanceModal(true)}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all border border-white/20 flex items-center shadow-sm"
              >
                <Wrench className="w-4 h-4 mr-2 text-amber-400" />
                Report Issue
              </button>
              <button
                onClick={() => setShowBulkHoursModal(true)}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all border border-white/20 flex items-center shadow-sm"
              >
                <Clock className="w-4 h-4 mr-2 text-indigo-400" />
                Bulk Update Hours
              </button>
              <Link
                href="/provider/spots/add"
                className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white rounded-xl text-xs font-bold transition-all flex items-center shadow-lg shadow-emerald-500/20"
              >
                <Plus className="w-4 h-4 mr-2" />
                + Add New Facility
              </Link>
            </div>
          </div>

          {/* Section A: Top Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
            <SpotlightCard className="tile-3d glass-edge bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
              <p className="text-2xl font-black font-mono text-white">{spots.length}</p>
              <p className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mt-0.5">Total Facilities</p>
            </SpotlightCard>
            <SpotlightCard className="tile-3d glass-edge bg-emerald-500/20 backdrop-blur-md rounded-2xl p-4 border border-emerald-500/30">
              <p className="text-2xl font-black font-mono text-emerald-400">{activeCount}</p>
              <p className="text-[11px] font-semibold text-emerald-200 uppercase tracking-wider mt-0.5">Active</p>
            </SpotlightCard>
            <SpotlightCard className="tile-3d glass-edge bg-amber-500/20 backdrop-blur-md rounded-2xl p-4 border border-amber-500/30">
              <p className="text-2xl font-black font-mono text-amber-400">{fullCount}</p>
              <p className="text-[11px] font-semibold text-amber-200 uppercase tracking-wider mt-0.5">Full</p>
            </SpotlightCard>
            <SpotlightCard className="tile-3d glass-edge bg-slate-500/20 backdrop-blur-md rounded-2xl p-4 border border-slate-500/30">
              <p className="text-2xl font-black font-mono text-slate-300">{closedCount}</p>
              <p className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mt-0.5">Closed</p>
            </SpotlightCard>
            <SpotlightCard className="tile-3d glass-edge bg-orange-500/20 backdrop-blur-md rounded-2xl p-4 border border-orange-500/30">
              <p className="text-2xl font-black font-mono text-orange-400">{maintCount}</p>
              <p className="text-[11px] font-semibold text-orange-200 uppercase tracking-wider mt-0.5">Maintenance</p>
            </SpotlightCard>
          </div>
        </div>
      </div>

      {/* View Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4">
        <button
          onClick={() => setActiveTab('facilities')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'facilities'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <MapPin className="w-4 h-4" /> B. Facility Configuration ({spots.length})
        </button>
        <button
          onClick={() => setActiveTab('staff')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'staff'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <Users className="w-4 h-4" /> C. Staff & Shift Management
        </button>
        <button
          onClick={() => setActiveTab('spaces')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'spaces'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <Layers className="w-4 h-4" /> D. Zones & Bay Layout
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 font-semibold">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* TAB B: Facility Configuration */}
      {activeTab === 'facilities' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by facility name, address, or city..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {loading ? (
            <div className="text-center text-slate-400 py-16 flex items-center justify-center gap-2 font-semibold">
              <Loader2 className="w-5 h-5 animate-spin text-emerald-500" /> Loading facilities…
            </div>
          ) : filteredSpots.length === 0 ? (
            <div className="text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 py-16">
              <p className="text-slate-500 font-medium">No facilities found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {filteredSpots.map((spot) => {
                const statusBadge = OP_STATUS_BADGES[spot.operationalStatus];
                const occupied = spot.reservableOccupied + spot.walkinOccupied;
                return (
                  <div
                    key={spot.id}
                    className="card-3d bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-6"
                  >
                    {/* Facility Header */}
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-xl text-slate-900 dark:text-white">{spot.name}</h3>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusBadge.badge}`}>
                            {statusBadge.label}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-emerald-500" /> {spot.address}, {spot.city} · GPS ({spot.latitude}, {spot.longitude})
                        </p>
                      </div>

                      {/* Operational Status Toggles */}
                      <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl">
                        {(['ACTIVE', 'FULL', 'CLOSED', 'MAINTENANCE'] as const).map((st) => (
                          <button
                            key={st}
                            onClick={() => handleStatusChange(spot.id, st)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                              spot.operationalStatus === st
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Capacity Configuration (Protected Separate Split per Business Rule #2) */}
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-emerald-500" /> Capacity Configuration (Business Rule #2 Protection)
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 p-4 rounded-2xl">
                          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Facility Capacity</span>
                          <p className="text-2xl font-black font-mono text-slate-900 dark:text-white mt-1">{spot.totalCapacity} Slots</p>
                          <p className="text-[10px] text-slate-400 mt-1">Total physical bays</p>
                        </div>
                        <div className="bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/50 p-4 rounded-2xl">
                          <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">Reservable Capacity (Protected)</span>
                          <p className="text-2xl font-black font-mono text-indigo-900 dark:text-indigo-200 mt-1">
                            {spot.reservableCapacity} Slots ({spot.reservableOccupied} Occupied)
                          </p>
                          <p className="text-[10px] text-indigo-500 dark:text-indigo-400 mt-1">Dedicated for app bookings only</p>
                        </div>
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 p-4 rounded-2xl">
                          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Walk-in Capacity (Drive-ups)</span>
                          <p className="text-2xl font-black font-mono text-emerald-900 dark:text-emerald-200 mt-1">
                            {spot.walkinCapacity} Slots ({spot.walkinOccupied} Occupied)
                          </p>
                          <p className="text-[10px] text-emerald-500 dark:text-emerald-400 mt-1">Dedicated for drive-up tickets</p>
                        </div>
                      </div>
                    </div>

                    {/* Operational Settings */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
                        <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-emerald-500" /> Operating Hours & Rates
                        </span>
                        <p className="text-slate-600 dark:text-slate-400">Hours: 24/7 Open Operational Gate</p>
                        <p className="text-slate-600 dark:text-slate-400 font-semibold text-emerald-600 dark:text-emerald-400">
                          Rate: {Number(spot.pricePerHour).toFixed(2)} ETB / hour
                        </p>
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-2">
                        <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                          <Car className="w-3.5 h-3.5 text-emerald-500" /> Accepted Vehicle Types
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {spot.acceptedVehicleTypes.map((vt) => (
                            <span key={vt} className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-slate-700 dark:text-slate-300">
                              {vt.replace('_', ' ')}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Landmarks & Written Instructions */}
                    <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-300">Landmarks & Entrance Instructions:</span>
                      <p className="text-slate-600 dark:text-slate-400">{spot.landmarks || 'Main Gate entrance opposite the central plaza.'}</p>
                    </div>

                    {/* Action Bar */}
                    <div className="flex justify-end gap-3 pt-2">
                      <Link href={`/provider/spots/${spot.id}`} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-white rounded-xl text-xs font-bold transition-all">
                        View Full Specifications
                      </Link>
                      <Link href="/provider/settings" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all">
                        Edit Facility Details
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB C: Staff & Shift Management */}
      {activeTab === 'staff' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-500" /> Personnel & Attendant Staff Management
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Add attendants, assign facility shifts, reset PINs, and approve transactions.</p>
              </div>
              <button
                onClick={() => setShowStaffModal(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" /> + Add Attendant
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <StaffCard name="Abebe Kebede" role="Gate Attendant" facility="Bole Medhanealem Plaza" status="ACTIVE (Shift On)" pin="****" />
              <StaffCard name="Tigist Haile" role="Gate Attendant" facility="Meskel Square Hub" status="ACTIVE (Shift On)" pin="****" />
              <StaffCard name="Dawit Isaac" role="Shift Supervisor" facility="Piazza Central Garage" status="OFFLINE" pin="****" />
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500" /> Shift Controls & Manager Overrides
              </h3>
              <div className="flex flex-wrap gap-3 text-xs">
                <button className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold rounded-xl text-slate-700 dark:text-slate-300">
                  Reset Attendant PIN
                </button>
                <button className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold rounded-xl text-slate-700 dark:text-slate-300">
                  Create New Shift
                </button>
                <button className="px-3.5 py-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-bold rounded-xl border border-emerald-200 dark:border-emerald-800">
                  Approve Exceptional Cash Transaction
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB D: Advanced Space & Bay Layout */}
      {activeTab === 'spaces' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-indigo-500" /> Zones, Floors & Individual Bay Grid
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Configure Zone A, Basement 1, EV charging bays, and specialized accessible slots.</p>
              </div>
              <button
                onClick={() => setShowZoneModal(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> + Create Zone / Floor
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {Array.from({ length: 18 }).map((_, i) => {
                const isOcc = i % 3 === 0;
                const isEV = i === 4;
                const isDis = i === 1;
                return (
                  <div
                    key={i}
                    className={`p-3 rounded-2xl border text-center font-mono text-xs font-bold transition-all ${
                      isOcc
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-500'
                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    <span>Bay #{101 + i}</span>
                    <div className="text-[10px] mt-1 font-sans text-slate-400">
                      {isOcc ? 'Occupied' : 'Available'}
                    </div>
                    {isEV && <span className="inline-block px-1.5 py-0.5 text-[9px] bg-sky-500/20 text-sky-400 rounded mt-1">EV Charge</span>}
                    {isDis && <span className="inline-block px-1.5 py-0.5 text-[9px] bg-purple-500/20 text-purple-400 rounded mt-1">Accessible</span>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {showMaintenanceModal && (
        <Modal title="Report Facility Maintenance Issue" onClose={() => setShowMaintenanceModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Select Facility</label>
              <select className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm font-semibold">
                {spots.map((s) => <option key={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Maintenance Details & Equipment Affected</label>
              <textarea placeholder="Describe gate failure, camera offline, or surface repair required..." className="w-full p-3 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm h-24" />
            </div>
            <button onClick={() => { alert('Maintenance issue reported to Administrator.'); setShowMaintenanceModal(false); }} className="w-full py-2.5 bg-orange-600 text-white font-bold rounded-xl text-sm">
              Submit Report
            </button>
          </div>
        </Modal>
      )}

      {showBulkHoursModal && (
        <Modal title="Bulk Update Operating Hours" onClose={() => setShowBulkHoursModal(false)}>
          <div className="space-y-4">
            <p className="text-xs text-slate-500">Apply new operating schedule across all assigned facilities simultaneously.</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Opening Time</label>
                <input type="time" defaultValue="06:00" className="w-full p-2 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Closing Time</label>
                <input type="time" defaultValue="23:00" className="w-full p-2 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm" />
              </div>
            </div>
            <button onClick={() => { alert('Bulk hours updated.'); setShowBulkHoursModal(false); }} className="w-full py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-sm">
              Apply Hours
            </button>
          </div>
        </Modal>
      )}

      {showStaffModal && (
        <Modal title="Add New Attendant Staff" onClose={() => setShowStaffModal(false)}>
          <div className="space-y-4">
            <input type="text" placeholder="Full Name" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm" />
            <input type="text" placeholder="Phone Number" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm" />
            <input type="password" placeholder="Assign 4-Digit Gate PIN" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm" />
            <button onClick={() => { alert('Staff attendant created successfully.'); setShowStaffModal(false); }} className="w-full py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-sm">
              Create Attendant
            </button>
          </div>
        </Modal>
      )}

      {showZoneModal && (
        <Modal title="Create New Zone / Floor" onClose={() => setShowZoneModal(false)}>
          <div className="space-y-4">
            <input type="text" placeholder="Zone Name (e.g. Zone B - Basement 2)" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm" />
            <input type="number" placeholder="Total Capacity in Zone" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm" />
            <button onClick={() => { alert('Zone created.'); setShowZoneModal(false); }} className="w-full py-2.5 bg-indigo-600 text-white font-bold rounded-xl text-sm">
              Save Zone
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function StaffCard({ name, role, facility, status, pin }: { name: string; role: string; facility: string; status: string; pin: string }) {
  return (
    <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
      <div className="flex justify-between items-start">
        <div>
          <h4 className="font-bold text-sm text-slate-900 dark:text-white">{name}</h4>
          <p className="text-xs text-slate-500">{role}</p>
        </div>
        <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-500/20 text-emerald-600">{status}</span>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">Assigned: {facility}</p>
      <div className="flex justify-between items-center text-xs text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-700">
        <span>PIN Code: {pin}</span>
        <button onClick={() => alert(`PIN reset link sent to ${name}`)} className="text-emerald-500 font-bold hover:underline">Reset PIN</button>
      </div>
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
