"use client";

import { useState } from 'react';
import { 
  ScanLine, QrCode, CreditCard, Search, Car, User, MapPin, 
  Clock, ShieldAlert, CheckCircle2, Camera, CameraIcon, FileText
} from 'lucide-react';

export default function VehicleEntryPage() {
  const [activeTab, setActiveTab] = useState<'scan' | 'walk-in' | 'manual'>('scan');

  // Mocks for condition capture
  const [hasDamage, setHasDamage] = useState(false);
  const [photoCaptured, setPhotoCaptured] = useState(false);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <ScanLine className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Vehicle Entry</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Process arrivals, scan booking QR codes, and register walk-in customers.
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
                Scan QR Code
              </button>
              <button 
                onClick={() => setActiveTab('manual')}
                className={`flex-1 py-4 font-bold text-sm tracking-wide transition-all ${
                  activeTab === 'manual' ? 'bg-white text-emerald-700 border-b-2 border-emerald-600' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Manual Entry
              </button>
              <button 
                onClick={() => setActiveTab('walk-in')}
                className={`flex-1 py-4 font-bold text-sm tracking-wide transition-all ${
                  activeTab === 'walk-in' ? 'bg-white text-emerald-700 border-b-2 border-emerald-600' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Walk-in Registration
              </button>
            </div>

            <div className="p-8">
              {activeTab === 'scan' && (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="relative w-64 h-64 border-4 border-dashed border-emerald-200 rounded-3xl flex items-center justify-center bg-emerald-50/50 mb-6 group cursor-pointer hover:border-emerald-400 hover:bg-emerald-50 transition-all">
                    <QrCode className="w-24 h-24 text-emerald-300 group-hover:text-emerald-500 transition-colors" />
                    <div className="absolute inset-0 border-4 border-emerald-500 rounded-3xl opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"></div>
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">Scan Customer Ticket</h3>
                  <p className="text-slate-500 text-center max-w-sm mb-6">Point the camera at the QR code on the driver's mobile app or printed ticket.</p>
                  <button className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 transition-all flex items-center">
                    <Camera className="w-5 h-5 mr-2" />
                    Activate Camera
                  </button>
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
                  <button className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md transition-colors">
                    Search Booking
                  </button>
                </div>
              )}

              {activeTab === 'walk-in' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">License Plate (Required)</label>
                      <input type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase focus:ring-2 focus:ring-emerald-500 outline-none" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Vehicle Type</label>
                      <select className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none">
                        <option>Standard Car</option>
                        <option>SUV / Truck</option>
                        <option>Motorcycle</option>
                        <option>EV (Needs Charging)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Expected Duration</label>
                      <select className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none">
                        <option>1 Hour</option>
                        <option>2 Hours</option>
                        <option>3 Hours</option>
                        <option>Full Day</option>
                        <option>Open Ended</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Payment Method</label>
                      <select className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none">
                        <option>Pay on Exit (Cash/Card)</option>
                        <option>Prepaid Cash</option>
                        <option>Prepaid Card</option>
                        <option>Mobile Money</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Driver Phone (Optional - For Digital Ticket & App Invite)</label>
                    <div className="flex gap-3">
                      <input type="tel" className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" placeholder="+1 ..." />
                      <button className="px-4 py-2 bg-emerald-50 text-emerald-700 font-bold rounded-xl border border-emerald-200 hover:bg-emerald-100 transition-colors whitespace-nowrap">
                        Send App Invite
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">Entering a phone number allows the customer to track their session and easily convert to a registered app user.</p>
                  </div>

                  <div className="pt-4 flex justify-end">
                    <button className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 transition-all flex items-center">
                      <FileText className="w-5 h-5 mr-2" />
                      Generate Ticket & Open Session
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar: Vehicle Condition & Receipt */}
        <div className="space-y-6">
          
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center">
              <ShieldAlert className="w-5 h-5 mr-2 text-amber-500" />
              Condition Check
            </h3>
            
            <div className="space-y-4">
              <label className="flex items-start space-x-3 cursor-pointer group">
                <div className="mt-0.5">
                  <input type="checkbox" checked={hasDamage} onChange={(e) => setHasDamage(e.target.checked)} className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500" />
                </div>
                <div>
                  <span className="block text-sm font-medium text-slate-700 group-hover:text-slate-900">Record Pre-existing Damage</span>
                  <span className="block text-xs text-slate-500">Check this if the vehicle arrives with visible scratches or dents.</span>
                </div>
              </label>

              {hasDamage && (
                <textarea rows={2} placeholder="Describe damage (e.g. Dent on rear bumper)" className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-amber-500" />
              )}

              <button 
                onClick={() => setPhotoCaptured(!photoCaptured)}
                className={`w-full py-2.5 rounded-xl border-2 border-dashed flex items-center justify-center transition-all ${
                  photoCaptured ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-slate-50 border-slate-300 text-slate-600 hover:bg-slate-100 hover:border-slate-400'
                }`}
              >
                {photoCaptured ? (
                  <><CheckCircle2 className="w-5 h-5 mr-2" /> Photo Attached</>
                ) : (
                  <><CameraIcon className="w-5 h-5 mr-2" /> Take Vehicle Photo</>
                )}
              </button>
            </div>
          </div>

          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl shadow-sm p-6 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
              <QrCode className="w-32 h-32" />
            </div>
            <h3 className="font-bold text-lg mb-6 relative z-10">Last Scanned Entry</h3>
            
            <div className="space-y-4 relative z-10">
              <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                <span className="text-slate-400 text-sm">Status</span>
                <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider">Session Active</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                <span className="text-slate-400 text-sm">Plate</span>
                <span className="font-mono font-bold text-lg">AA-12345</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-slate-700">
                <span className="text-slate-400 text-sm">Time In</span>
                <span className="font-medium text-slate-200">14:05 PM</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">Booking ID</span>
                <span className="font-medium text-slate-200">BK-90210</span>
              </div>
            </div>
            
            <button className="w-full mt-6 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium transition-colors backdrop-blur-sm">
              Print Digital Receipt
            </button>
          </div>
          
        </div>
      </div>
    </div>
  );
}
