"use client";

import { ShieldCheck, Video, QrCode, Power, Activity, HardDrive, Lock } from 'lucide-react';

export default function CommercialOperator() {
  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <ShieldCheck className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <span className="px-3 py-1 bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 rounded-full text-xs font-bold tracking-wider uppercase mb-4 inline-block">Phase 2 Preview</span>
          <h1 className="text-3xl font-bold mb-2">Enterprise Operator Suite</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Hardware integration and advanced access control features are coming soon. This dashboard previews the upcoming capabilities for commercial parking lot operators.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 opacity-60 grayscale-[30%] pointer-events-none select-none">
        {/* Hardware Status Widgets */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">Barrier Gate A</h3>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          </div>
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center">
              <Power className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Status</p>
              <p className="font-bold text-slate-900 dark:text-white">Online & Closed</p>
            </div>
          </div>
          <button className="w-full py-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg font-medium">Open Gate</button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">ALPR Camera (Entry)</h3>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          </div>
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center">
              <Video className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Accuracy</p>
              <p className="font-bold text-slate-900 dark:text-white">99.8% Read Rate</p>
            </div>
          </div>
          <button className="w-full py-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg font-medium">View Feed</button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">QR Scanner (Pedestrian)</h3>
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700"></span>
          </div>
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center">
              <QrCode className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Status</p>
              <p className="font-bold text-slate-500 dark:text-slate-400">Offline (Maint.)</p>
            </div>
          </div>
          <button className="w-full py-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg font-medium">Diagnostics</button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">Local Controller Hub</h3>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          </div>
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center">
              <HardDrive className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Uptime</p>
              <p className="font-bold text-slate-900 dark:text-white">45d 12h</p>
            </div>
          </div>
          <button className="w-full py-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg font-medium">System Settings</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 opacity-60 grayscale-[30%] pointer-events-none select-none">
        {/* ALPR Log */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/40">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 flex items-center">
              <Activity className="w-5 h-5 mr-2 text-slate-400" />
              Live Access Events
            </h3>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 px-2 py-1 rounded border border-slate-200 dark:border-slate-700">Updating...</span>
          </div>
          <div className="p-0">
            {[
              { plate: '7ABC123', time: '14:22:15', event: 'Entry Granted', type: 'ALPR Match', icon: Video, color: 'text-emerald-500' },
              { plate: 'UNKNOWN', time: '14:15:02', event: 'Entry Denied', type: 'No Active Booking', icon: Lock, color: 'text-red-500' },
              { plate: 'EV-LIFE', time: '13:45:50', event: 'Exit Granted', type: 'ALPR Match', icon: Video, color: 'text-slate-500' },
              { plate: 'QR-BKG-9912', time: '13:10:05', event: 'Entry Granted', type: 'QR Scanned', icon: QrCode, color: 'text-emerald-500' },
            ].map((log, i) => (
              <div key={i} className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 last:border-0">
                <div className="flex items-center space-x-4">
                  <div className={`p-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg ${log.color}`}>
                    <log.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-mono font-bold text-slate-900 dark:text-white">{log.plate}</p>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{log.type}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold text-sm ${log.event.includes('Denied') ? 'text-red-600' : 'text-slate-900 dark:text-white'}`}>{log.event}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">{log.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-100 dark:bg-slate-900 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center p-12 text-center">
          <ShieldCheck className="w-16 h-16 text-slate-300 dark:text-slate-700 mb-4" />
          <h3 className="text-xl font-bold text-slate-400 dark:text-slate-500 mb-2">Hardware Setup Flow</h3>
          <p className="text-slate-400 dark:text-slate-500 max-w-sm">This area will contain the setup wizard for pairing IoT devices, configuring cameras, and managing local network credentials.</p>
        </div>
      </div>
    </div>
  );
}
