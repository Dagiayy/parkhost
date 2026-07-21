"use client";

import { useState } from 'react';
import { 
  LogOut, QrCode, Search, Car, Clock, ShieldAlert, 
  CreditCard, Banknote, Receipt, AlertTriangle, ArrowRight
} from 'lucide-react';

export default function VehicleExitPage() {
  const [activeTab, setActiveTab] = useState<'scan' | 'manual'>('scan');
  const [sessionFound, setSessionFound] = useState(false);

  // Mocks for condition capture
  const [hasDamage, setHasDamage] = useState(false);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <LogOut className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Vehicle Exit</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Process departures, calculate overstay charges, and collect final payments.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Interface */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="flex border-b border-slate-100 bg-slate-50">
              <button 
                onClick={() => setActiveTab('scan')}
                className={`flex-1 py-4 font-bold text-sm tracking-wide transition-all ${
                  activeTab === 'scan' ? 'bg-white text-emerald-700 border-b-2 border-emerald-600' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Scan Ticket / QR
              </button>
              <button 
                onClick={() => setActiveTab('manual')}
                className={`flex-1 py-4 font-bold text-sm tracking-wide transition-all ${
                  activeTab === 'manual' ? 'bg-white text-emerald-700 border-b-2 border-emerald-600' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Manual Search
              </button>
            </div>

            <div className="p-8">
              {!sessionFound ? (
                <>
                  {activeTab === 'scan' && (
                    <div className="flex flex-col items-center justify-center py-12">
                      <div 
                        onClick={() => setSessionFound(true)}
                        className="relative w-64 h-64 border-4 border-dashed border-emerald-200 rounded-3xl flex items-center justify-center bg-emerald-50/50 mb-6 group cursor-pointer hover:border-emerald-400 hover:bg-emerald-50 transition-all"
                      >
                        <QrCode className="w-24 h-24 text-emerald-300 group-hover:text-emerald-500 transition-colors" />
                        <div className="absolute inset-0 border-4 border-emerald-500 rounded-3xl opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"></div>
                      </div>
                      <h3 className="text-xl font-bold text-slate-800 mb-2">Scan to Checkout</h3>
                      <p className="text-slate-500 text-center max-w-sm mb-6">Point the camera at the driver's QR code or paper ticket to locate their session.</p>
                    </div>
                  )}

                  {activeTab === 'manual' && (
                    <div className="max-w-md mx-auto py-8 space-y-6">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Enter Booking Code</label>
                        <div className="relative">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                          <input 
                            type="text" 
                            placeholder="e.g. BK-90210" 
                            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-lg focus:ring-2 focus:ring-emerald-500 outline-none uppercase" 
                          />
                        </div>
                      </div>
                      <div className="flex items-center">
                        <div className="flex-1 h-px bg-slate-200"></div>
                        <span className="px-4 text-sm font-bold text-slate-400 uppercase">OR</span>
                        <div className="flex-1 h-px bg-slate-200"></div>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Search by License Plate</label>
                        <div className="relative">
                          <Car className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                          <input 
                            type="text" 
                            placeholder="e.g. AA-12345" 
                            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-lg focus:ring-2 focus:ring-emerald-500 outline-none uppercase" 
                          />
                        </div>
                      </div>
                      <button 
                        onClick={() => setSessionFound(true)}
                        className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md transition-colors"
                      >
                        Find Session
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="animate-in fade-in zoom-in-95 duration-300">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-2xl font-bold text-slate-900">Session Found</h3>
                    <button 
                      onClick={() => setSessionFound(false)}
                      className="text-sm font-medium text-slate-500 hover:text-slate-800"
                    >
                      Clear & Search Again
                    </button>
                  </div>
                  
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 mb-8">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                      <div>
                        <p className="text-sm font-medium text-slate-500 mb-1">Booking ID</p>
                        <p className="font-bold text-slate-900">BK-90210</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-500 mb-1">License Plate</p>
                        <p className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 inline-block">AA-12345</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-500 mb-1">Time In</p>
                        <p className="font-bold text-slate-900">14:00 (Today)</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-500 mb-1">Booked Until</p>
                        <p className="font-bold text-slate-900">16:00 (Today)</p>
                      </div>
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 mb-4">Payment Breakdown</h3>
                  
                  <div className="bg-white border border-red-200 rounded-2xl p-6 mb-8 shadow-sm">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center">
                        <div className="bg-red-100 p-2 rounded-lg mr-3">
                          <AlertTriangle className="w-5 h-5 text-red-600" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900">Overstay Detected</h4>
                          <p className="text-sm text-slate-500">Vehicle exceeded booked duration by 1h 15m.</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3 pt-4 border-t border-slate-100">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Base Booking Fee (Paid)</span>
                        <span className="font-medium text-slate-400 line-through">$8.00</span>
                      </div>
                      <div className="flex justify-between text-sm font-medium text-red-600">
                        <span>Overstay Penalty (1h 15m)</span>
                        <span>$5.50</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold text-slate-900 pt-3 border-t border-slate-100">
                        <span>Balance Due</span>
                        <span>$5.50</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4">
                    <button className="flex-1 py-3.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-xl border border-emerald-200 transition-colors flex items-center justify-center">
                      <Banknote className="w-5 h-5 mr-2" />
                      Collect Cash
                    </button>
                    <button className="flex-1 py-3.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-xl border border-emerald-200 transition-colors flex items-center justify-center">
                      <CreditCard className="w-5 h-5 mr-2" />
                      Card / Digital
                    </button>
                  </div>
                  
                  <button className="w-full mt-4 py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-lg transition-colors flex items-center justify-center">
                    <LogOut className="w-5 h-5 mr-2" />
                    Close Session & Generate Receipt
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-emerald-900 mb-2 flex items-center">
              <Clock className="w-5 h-5 mr-2 text-emerald-600" />
              Live Status
            </h3>
            <p className="text-sm text-emerald-800/80 mb-4">
              Current Time: <strong>17:15</strong>
            </p>
            <div className="flex justify-between items-center text-sm mb-2">
              <span className="text-emerald-900 font-medium">Available Spaces</span>
              <span className="font-bold bg-white px-2 py-0.5 rounded shadow-sm text-emerald-700">42</span>
            </div>
            <p className="text-xs text-emerald-600">Completing an exit will automatically update available capacity across the platform.</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center">
              <ShieldAlert className="w-5 h-5 mr-2 text-slate-400" />
              Incident Report
            </h3>
            <p className="text-sm text-slate-500 mb-4">
              Did an incident occur during checkout (e.g. disputed charges, barrier malfunction)?
            </p>
            <button className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium rounded-lg border border-slate-200 transition-colors">
              Log Incident
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
