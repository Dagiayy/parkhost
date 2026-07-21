"use client";

import { useState } from 'react';
import { 
  Banknote, CalendarDays, Clock, LogIn, LogOut, 
  Wallet, FileText, AlertTriangle, ShieldCheck, CreditCard
} from 'lucide-react';

export default function ShiftCashPage() {
  const [shiftState, setShiftState] = useState<'closed' | 'open'>('open');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Banknote className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">My Shift & Cash</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Manage your daily float, view shift totals, and perform end-of-day settlement.
          </p>
        </div>
        
        {shiftState === 'closed' ? (
          <div className="relative z-10 mt-6 md:mt-0">
            <button 
              onClick={() => setShiftState('open')}
              className="flex items-center px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-xl shadow-lg transition-colors border border-emerald-400"
            >
              <LogIn className="w-5 h-5 mr-2" />
              Start New Shift
            </button>
          </div>
        ) : (
          <div className="relative z-10 mt-6 md:mt-0 flex flex-col items-end">
            <span className="bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full text-sm font-bold border border-emerald-500/30 mb-3 flex items-center">
              <span className="w-2 h-2 rounded-full bg-emerald-400 mr-2 animate-pulse"></span>
              Shift Active
            </span>
            <button 
              onClick={() => setShiftState('closed')}
              className="flex items-center px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl shadow-lg transition-colors backdrop-blur-sm border border-white/20"
            >
              <LogOut className="w-5 h-5 mr-2" />
              End Shift & Settle
            </button>
          </div>
        )}
      </div>

      {shiftState === 'closed' ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 text-center">
          <CalendarDays className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">No Active Shift</h2>
          <p className="text-slate-500 max-w-md mx-auto mb-8">
            You must start a shift and record your opening cash float before processing vehicles.
          </p>
          <div className="max-w-xs mx-auto text-left space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Opening Cash Float ($)</label>
              <input type="number" defaultValue="50.00" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-lg focus:ring-2 focus:ring-emerald-500 outline-none text-center" />
            </div>
            <button 
              onClick={() => setShiftState('open')}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition-colors"
            >
              Open Register
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Stats */}
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-slate-900">Expected Cash in Drawer</h3>
                  <Wallet className="w-5 h-5 text-emerald-500" />
                </div>
                <div className="text-4xl font-bold text-slate-900 mb-2">$185.00</div>
                <div className="text-sm text-slate-500 space-y-1 mt-4 pt-4 border-t border-slate-100">
                  <div className="flex justify-between"><span>Opening Float:</span> <span>$50.00</span></div>
                  <div className="flex justify-between text-emerald-600 font-medium"><span>Cash Collected:</span> <span>+$135.00</span></div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-slate-900">Digital / Card Payments</h3>
                  <CreditCard className="w-5 h-5 text-emerald-500" />
                </div>
                <div className="text-4xl font-bold text-slate-900 mb-2">$340.50</div>
                <div className="text-sm text-slate-500 space-y-1 mt-4 pt-4 border-t border-slate-100">
                  <div className="flex justify-between"><span>Credit Card POS:</span> <span>$210.00</span></div>
                  <div className="flex justify-between text-emerald-600 font-medium"><span>Mobile App Payments:</span> <span>$130.50</span></div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-bold text-slate-900">Recent Transactions</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {[
                  { id: 'TX-101', time: '14:22', type: 'Exit Payment', amount: '$15.00', method: 'Cash' },
                  { id: 'TX-100', time: '13:45', type: 'Walk-in Prepaid', amount: '$8.00', method: 'Credit Card' },
                  { id: 'TX-099', time: '13:10', type: 'Overstay Penalty', amount: '$5.50', method: 'Cash' },
                ].map(tx => (
                  <div key={tx.id} className="p-4 flex justify-between items-center hover:bg-slate-50 transition-colors">
                    <div>
                      <div className="font-bold text-slate-900">{tx.type}</div>
                      <div className="text-xs text-slate-500 font-mono">{tx.id} • {tx.time}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-900">{tx.amount}</div>
                      <div className={`text-xs font-bold px-2 py-0.5 rounded mt-1 inline-block ${
                        tx.method === 'Cash' ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {tx.method}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
                <button className="text-sm font-bold text-emerald-600 hover:underline">View All Transactions</button>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-bold text-slate-900 mb-4 flex items-center">
                <ShieldCheck className="w-5 h-5 mr-2 text-slate-400" />
                Shift Details
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-bold mb-1">Attendant ID</p>
                  <p className="font-mono text-slate-900">ST-001 (John Davis)</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-bold mb-1">Started At</p>
                  <p className="font-medium text-slate-900">08:00 AM</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-bold mb-1">Duration</p>
                  <p className="font-medium text-slate-900 flex items-center">
                    <Clock className="w-4 h-4 mr-1 text-slate-400" /> 6h 30m
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 rounded-2xl border border-amber-200 shadow-sm p-6">
              <h3 className="font-bold text-amber-900 mb-2 flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2 text-amber-600" />
                Cash Discrepancy?
              </h3>
              <p className="text-sm text-amber-800/80 mb-4">
                If your physical drawer count does not match the expected $185.00, you must report the difference before closing your shift.
              </p>
              <button className="w-full py-2 bg-white hover:bg-amber-100 text-amber-700 font-bold rounded-lg border border-amber-300 transition-colors">
                Report Difference
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
