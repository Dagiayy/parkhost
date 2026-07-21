"use client";

import { 
  BarChart3, Car, DoorOpen, DollarSign, Wallet, CreditCard, 
  RefreshCcw, XCircle, AlertTriangle, Users, FileText, ArrowDownRight, ArrowUpRight 
} from 'lucide-react';

export default function ReportsPage() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <BarChart3 className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Daily Reports & Analytics</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Monitor real-time performance, revenue splits, exceptions, and attendant activity.
          </p>
        </div>
        <div className="relative z-10 mt-6 md:mt-0">
          <button className="flex items-center px-6 py-3 bg-white text-emerald-900 font-bold rounded-xl shadow-lg hover:bg-emerald-50 transition-colors">
            <FileText className="w-5 h-5 mr-2" />
            Generate Closing Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Core Operational Metrics */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center">
            <Car className="w-4 h-4 mr-2" /> Traffic Today
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Vehicles Entered</span>
              <span className="text-xl font-bold text-slate-900">142</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Vehicles Exited</span>
              <span className="text-xl font-bold text-slate-900">98</span>
            </div>
            <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
              <span className="font-bold text-slate-900">Current Occupancy</span>
              <span className="text-xl font-bold text-emerald-600">44</span>
            </div>
          </div>
        </div>

        {/* Revenue Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center">
            <DollarSign className="w-4 h-4 mr-2" /> Revenue Split
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Booking Revenue</span>
              <span className="text-xl font-bold text-slate-900">$850.00</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Walk-in Revenue</span>
              <span className="text-xl font-bold text-slate-900">$320.00</span>
            </div>
            <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
              <span className="font-bold text-slate-900">Total</span>
              <span className="text-xl font-bold text-emerald-600">$1,170.00</span>
            </div>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center">
            <CreditCard className="w-4 h-4 mr-2" /> Collection Method
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-slate-600 flex items-center"><Wallet className="w-4 h-4 mr-2 text-slate-400"/> Cash Collected</span>
              <span className="text-xl font-bold text-slate-900">$410.00</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 flex items-center"><CreditCard className="w-4 h-4 mr-2 text-slate-400"/> Digital / POS</span>
              <span className="text-xl font-bold text-slate-900">$760.00</span>
            </div>
            <div className="pt-4 border-t border-slate-100 flex justify-between items-center text-sm">
              <span className="text-slate-500">Pending Settlements</span>
              <span className="font-bold text-amber-600">$0.00</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Exceptions & Issues */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center">
            <AlertTriangle className="w-5 h-5 mr-2 text-red-500" /> Exceptions & Irregularities
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
              <XCircle className="w-6 h-6 text-slate-400 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-900">12</div>
              <div className="text-xs text-slate-500 uppercase font-bold mt-1">Cancelled</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
              <DoorOpen className="w-6 h-6 text-amber-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-900">5</div>
              <div className="text-xs text-slate-500 uppercase font-bold mt-1">No-shows</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
              <AlertTriangle className="w-6 h-6 text-red-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-900">8</div>
              <div className="text-xs text-slate-500 uppercase font-bold mt-1">Overstays</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
              <RefreshCcw className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-slate-900">$45.00</div>
              <div className="text-xs text-slate-500 uppercase font-bold mt-1">Refunded</div>
            </div>
          </div>
        </div>

        {/* Attendant Activity */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center">
            <Users className="w-5 h-5 mr-2 text-emerald-600" /> Attendant Shift Summary
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors">
              <div>
                <div className="font-bold text-slate-900">John Davis (ST-001)</div>
                <div className="text-sm text-emerald-600 font-medium">Active Shift • Started 08:00 AM</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-slate-900">64 Vehicles</div>
                <div className="text-xs text-slate-500">$210 Cash Collected</div>
              </div>
            </div>
            <div className="flex items-center justify-between p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors">
              <div>
                <div className="font-bold text-slate-900">Maria Garcia (ST-002)</div>
                <div className="text-sm text-slate-500 font-medium">Closed Shift • 06:00 AM - 14:00 PM</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-slate-900">112 Vehicles</div>
                <div className="text-xs text-slate-500">$405 Cash Collected</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
