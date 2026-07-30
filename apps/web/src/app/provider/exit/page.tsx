"use client";

import { useState } from 'react';
import { LogOut, Search, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { checkOutSession, ParkingSession } from '@/lib/sessions';

export default function VehicleExitPage() {
  const [sessionIdInput, setSessionIdInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [loading, setLoading] = useState(false);
  const [completedSession, setCompletedSession] = useState<ParkingSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCheckOutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!sessionIdInput.trim()) {
      setError('Please enter a valid Session ID.');
      return;
    }
    setLoading(true);
    try {
      const res = await checkOutSession(sessionIdInput.trim(), paymentMethod);
      setCompletedSession(res.session);
      setSessionIdInput('');
    } catch (err: any) {
      setError(err.message ?? 'Check-out failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12 text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase tracking-widest">
              Exit Gate Terminal
            </span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">Vehicle Check-Out & Overstay Settlement</h1>
          <p className="text-slate-400 mt-1 text-sm">Process vehicle departures, compute overstay penalties, and release spot capacity.</p>
        </div>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold p-4 rounded-2xl flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl rounded-3xl shadow-xl p-8 space-y-6">
            <h2 className="text-lg font-bold text-white uppercase tracking-wider border-b border-slate-800 pb-4">Process Departure</h2>
            
            <form onSubmit={handleCheckOutSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Session ID or Booking Code</label>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input 
                    required
                    type="text" 
                    placeholder="Enter Session UUID or Booking Code" 
                    value={sessionIdInput}
                    onChange={(e) => setSessionIdInput(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 bg-slate-950/60 border border-slate-800 rounded-2xl font-mono text-base text-white focus:border-emerald-500 outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 py-3.5 bg-slate-950/60 border border-slate-800 rounded-2xl text-xs font-bold text-white focus:border-emerald-500 outline-none"
                >
                  <option value="CASH" className="bg-slate-900">Cash Payment (Attendant Record)</option>
                  <option value="TELEBIRR" className="bg-slate-900">Telebirr Mobile Money</option>
                  <option value="CBE_BIRR" className="bg-slate-900">CBE Birr Mobile Banking</option>
                  <option value="CARD" className="bg-slate-900">Bank Card Terminal</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center text-xs uppercase tracking-wider disabled:opacity-50"
              >
                <LogOut className="w-4 h-4 mr-2" />
                {loading ? 'Processing Check-Out...' : 'Complete Departure & Release Capacity'}
              </button>
            </form>
          </div>
        </div>

        {/* Sidebar: Completed Session Details */}
        <div className="space-y-6">
          <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl rounded-3xl shadow-xl p-6 relative overflow-hidden">
            <h3 className="font-bold text-white text-sm mb-6 flex items-center gap-2 border-b border-slate-800 pb-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Completed Departure Receipt
            </h3>
            {completedSession ? (
              <div className="space-y-3 text-xs font-semibold">
                <div className="flex justify-between pb-2 border-b border-slate-800">
                  <span className="text-slate-400">Plate Number</span>
                  <span className="font-mono font-bold text-emerald-400">{completedSession.plateNumber}</span>
                </div>
                <div className="flex justify-between pb-2 border-b border-slate-800">
                  <span className="text-slate-400">Session Status</span>
                  <span className="text-emerald-400 font-bold uppercase">{completedSession.status}</span>
                </div>
                <div className="flex justify-between pb-2 border-b border-slate-800">
                  <span className="text-slate-400">Exit Timestamp</span>
                  <span className="font-mono text-slate-200">
                    {completedSession.checkOutTime ? new Date(completedSession.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                  </span>
                </div>
                {completedSession.totalPrice && (
                  <div className="flex justify-between pt-3 border-t border-slate-800 text-sm font-black">
                    <span className="text-slate-200">Total Settled</span>
                    <span className="text-emerald-400 font-mono">{completedSession.totalPrice} ETB</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-500 text-xs py-10 text-center font-semibold">
                No recent departure processed.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
