"use client";

import { useEffect, useState } from 'react';
import { 
  Banknote, CalendarDays, Clock, LogIn, LogOut, 
  Wallet, AlertTriangle, ShieldCheck, RefreshCw
} from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import {
  getCurrentAttendantShift,
  startAttendantShift,
  endAttendantShift,
  AttendantShift,
} from '@/lib/analytics';

export default function ShiftCashPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [currentShift, setCurrentShift] = useState<AttendantShift | null>(null);
  
  const [initialFloatInput, setInitialFloatInput] = useState<string>('50');
  const [physicalCashInput, setPhysicalCashInput] = useState<string>('50');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShiftData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [facRes, shiftRes] = await Promise.all([
        listMyFacilities().catch(() => ({ facilities: [] })),
        getCurrentAttendantShift().catch(() => ({ shift: null })),
      ]);
      setFacilities(facRes.facilities);
      if (facRes.facilities.length > 0 && !selectedFacilityId) {
        setSelectedFacilityId(facRes.facilities[0].id);
      }
      setCurrentShift(shiftRes.shift);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load shift data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShiftData();
  }, []);

  const handleStartShift = async () => {
    if (!selectedFacilityId) {
      alert('Please select a facility');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await startAttendantShift(selectedFacilityId, parseFloat(initialFloatInput));
      setCurrentShift(res.shift);
    } catch (err: any) {
      setError(err.message ?? 'Failed to start shift');
    } finally {
      setLoading(false);
    }
  };

  const handleEndShift = async () => {
    if (!currentShift) return;
    setLoading(true);
    setError(null);
    try {
      const res = await endAttendantShift(currentShift.id, parseFloat(physicalCashInput));
      setCurrentShift(res.shift);
      alert(`Shift closed. Drawer variance: ${res.shift.cashVariance ?? '0.00'} ETB`);
    } catch (err: any) {
      setError(err.message ?? 'Failed to end shift');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Banknote className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">My Shift & Cash Reconciliation</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Manage daily cash float, track drawer variance under Rule #9 reconciliation.
          </p>
        </div>
        
        <div className="relative z-10 mt-6 md:mt-0 flex items-center gap-2">
          <button
            onClick={loadShiftData}
            className="flex items-center px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/20 transition-colors backdrop-blur-sm text-sm"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      {/* Shift State: CLOSED / NO ACTIVE SHIFT */}
      {(!currentShift || currentShift.status === 'CLOSED') ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 text-center max-w-xl mx-auto space-y-6">
          <CalendarDays className="w-16 h-16 text-slate-300 mx-auto" />
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-1">No Active Shift</h2>
            <p className="text-slate-500 text-sm">
              Open your shift register and specify initial cash float to begin operations.
            </p>
          </div>

          <div className="text-left space-y-4 pt-2">
            {facilities.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Facility</label>
                <select
                  value={selectedFacilityId}
                  onChange={(e) => setSelectedFacilityId(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2.5 text-sm bg-slate-50 font-medium text-slate-800"
                >
                  {facilities.map((f) => (
                    <option key={f.id} value={f.id}>{f.name} ({f.city})</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Opening Cash Float (ETB)</label>
              <input
                type="number"
                value={initialFloatInput}
                onChange={(e) => setInitialFloatInput(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-lg focus:ring-2 focus:ring-emerald-500 outline-none text-center"
              />
            </div>
            
            <button 
              onClick={handleStartShift}
              disabled={loading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
            >
              <LogIn className="w-5 h-5" /> Open Shift Register
            </button>
          </div>
        </div>
      ) : (
        /* Shift State: ACTIVE */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
              <div className="flex justify-between items-center border-b pb-4">
                <div>
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full">
                    Active Shift
                  </span>
                  <h3 className="font-bold text-slate-900 text-lg mt-1">Shift ID: {currentShift.id.slice(0, 8)}</h3>
                </div>
                <Clock className="w-6 h-6 text-slate-400" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-500 font-bold uppercase">Initial Float</span>
                  <p className="text-2xl font-bold font-mono text-slate-900 mt-1">{currentShift.initialCashFloat} ETB</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-500 font-bold uppercase">Started At</span>
                  <p className="text-sm font-semibold text-slate-800 mt-1">{new Date(currentShift.startedAt).toLocaleString()}</p>
                </div>
              </div>
            </div>

            {/* End Shift Form */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Close Shift & Reconcile Cash</h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Physical Cash Count in Drawer (ETB)</label>
                <input
                  type="number"
                  value={physicalCashInput}
                  onChange={(e) => setPhysicalCashInput(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <button
                onClick={handleEndShift}
                disabled={loading}
                className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
              >
                <LogOut className="w-5 h-5" /> End Shift & Settle Drawer
              </button>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-3">
              <h3 className="font-bold text-slate-900 flex items-center">
                <ShieldCheck className="w-5 h-5 mr-2 text-slate-400" /> Attendant Policy
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Rule #9 Drawer Reconciliation: Cash float discrepancies will be automatically logged into the audit ledger upon shift closure.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
