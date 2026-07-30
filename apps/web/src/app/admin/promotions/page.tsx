"use client";

import { useState } from 'react';
import { Settings, Percent, Tags, Plus, MapPin, Search } from 'lucide-react';

const mockPromos = [
  { code: 'FIRST50', discount: '50%', maxUses: 1000, currentUses: 842, status: 'Active', expires: 'Dec 31, 2024' },
  { code: 'SFPARK20', discount: '20%', maxUses: 500, currentUses: 500, status: 'Exhausted', expires: 'Oct 01, 2023' },
  { code: 'WINTER10', discount: '$10 Flat', maxUses: 2000, currentUses: 150, status: 'Active', expires: 'Jan 31, 2024' },
];

export default function PromotionsManagement() {
  const [globalCommission, setGlobalCommission] = useState(20);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Commission & Promotions</h1>
        <p className="text-slate-500 mt-1 text-lg">Manage platform fees and discount codes.</p>
      </div>

      <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 rounded-xl">
        Both panels below are UI mockups. Commission is real per-operator, not global/city-based — set it per company from <a href="/admin/operators" className="font-bold underline">Operators → Manage</a>. Promo/discount codes have no backend model yet (no <code className="font-mono text-xs">Promotion</code>/<code className="font-mono text-xs">Coupon</code> table) and aren&apos;t in MVP scope per CLAUDE.md §8 — this list doesn&apos;t reflect real codes and &quot;Save Changes&quot;/&quot;+&quot; don&apos;t persist anything.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Commission Settings */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div className="flex items-center">
              <Percent className="w-5 h-5 text-indigo-600 mr-2" />
              <h2 className="font-bold text-slate-900 text-lg">Platform Commission</h2>
            </div>
            <button className="text-sm font-medium text-indigo-600 hover:text-indigo-700">Save Changes</button>
          </div>
          
          <div className="p-6 space-y-6 flex-1">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Global Base Commission (%)</label>
              <div className="flex items-center">
                <input 
                  type="range" 
                  min="5" max="40" 
                  value={globalCommission} 
                  onChange={(e) => setGlobalCommission(Number(e.target.value))}
                  className="flex-1 mr-4 accent-indigo-600"
                />
                <div className="w-16 p-2 bg-slate-100 rounded-lg text-center font-bold text-slate-900 border border-slate-200">
                  {globalCommission}%
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-2">This is the default cut the platform takes from every booking.</p>
            </div>

            <hr className="border-slate-100" />

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-3">City-Specific Overrides</label>
              <div className="space-y-3">
                <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 text-slate-400 mr-2" />
                    <span className="font-medium text-slate-900">San Francisco, CA</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input type="number" defaultValue={25} className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-md text-center text-sm font-medium" />
                    <span className="text-sm font-bold text-slate-500">%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 text-slate-400 mr-2" />
                    <span className="font-medium text-slate-900">New York, NY</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input type="number" defaultValue={30} className="w-16 px-2 py-1 bg-white border border-slate-300 rounded-md text-center text-sm font-medium" />
                    <span className="text-sm font-bold text-slate-500">%</span>
                  </div>
                </div>
                <button className="w-full py-2 border-2 border-dashed border-slate-200 rounded-xl text-slate-500 font-medium hover:border-slate-300 hover:text-slate-700 transition-colors text-sm">
                  + Add City Override
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Promo Codes */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div className="flex items-center">
              <Tags className="w-5 h-5 text-emerald-600 mr-2" />
              <h2 className="font-bold text-slate-900 text-lg">Active Promotions</h2>
            </div>
            <button className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition-colors">
              <Plus className="w-5 h-5" />
            </button>
          </div>
          
          <div className="p-4 border-b border-slate-100">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" placeholder="Search promo codes..." className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 transition-colors" />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {mockPromos.map((promo) => (
              <div key={promo.code} className="border border-slate-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center">
                    <span className="text-lg font-black font-mono text-slate-900 bg-slate-100 px-2 py-1 rounded tracking-widest">{promo.code}</span>
                    <span className={`ml-3 px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider ${
                      promo.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {promo.status}
                    </span>
                  </div>
                  <span className="text-lg font-bold text-emerald-600">{promo.discount}</span>
                </div>
                
                <div className="mt-4">
                  <div className="flex justify-between text-xs font-medium text-slate-500 mb-1">
                    <span>Usage: {promo.currentUses} / {promo.maxUses}</span>
                    <span>{Math.round((promo.currentUses / promo.maxUses) * 100)}% Claimed</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${promo.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-400'}`} 
                      style={{ width: `${(promo.currentUses / promo.maxUses) * 100}%` }}
                    />
                  </div>
                </div>
                <div className="mt-3 text-xs font-medium text-slate-400 text-right">
                  Expires: {promo.expires}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
