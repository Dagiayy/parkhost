"use client";

import { Save, Smartphone, Globe, ShieldCheck, Bell, Map } from 'lucide-react';

export default function PlatformSettings() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Platform Settings</h1>
          <p className="text-slate-500 mt-1 text-lg">Configure global app behaviors and compliance.</p>
        </div>
        <button className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-500/20 flex items-center">
          <Save className="w-4 h-4 mr-2" />
          Save All Changes
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-8">
          
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center">
              <Smartphone className="w-5 h-5 text-slate-400 mr-3" />
              <h2 className="font-bold text-slate-900 text-lg">App Configuration</h2>
            </div>
            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-900">Force App Update</h4>
                  <p className="text-sm text-slate-500 mt-1">Require users on older versions to update before using the app.</p>
                </div>
                <label className="relative inline-flex h-6 w-11 items-center rounded-full bg-indigo-600 cursor-pointer">
                  <span className="inline-block h-5 w-5 translate-x-5 rounded-full bg-white transition shadow-sm"></span>
                </label>
              </div>
              <hr className="border-slate-100" />
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Minimum Supported iOS Version</label>
                <input type="text" defaultValue="2.4.1" className="w-full md:w-64 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Minimum Supported Android Version</label>
                <input type="text" defaultValue="2.4.0" className="w-full md:w-64 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors" />
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center">
              <ShieldCheck className="w-5 h-5 text-slate-400 mr-3" />
              <h2 className="font-bold text-slate-900 text-lg">Compliance & Legal</h2>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Terms and Conditions URL</label>
                <input type="url" defaultValue="https://parkspot.com/legal/terms" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Privacy Policy URL</label>
                <input type="url" defaultValue="https://parkspot.com/legal/privacy" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors" />
              </div>
              <div className="flex items-center justify-between pt-4">
                <div>
                  <h4 className="font-bold text-slate-900">Require Re-acceptance</h4>
                  <p className="text-sm text-slate-500 mt-1">Force all active users to accept new terms upon next login.</p>
                </div>
                <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-medium rounded-lg hover:bg-slate-50 text-sm">
                  Trigger Prompt
                </button>
              </div>
            </div>
          </section>

        </div>

        {/* Right Column */}
        <div className="space-y-8">
          
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center">
              <Map className="w-5 h-5 text-slate-400 mr-3" />
              <h2 className="font-bold text-slate-900 text-lg">Active Markets</h2>
            </div>
            <div className="p-6 space-y-4">
              {[
                { city: 'San Francisco, CA', active: true },
                { city: 'New York, NY', active: true },
                { city: 'Los Angeles, CA', active: false },
                { city: 'Chicago, IL', active: false }
              ].map((market) => (
                <div key={market.city} className="flex items-center justify-between">
                  <span className={`font-medium ${market.active ? 'text-slate-900' : 'text-slate-400'}`}>{market.city}</span>
                  <label className="relative inline-flex h-5 w-9 items-center rounded-full cursor-pointer transition-colors" style={{ backgroundColor: market.active ? '#4f46e5' : '#cbd5e1' }}>
                    <span className={`inline-block h-4 w-4 rounded-full bg-white transition shadow-sm ${market.active ? 'translate-x-4' : 'translate-x-1'}`}></span>
                  </label>
                </div>
              ))}
              <button className="w-full mt-4 py-2 border-2 border-dashed border-slate-200 rounded-xl text-slate-500 font-medium hover:border-slate-300 hover:text-slate-700 transition-colors text-sm">
                + Launch New Market
              </button>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center">
              <Bell className="w-5 h-5 text-slate-400 mr-3" />
              <h2 className="font-bold text-slate-900 text-lg">Notifications</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">SMS Reminders</h4>
                  <p className="text-xs text-slate-500 mt-1">Send SMS 15 mins before booking ends.</p>
                </div>
                <label className="relative inline-flex h-5 w-9 items-center rounded-full cursor-pointer transition-colors bg-indigo-600">
                  <span className="inline-block h-4 w-4 rounded-full bg-white transition shadow-sm translate-x-4"></span>
                </label>
              </div>
              <hr className="border-slate-100" />
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Push Notifications</h4>
                  <p className="text-xs text-slate-500 mt-1">Global toggle for all push alerts.</p>
                </div>
                <label className="relative inline-flex h-5 w-9 items-center rounded-full cursor-pointer transition-colors bg-indigo-600">
                  <span className="inline-block h-4 w-4 rounded-full bg-white transition shadow-sm translate-x-4"></span>
                </label>
              </div>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
