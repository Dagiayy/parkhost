"use client";

import { useEffect, useState } from 'react';
import { 
  ScanLine, QrCode, Search, Car, CheckCircle2, FileText, RefreshCw, AlertCircle
} from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import {
  checkInByCode,
  checkInByPlate,
  checkInByQr,
  registerWalkIn,
  ParkingSession,
} from '@/lib/sessions';

export default function VehicleEntryPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'manual' | 'walk-in' | 'scan'>('manual');

  // Input states
  const [code, setCode] = useState('');
  const [plate, setPlate] = useState('');
  const [walkinPlate, setWalkinPlate] = useState('');
  const [walkinVehicle, setWalkinVehicle] = useState('SEDAN');

  const [loading, setLoading] = useState(false);
  const [lastSession, setLastSession] = useState<ParkingSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) {
          setFacilityId(res.facilities[0].id);
        }
      } catch (err) {
        console.error('Failed loading facilities', err);
      }
    })();
  }, []);

  const handleCodeCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await checkInByCode(code.trim(), facilityId);
      setLastSession(res.session);
      setCode('');
    } catch (err: any) {
      setError(err.message ?? 'Check-in failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePlateCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await checkInByPlate(plate.trim(), facilityId);
      setLastSession(res.session);
      setPlate('');
    } catch (err: any) {
      setError(err.message ?? 'Plate check-in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await registerWalkIn(facilityId, walkinPlate.trim(), walkinVehicle);
      setLastSession(res.session);
      setWalkinPlate('');
    } catch (err: any) {
      setError(err.message ?? 'Walk-in registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <ScanLine className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Gate Check-In & Entry</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Process reservation check-ins (by 6-digit code or plate) and register walk-in arrivals (Rule #10 single session).
          </p>
        </div>
      </div>

      {/* Facility Selector */}
      {facilities.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
          <label className="text-sm font-bold text-slate-700">Gate Facility:</label>
          <select
            value={facilityId}
            onChange={(e) => setFacilityId(e.target.value)}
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
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="flex border-b border-slate-100 bg-slate-50">
              <button 
                onClick={() => setActiveTab('manual')}
                className={`flex-1 py-4 font-bold text-sm tracking-wide transition-all ${
                  activeTab === 'manual' ? 'bg-white text-emerald-700 border-b-2 border-emerald-600' : 'text-slate-500'
                }`}
              >
                Code / Plate Search
              </button>
              <button 
                onClick={() => setActiveTab('walk-in')}
                className={`flex-1 py-4 font-bold text-sm tracking-wide transition-all ${
                  activeTab === 'walk-in' ? 'bg-white text-emerald-700 border-b-2 border-emerald-600' : 'text-slate-500'
                }`}
              >
                Walk-In Entry
              </button>
            </div>

            <div className="p-8">
              {activeTab === 'manual' && (
                <div className="max-w-md mx-auto py-4 space-y-6">
                  {/* Code Check-In */}
                  <form onSubmit={handleCodeCheckIn} className="space-y-3">
                    <label className="block text-sm font-bold text-slate-700">Check-In by 6-Digit Code</label>
                    <div className="relative flex gap-2">
                      <input 
                        required
                        type="text" 
                        placeholder="e.g. 849201" 
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-lg font-bold focus:ring-2 focus:ring-emerald-500 outline-none uppercase" 
                      />
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md disabled:opacity-50"
                      >
                        {loading ? 'Processing...' : 'Check In'}
                      </button>
                    </div>
                  </form>

                  <div className="flex items-center">
                    <div className="flex-1 h-px bg-slate-200"></div>
                    <span className="px-4 text-xs font-bold text-slate-400 uppercase">OR</span>
                    <div className="flex-1 h-px bg-slate-200"></div>
                  </div>

                  {/* Plate Check-In */}
                  <form onSubmit={handlePlateCheckIn} className="space-y-3">
                    <label className="block text-sm font-bold text-slate-700">Check-In by License Plate</label>
                    <div className="relative flex gap-2">
                      <input 
                        required
                        type="text" 
                        placeholder="e.g. AA-12345" 
                        value={plate}
                        onChange={(e) => setPlate(e.target.value)}
                        className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-lg font-bold focus:ring-2 focus:ring-emerald-500 outline-none uppercase" 
                      />
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md disabled:opacity-50"
                      >
                        {loading ? 'Processing...' : 'Search Plate'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'walk-in' && (
                <form onSubmit={handleWalkInSubmit} className="space-y-6 max-w-md mx-auto py-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">License Plate Number</label>
                    <input
                      required
                      type="text"
                      placeholder="e.g. ET-98765"
                      value={walkinPlate}
                      onChange={(e) => setWalkinPlate(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-lg font-bold focus:ring-2 focus:ring-emerald-500 outline-none uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Vehicle Type</label>
                    <select
                      value={walkinVehicle}
                      onChange={(e) => setWalkinVehicle(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-emerald-500 outline-none"
                    >
                      <option value="SEDAN">Sedan</option>
                      <option value="SUV">SUV / Crossover</option>
                      <option value="SMALL_CAR">Compact Car</option>
                      <option value="MOTORCYCLE">Motorcycle</option>
                      <option value="MINIBUS">Minibus</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center text-base disabled:opacity-50"
                  >
                    <FileText className="w-5 h-5 mr-2" />
                    {loading ? 'Registering...' : 'Register Walk-In & Start Session'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar: Last Checked-In Session */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl shadow-sm p-6 text-white relative overflow-hidden">
            <h3 className="font-bold text-lg mb-6 relative z-10">Last Active Gate Entry</h3>
            
            {lastSession ? (
              <div className="space-y-4 relative z-10 text-sm">
                <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                  <span className="text-slate-400">Status</span>
                  <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded text-xs font-bold uppercase">
                    {lastSession.status}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                  <span className="text-slate-400">Plate</span>
                  <span className="font-mono font-bold text-lg">{lastSession.plateNumber}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                  <span className="text-slate-400">Entry Type</span>
                  <span className="font-medium text-slate-200">{lastSession.entryType}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Time In</span>
                  <span className="font-medium text-slate-200">
                    {new Date(lastSession.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-slate-400 text-sm py-8 text-center">No recent entry processed yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
