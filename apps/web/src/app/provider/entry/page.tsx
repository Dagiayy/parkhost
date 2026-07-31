"use client";

import { useEffect, useState } from 'react';
import { ScanLine, FileText, AlertCircle, CheckCircle2, Sparkles, Car } from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import {
  checkInByCode,
  checkInByPlate,
  registerWalkIn,
  ParkingSession,
} from '@/lib/sessions';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

export default function VehicleEntryPage() {
  const { t } = useLanguage();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'manual' | 'walk-in'>('manual');

  // Input states
  const [code, setCode] = useState('');
  const [plate, setPlate] = useState('');
  const [walkinPlate, setWalkinPlate] = useState('');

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
      const res = await registerWalkIn(facilityId, walkinPlate.trim());
      setLastSession(res.session);
      setWalkinPlate('');
    } catch (err: any) {
      setError(err.message ?? 'Walk-in registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12 ${
      isDark ? 'text-slate-100' : 'text-slate-900'
    }`}>
      {/* Header */}
      <div className={`flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b pb-6 ${
        isDark ? 'border-slate-800/80' : 'border-slate-200'
      }`}>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 uppercase tracking-widest">
              Entry Gate Terminal
            </span>
          </div>
          <h1 className={`text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Vehicle Check-In & Gate Verification</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Validate 6-digit reservation passcodes, plate lookups, or issue Rule #10 walk-in tickets.</p>
        </div>

        {facilities.length > 0 && (
          <div className={`border rounded-2xl p-2 px-4 flex items-center gap-3 ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Gate:</span>
            <select
              value={facilityId}
              onChange={(e) => setFacilityId(e.target.value)}
              className="bg-transparent text-xs font-bold outline-none cursor-pointer"
            >
              {facilities.map((f) => (
                <option key={f.id} value={f.id} className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>
                  {f.name} ({f.city})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-semibold p-4 rounded-2xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className={`border rounded-3xl shadow-xl overflow-hidden ${
            isDark ? 'bg-slate-900/80 border-slate-800/80 backdrop-blur-xl' : 'bg-white border-slate-200'
          }`}>
            <div className={`flex border-b p-1.5 gap-2 ${
              isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-100 bg-slate-50'
            }`}>
              <button 
                onClick={() => setActiveTab('manual')}
                className={`flex-1 py-3 rounded-2xl font-bold text-xs tracking-wider uppercase transition-all ${
                  activeTab === 'manual' 
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/20' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Reservation Code / Plate
              </button>
              <button 
                onClick={() => setActiveTab('walk-in')}
                className={`flex-1 py-3 rounded-2xl font-bold text-xs tracking-wider uppercase transition-all ${
                  activeTab === 'walk-in' 
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/20' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Walk-In Ticket
              </button>
            </div>

            <div className="p-8">
              {activeTab === 'manual' && (
                <div className="max-w-md mx-auto py-2 space-y-6">
                  {/* Code Check-In */}
                  <form onSubmit={handleCodeCheckIn} className="space-y-3">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">6-Digit Passcode Verification</label>
                    <div className="relative flex gap-2">
                      <input 
                        required
                        type="text" 
                        placeholder="e.g. 849201" 
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        className={`flex-1 px-4 py-3.5 border rounded-2xl font-mono text-xl font-bold text-emerald-500 focus:border-emerald-500 outline-none tracking-widest text-center ${
                          isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                        }`} 
                      />
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/20 disabled:opacity-50 text-xs uppercase tracking-wider"
                      >
                        {loading ? 'Validating...' : 'Verify Passcode'}
                      </button>
                    </div>
                  </form>

                  <div className="flex items-center">
                    <div className={`flex-1 h-px ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}></div>
                    <span className="px-4 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">OR</span>
                    <div className={`flex-1 h-px ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}></div>
                  </div>

                  {/* Plate Check-In */}
                  <form onSubmit={handlePlateCheckIn} className="space-y-3">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">License Plate Lookup</label>
                    <div className="relative flex gap-2">
                      <input 
                        required
                        type="text" 
                        placeholder="e.g. AA-12345" 
                        value={plate}
                        onChange={(e) => setPlate(e.target.value)}
                        className={`flex-1 px-4 py-3.5 border rounded-2xl font-mono text-xl font-bold focus:border-emerald-500 outline-none uppercase tracking-wider text-center ${
                          isDark ? 'bg-slate-950/60 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`} 
                      />
                      <button
                        type="submit"
                        disabled={loading}
                        className={`px-6 py-3.5 font-bold rounded-2xl shadow-md disabled:opacity-50 text-xs uppercase tracking-wider ${
                          isDark ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-900 hover:bg-slate-800 text-white'
                        }`}
                      >
                        {loading ? 'Searching...' : 'Search Plate'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'walk-in' && (
                <form onSubmit={handleWalkInSubmit} className="space-y-6 max-w-md mx-auto py-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">License Plate Number</label>
                    <input
                      required
                      type="text"
                      placeholder="e.g. ET-98765"
                      value={walkinPlate}
                      onChange={(e) => setWalkinPlate(e.target.value)}
                      className={`w-full px-4 py-3.5 border rounded-2xl font-mono text-xl font-bold focus:border-emerald-500 outline-none uppercase tracking-wider text-center ${
                        isDark ? 'bg-slate-950/60 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center text-xs uppercase tracking-wider disabled:opacity-50"
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    {loading ? 'Processing...' : 'Register Walk-In & Open Gate'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar: Last Checked-In Session */}
        <div className="space-y-6">
          <div className={`border rounded-3xl shadow-xl p-6 relative overflow-hidden ${
            isDark ? 'bg-slate-900/80 border-slate-800/80 backdrop-blur-xl' : 'bg-white border-slate-200'
          }`}>
            <h3 className={`font-bold text-sm mb-6 flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Recent Gate Admission
            </h3>
            
            {lastSession ? (
              <div className="space-y-4 text-xs font-semibold">
                <div className={`flex justify-between items-center pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                  <span className="text-slate-400">Status</span>
                  <span className="bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase">
                    {lastSession.status}
                  </span>
                </div>
                <div className={`flex justify-between items-center pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                  <span className="text-slate-400">Vehicle Plate</span>
                  <span className="font-mono font-black text-lg text-emerald-500">{lastSession.plateNumber}</span>
                </div>
                <div className={`flex justify-between items-center pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                  <span className="text-slate-400">Entry Type</span>
                  <span className="font-medium">{lastSession.bookingId ? 'Reservation' : 'Walk-In'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Time In</span>
                  <span className="font-medium">
                    {new Date((lastSession as any).entryTime || (lastSession as any).checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-slate-400 text-xs py-10 text-center font-semibold">
                No recent gate entry registered.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
