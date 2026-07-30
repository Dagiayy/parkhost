"use client";

import { useState } from 'react';
import { 
  LogOut, Search, Car, Clock, ShieldAlert, 
  CreditCard, Banknote, AlertTriangle
} from 'lucide-react';
import { checkOutSession, CheckedOutSession } from '@/lib/sessions';

export default function VehicleExitPage() {
  const [sessionIdInput, setSessionIdInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [loading, setLoading] = useState(false);
  const [completedSession, setCompletedSession] = useState<CheckedOutSession | null>(null);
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
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <LogOut className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Gate Check-Out & Exit</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Process vehicle departures, evaluate overstay penalties, collect payments, and release capacity.
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 space-y-6">
            <h2 className="text-xl font-bold text-slate-900">Check-Out Active Session</h2>
            
            <form onSubmit={handleCheckOutSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Session ID or Booking Code</label>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input 
                    required
                    type="text" 
                    placeholder="Enter Session UUID or Booking Code" 
                    value={sessionIdInput}
                    onChange={(e) => setSessionIdInput(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-base focus:ring-2 focus:ring-emerald-500 outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="CASH">Cash Payment (Attendant Record)</option>
                  <option value="MOBILE_MONEY">Mobile Money (Telebirr, CBE Birr, etc.)</option>
                  <option value="BANK">Bank Transfer / Card</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center text-base disabled:opacity-50"
              >
                <LogOut className="w-5 h-5 mr-2" />
                {loading ? 'Processing Check-Out...' : 'Complete Departure & Release Space'}
              </button>
            </form>
          </div>
        </div>

        {/* Sidebar: Completed Session Details */}
        <div className="space-y-6">
          <div className="bg-slate-900 rounded-2xl p-6 text-white space-y-4">
            <h3 className="font-bold text-lg border-b border-slate-700 pb-3">Completed Exit Summary</h3>
            {completedSession ? (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Plate Number</span>
                  <span className="font-mono font-bold">{completedSession.plateNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Status</span>
                  <span className="text-emerald-400 font-bold">{completedSession.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Time Out</span>
                  <span className="font-mono">
                    {completedSession.exitTime ? new Date(completedSession.exitTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Duration</span>
                  <span className="font-mono">{Math.round(completedSession.durationMinutes)} min</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-700 text-base font-bold">
                  <span>Total Charged</span>
                  <span className="text-emerald-400">{completedSession.charge} ETB</span>
                </div>
              </div>
            ) : (
              <p className="text-slate-400 text-sm py-6 text-center">No completed check-out yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
