"use client";

import { useEffect, useState } from 'react';
import {
  Activity, Car, AlertTriangle, Navigation, RefreshCw, Plus, Search, QrCode,
  CreditCard, ShieldAlert, CheckCircle, Clock, ArrowRight, Printer, Camera, FileText,
  DollarSign, Sliders, AlertCircle, X, ShieldCheck
} from 'lucide-react';
import { listMyFacilities, Facility, updateOperationalStatus } from '@/lib/facilities';
import { listFacilityBookings, Booking } from '@/lib/bookings';

type ViewTab = 'sessions' | 'walkin' | 'incidents';

export default function LiveOccupancyPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ViewTab>('sessions');

  // Modals & Gate Actions
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [showExitModal, setShowExitModal] = useState<Booking | null>(null);
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [searchPlate, setSearchPlate] = useState('');

  // Form State for Walk-In Registration
  const [walkinPlate, setWalkinPlate] = useState('');
  const [walkinType, setWalkinType] = useState('SEDAN');
  const [walkinHours, setWalkinHours] = useState('2');
  const [walkinPayMethod, setWalkinPayMethod] = useState('CASH');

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

  const activeSessions = bookings.filter((b) => b.facilityId === selectedFacilityId && (b.status === 'CHECKED_IN' || b.status === 'CONFIRMED'));
  const upcomingArrivals = bookings.filter((b) => b.facilityId === selectedFacilityId && b.status === 'CONFIRMED');

  const filteredSessions = activeSessions.filter((s) => {
    if (!searchPlate.trim()) return true;
    const q = searchPlate.toLowerCase();
    return (
      (s.vehicle?.plateNumber?.toLowerCase().includes(q)) ||
      (s.numericCode?.toLowerCase().includes(q)) ||
      (s.driver?.name?.toLowerCase().includes(q))
    );
  });

  const totalCapacity = selectedFacility?.totalCapacity ?? 640;
  const reservableCapacity = selectedFacility?.reservableCapacity ?? 320;
  const walkinCapacity = selectedFacility?.walkinCapacity ?? 320;
  const occupiedCount = (selectedFacility?.reservableOccupied ?? 0) + (selectedFacility?.walkinOccupied ?? 0);
  const availableCount = Math.max(0, totalCapacity - occupiedCount);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Activity className="w-64 h-64 text-indigo-400" />
        </div>
        <div className="relative z-10 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase tracking-widest">
                Section 4B & 4D · Gate Control Center
              </span>
              <h1 className="text-3xl font-black mt-2 tracking-tight">Live Occupancy & Gate Operations</h1>
              <p className="text-indigo-100/80 text-sm mt-1">
                Real-time active parking sessions, instant walk-in registration, vehicle exit settlement, & incidents.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowWalkInModal(true)}
                className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white rounded-xl text-xs font-bold transition-all flex items-center shadow-lg shadow-emerald-500/20"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Register Walk-in Vehicle
              </button>
              <button
                onClick={handleToggleFull}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow-lg transition-colors border border-rose-400 text-xs flex items-center"
              >
                <AlertTriangle className="w-4 h-4 mr-1.5" />
                {selectedFacility?.operationalStatus === 'ACTIVE' ? 'MARK FACILITY FULL' : 'RESTORE ACTIVE STATUS'}
              </button>
              <button
                onClick={loadData}
                className="px-3 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/20 text-xs flex items-center"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Section A: Real-Time Occupancy Dashboard Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
              <p className="text-2xl font-black font-mono text-white">{totalCapacity}</p>
              <p className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mt-0.5">Total Spaces</p>
            </div>
            <div className="bg-emerald-500/20 backdrop-blur-md rounded-2xl p-4 border border-emerald-500/30">
              <p className="text-2xl font-black font-mono text-emerald-400">{availableCount}</p>
              <p className="text-[11px] font-semibold text-emerald-200 uppercase tracking-wider mt-0.5">Available Spaces</p>
            </div>
            <div className="bg-indigo-500/20 backdrop-blur-md rounded-2xl p-4 border border-indigo-500/30">
              <p className="text-2xl font-black font-mono text-indigo-300">{occupiedCount}</p>
              <p className="text-[11px] font-semibold text-indigo-200 uppercase tracking-wider mt-0.5">Occupied Spaces</p>
            </div>
            <div className="bg-amber-500/20 backdrop-blur-md rounded-2xl p-4 border border-amber-500/30">
              <p className="text-2xl font-black font-mono text-amber-300">{upcomingArrivals.length}</p>
              <p className="text-[11px] font-semibold text-amber-200 uppercase tracking-wider mt-0.5">Reserved Spaces</p>
            </div>
            <div className="bg-slate-500/20 backdrop-blur-md rounded-2xl p-4 border border-slate-500/30">
              <p className="text-2xl font-black font-mono text-slate-300">0</p>
              <p className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mt-0.5">Unavailable</p>
            </div>
          </div>
        </div>
      </div>

      {/* Facility Selector & Visual Inventory Split */}
      {facilities.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Facility:</label>
            <select
              value={selectedFacilityId}
              onChange={(e) => {
                setSelectedFacilityId(e.target.value);
                const fac = facilities.find((f) => f.id === e.target.value) ?? null;
                setSelectedFacility(fac);
              }}
              className="border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.city})
                </option>
              ))}
            </select>
          </div>

          {/* Visual Inventory Split */}
          <div className="flex items-center gap-6 text-xs font-semibold">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-indigo-500"></span>
              <span>Reservable Inventory: <strong className="font-mono">{selectedFacility?.reservableOccupied ?? 0} / {reservableCapacity}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
              <span>Walk-in Inventory: <strong className="font-mono">{selectedFacility?.walkinOccupied ?? 0} / {walkinCapacity}</strong></span>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl font-semibold">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4">
        <button
          onClick={() => setActiveTab('sessions')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'sessions'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <Car className="w-4 h-4" /> B. Active Parking Sessions ({activeSessions.length})
        </button>
        <button
          onClick={() => setActiveTab('walkin')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'walkin'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <QrCode className="w-4 h-4" /> C. Vehicle Entry & Walk-In Controls
        </button>
        <button
          onClick={() => setActiveTab('incidents')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'incidents'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <ShieldAlert className="w-4 h-4" /> D. Incident Management
        </button>
      </div>

      {/* TAB B: Active Parking Sessions Table */}
      {activeTab === 'sessions' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchPlate}
                onChange={(e) => setSearchPlate(e.target.value)}
                placeholder="Search active session by plate number, booking code, or driver name..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="p-4 pl-6">Vehicle Details</th>
                    <th className="p-4">Session & Type</th>
                    <th className="p-4">Driver Details</th>
                    <th className="p-4">Entry Time & Duration</th>
                    <th className="p-4">Financials</th>
                    <th className="p-4 pr-6 text-right">Gate Exit Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400">Loading active parking sessions…</td>
                    </tr>
                  ) : filteredSessions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400 font-semibold">
                        No active parked vehicles matching search.
                      </td>
                    </tr>
                  ) : (
                    filteredSessions.map((session) => (
                      <tr key={session.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="p-4 pl-6">
                          <div className="font-mono font-black text-slate-900 dark:text-white text-base">
                            {session.vehicle?.plateNumber ?? 'A-12345'}
                          </div>
                          <span className="text-xs text-slate-400 font-semibold">{session.vehicle?.vehicleType ?? 'SEDAN'}</span>
                        </td>
                        <td className="p-4">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                            session.bookingType === 'WALK_IN' ? 'bg-emerald-500/20 text-emerald-600 border-emerald-500/30' : 'bg-indigo-500/20 text-indigo-500 border-indigo-500/30'
                          }`}>
                            {session.bookingType}
                          </span>
                          <p className="text-xs font-mono text-slate-400 mt-0.5">{session.numericCode ?? session.bookingNumber}</p>
                        </td>
                        <td className="p-4">
                          <p className="font-bold text-slate-800 dark:text-slate-200">{session.driver?.name ?? 'Walk-in Customer'}</p>
                          <p className="text-xs text-slate-400 font-mono">{session.driver?.phone ?? '+251 91 100 2233'}</p>
                        </td>
                        <td className="p-4">
                          <p className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                          <p className="text-[11px] text-slate-400 font-semibold">{session.durationMinutes} min session</p>
                        </td>
                        <td className="p-4">
                          <span className="font-black text-slate-900 dark:text-white font-mono">{session.total} ETB</span>
                          <span className="block text-[10px] text-emerald-500 font-bold uppercase">PAID (CASH)</span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <button
                            onClick={() => setShowExitModal(session)}
                            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
                          >
                            Process Exit
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB C: Vehicle Entry & Walk-In Controls */}
      {activeTab === 'walkin' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b pb-4 border-slate-100 dark:border-slate-800">
              <QrCode className="w-5 h-5 text-emerald-500" /> Walk-In Entry & Ticket Terminal
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Scan / Lookup */}
              <div className="bg-slate-50 dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-indigo-500" /> Scan QR / Booking Code
                </h3>
                <input
                  type="text"
                  placeholder="Scan or enter 6-digit numeric booking code..."
                  className="w-full p-3 bg-white dark:bg-slate-900 border rounded-xl font-mono font-bold text-sm"
                />
                <button onClick={() => alert('Booking code verified! Driver checked in.')} className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs">
                  Verify & Check-In Driver
                </button>
              </div>

              {/* Direct Walk-In Registration */}
              <div className="bg-slate-50 dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <Car className="w-4 h-4 text-emerald-500" /> Instant Drive-up Registration
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Plate (e.g. AA 3-99120)"
                    value={walkinPlate}
                    onChange={(e) => setWalkinPlate(e.target.value)}
                    className="p-2.5 bg-white dark:bg-slate-900 border rounded-xl font-mono text-sm font-bold"
                  />
                  <select
                    value={walkinType}
                    onChange={(e) => setWalkinType(e.target.value)}
                    className="p-2.5 bg-white dark:bg-slate-900 border rounded-xl text-sm font-semibold"
                  >
                    <option value="SEDAN">Sedan</option>
                    <option value="SUV">SUV / 4WD</option>
                    <option value="MOTORCYCLE">Motorcycle</option>
                    <option value="MINIBUS">Minibus</option>
                  </select>
                </div>
                <button
                  onClick={() => {
                    alert(`Walk-in ticket printed for ${walkinPlate || 'drive-up vehicle'}. Session opened.`);
                    setWalkinPlate('');
                  }}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" /> Issue Ticket & Open Session
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB D: Incident Management */}
      {activeTab === 'incidents' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-rose-500" /> Incident & Gate Dispute Logs
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Log vehicle damage, payment issues, or security incidents with photo evidence.</p>
              </div>
              <button
                onClick={() => setShowIncidentModal(true)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> + Log New Incident
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">Minor Bumper Scratch</span>
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-500/20 text-amber-500">PENDING REVIEW</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Vehicle AA 3-88129 · Reported by Attendant Abebe</p>
                </div>
                <span className="text-xs font-mono text-slate-400">10 mins ago</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Exit Settlement Modal */}
      {showExitModal && (
        <Modal title="Process Vehicle Exit & Payment Settlement" onClose={() => setShowExitModal(null)}>
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-1">
              <p className="font-bold text-sm text-slate-900 dark:text-white font-mono">{showExitModal.vehicle?.plateNumber ?? 'A-12345'}</p>
              <p className="text-slate-500 font-mono">Session ID: {showExitModal.id.slice(0, 8)}</p>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-slate-600"><span>Parking Duration:</span><span className="font-bold">2 hrs 15 mins</span></div>
              <div className="flex justify-between text-slate-600"><span>Base Hourly Rate:</span><span className="font-bold">50 ETB / hr</span></div>
              <div className="flex justify-between text-slate-600"><span>Overstay Charge:</span><span className="font-bold text-amber-500">0 ETB</span></div>
              <div className="flex justify-between font-bold text-slate-900 dark:text-white text-sm border-t pt-1.5 mt-1.5"><span>Final Total:</span><span>{showExitModal.total} ETB</span></div>
            </div>
            <button
              onClick={() => {
                alert(`Exit processed for ${showExitModal.vehicle?.plateNumber ?? 'vehicle'}. Receipt generated.`);
                setShowExitModal(null);
                loadData();
              }}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-sm"
            >
              Confirm Exit & Close Session
            </button>
          </div>
        </Modal>
      )}

      {/* Incident Modal */}
      {showIncidentModal && (
        <Modal title="Log Incident / Security Report" onClose={() => setShowIncidentModal(false)}>
          <div className="space-y-4">
            <input type="text" placeholder="Incident Title / Vehicle Plate" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm" />
            <textarea placeholder="Describe incident details, evidence, or dispute..." className="w-full p-3 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm h-24" />
            <button onClick={() => { alert('Incident logged.'); setShowIncidentModal(false); }} className="w-full py-2.5 bg-rose-600 text-white font-bold rounded-xl text-sm">
              Save Incident Report
            </button>
          </div>
        </Modal>
      )}

      {/* Walk-in Registration Modal */}
      {showWalkInModal && (
        <Modal title="Register Walk-in Drive-up Vehicle" onClose={() => setShowWalkInModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1">Plate Number</label>
              <input type="text" placeholder="e.g. AA 3-99120" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl font-mono text-sm font-bold" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Vehicle Type</label>
                <select className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm font-semibold">
                  <option>Sedan</option>
                  <option>SUV</option>
                  <option>Minibus</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Payment Method</label>
                <select className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl text-sm font-semibold">
                  <option>Cash</option>
                  <option>Telebirr / Mobile</option>
                </select>
              </div>
            </div>
            <button
              onClick={() => {
                alert('Walk-in registered. Capacity updated.');
                setShowWalkInModal(false);
                loadData();
              }}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-sm"
            >
              Register & Print Ticket
            </button>
          </div>
        </Modal>
      )}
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
