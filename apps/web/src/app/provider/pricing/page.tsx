"use client";

import { DollarSign, Tag, TrendingUp, AlertTriangle, CheckCircle, Send, Plus, Lock } from 'lucide-react';

export default function PricingPage() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <DollarSign className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Pricing Management</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            View your approved rates, manage local discounts, and request base price changes.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Approved Rates Panel */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-slate-900 flex items-center">
                <Lock className="w-5 h-5 mr-2 text-slate-400" />
                Approved Base Rates
              </h2>
              <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold flex items-center">
                <CheckCircle className="w-3 h-3 mr-1" /> Active
              </span>
            </div>
            
            <p className="text-sm text-slate-500 mb-6">
              These are your current platform-approved rates. To alter base pricing, you must submit a request to the platform administrator.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="text-sm font-medium text-slate-500 mb-1">Hourly Rate</p>
                <p className="text-3xl font-bold text-slate-900">$4.00</p>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="text-sm font-medium text-slate-500 mb-1">Daily Maximum</p>
                <p className="text-3xl font-bold text-slate-900">$24.00</p>
              </div>
              <div className="p-4 bg-red-50 border border-red-100 rounded-xl">
                <p className="text-sm font-medium text-red-600 mb-1 flex items-center">
                  <AlertTriangle className="w-3 h-3 mr-1" /> Overstay Penalty
                </p>
                <p className="text-3xl font-bold text-red-700">$5.00 <span className="text-base font-medium">/ hr</span></p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h3 className="font-bold text-slate-900 mb-4">Request Rate Change</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Proposed Hourly Rate</label>
                  <input type="number" placeholder="e.g. 5.00" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Reason for Change</label>
                  <select className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none">
                    <option>Market Adjustment</option>
                    <option>Facility Upgrade</option>
                    <option>Seasonal Demand</option>
                  </select>
                </div>
              </div>
              <button className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 transition-all flex items-center">
                <Send className="w-4 h-4 mr-2" />
                Submit Request to Admin
              </button>
            </div>
          </div>
        </div>

        {/* Discounts Panel */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h2 className="text-xl font-bold text-slate-900 flex items-center mb-4">
              <Tag className="w-5 h-5 mr-2 text-emerald-600" />
              Active Discounts
            </h2>
            
            <div className="space-y-4 mb-6">
              <div className="p-4 border border-emerald-100 bg-emerald-50/50 rounded-xl">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-emerald-900">Early Bird Special</h4>
                  <span className="bg-emerald-200 text-emerald-800 text-xs px-2 py-0.5 rounded font-bold">-20%</span>
                </div>
                <p className="text-xs text-emerald-700/70">Applied to arrivals before 8:00 AM.</p>
              </div>

              <div className="p-4 border border-slate-200 bg-slate-50 rounded-xl">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-slate-900">Weekend Flat Rate</h4>
                  <span className="bg-slate-200 text-slate-700 text-xs px-2 py-0.5 rounded font-bold">$10.00</span>
                </div>
                <p className="text-xs text-slate-500">Fixed price for Saturday/Sunday.</p>
              </div>
            </div>

            <button className="w-full py-2.5 bg-white border-2 border-dashed border-emerald-200 text-emerald-600 font-bold rounded-xl hover:bg-emerald-50 transition-colors flex items-center justify-center">
              <Plus className="w-5 h-5 mr-1" />
              Create Local Discount
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
