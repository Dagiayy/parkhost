"use client";

import { useState, useEffect } from 'react';
import { 
  WifiOff, CloudOff, RefreshCw, CheckCircle, Smartphone, 
  Database, DatabaseZap, Clock, AlertTriangle
} from 'lucide-react';

export default function OfflineSyncPage() {
  const [isSyncing, setIsSyncing] = useState(false);
  const [synced, setSynced] = useState(false);

  const handleSync = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      setSynced(true);
    }, 2500);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <WifiOff className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Offline Sync Manager</h1>
          <p className="text-slate-300 text-lg leading-relaxed">
            Monitor and manually synchronize cached operations recorded while your device was offline.
          </p>
        </div>
        <div className="relative z-10 mt-6 md:mt-0">
          <button 
            onClick={handleSync}
            disabled={isSyncing || synced}
            className={`flex items-center px-6 py-3 font-bold rounded-xl shadow-lg transition-all border ${
              synced ? 'bg-emerald-500 text-white border-emerald-400 opacity-50 cursor-not-allowed' : 
              isSyncing ? 'bg-emerald-600 text-white border-emerald-500 animate-pulse' : 
              'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400'
            }`}
          >
            {synced ? (
              <><CheckCircle className="w-5 h-5 mr-2" /> Fully Synchronized</>
            ) : (
              <><RefreshCw className={`w-5 h-5 mr-2 ${isSyncing ? 'animate-spin' : ''}`} /> {isSyncing ? 'Syncing with Server...' : 'Force Manual Sync'}</>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Sync Status Overview */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-bold text-slate-900 mb-6 flex items-center">
              <Smartphone className="w-5 h-5 mr-2 text-slate-400" /> Device Cache Status
            </h3>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                <span className="text-sm font-medium text-slate-600">Pending Entries</span>
                <span className={`font-bold ${synced ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {synced ? '0' : '14'}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                <span className="text-sm font-medium text-slate-600">Pending Exits</span>
                <span className={`font-bold ${synced ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {synced ? '0' : '8'}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                <span className="text-sm font-medium text-slate-600">Offline Cash Recorded</span>
                <span className={`font-bold ${synced ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {synced ? '$0.00' : '$125.00'}
                </span>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100">
              <div className="flex items-center text-sm">
                <DatabaseZap className="w-4 h-4 mr-2 text-emerald-500" />
                <span className="text-slate-600">Last Successful Sync:</span>
              </div>
              <div className="font-medium text-slate-900 ml-6 mt-1">
                {synced ? 'Just now' : '42 minutes ago'}
              </div>
            </div>
          </div>
        </div>

        {/* Unsynchronized Log */}
        <div className="md:col-span-2">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden h-full flex flex-col">
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 flex items-center">
                <CloudOff className="w-5 h-5 mr-2 text-amber-500" /> 
                Unsynchronized Activity Log
              </h3>
              <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full uppercase tracking-wider">
                {synced ? '0 Items in Queue' : '22 Items in Queue'}
              </span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-0">
              {synced ? (
                <div className="h-64 flex flex-col items-center justify-center text-slate-400">
                  <CheckCircle className="w-12 h-12 mb-4 text-emerald-200" />
                  <p className="font-medium text-slate-500">All local operations have been synchronized.</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      <th className="p-4 pl-6">Timestamp</th>
                      <th className="p-4">Operation</th>
                      <th className="p-4">Target / ID</th>
                      <th className="p-4 text-right pr-6">Metadata</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    <tr className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 pl-6 text-sm text-slate-500 flex items-center"><Clock className="w-3 h-3 mr-1.5"/> 14:42:01</td>
                      <td className="p-4"><span className="text-sm font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">VEHICLE_ENTRY</span></td>
                      <td className="p-4 text-sm font-mono text-slate-900">BK-91823</td>
                      <td className="p-4 pr-6 text-sm text-slate-500 text-right">Scanned QR</td>
                    </tr>
                    <tr className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 pl-6 text-sm text-slate-500 flex items-center"><Clock className="w-3 h-3 mr-1.5"/> 14:45:12</td>
                      <td className="p-4"><span className="text-sm font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">VEHICLE_EXIT</span></td>
                      <td className="p-4 text-sm font-mono text-slate-900">BK-11029</td>
                      <td className="p-4 pr-6 text-sm text-slate-500 text-right">No Overstay</td>
                    </tr>
                    <tr className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 pl-6 text-sm text-slate-500 flex items-center"><Clock className="w-3 h-3 mr-1.5"/> 14:45:30</td>
                      <td className="p-4"><span className="text-sm font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">CASH_PAYMENT</span></td>
                      <td className="p-4 text-sm font-mono text-slate-900">BK-11029</td>
                      <td className="p-4 pr-6 text-sm font-bold text-slate-900 text-right">$15.00</td>
                    </tr>
                    <tr className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 pl-6 text-sm text-slate-500 flex items-center"><Clock className="w-3 h-3 mr-1.5"/> 14:50:05</td>
                      <td className="p-4"><span className="text-sm font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">WALKIN_ENTRY</span></td>
                      <td className="p-4 text-sm font-mono text-slate-900">XY-9921</td>
                      <td className="p-4 pr-6 text-sm text-slate-500 text-right">Expected: 2h</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
            
            {!synced && (
              <div className="p-4 bg-amber-50 border-t border-amber-100 text-sm text-amber-800 flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2 text-amber-600" />
                <strong>Warning:</strong> Duplicate check-ins will be automatically rejected during the synchronization process to prevent double billing.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
