"use client";

import { useEffect, useState } from 'react';
import { 
  WifiOff, CloudOff, RefreshCw, CheckCircle, Smartphone, 
  DatabaseZap, Clock, AlertTriangle, Download
} from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import {
  batchOfflineSync,
  getOfflineCache,
  OfflineAction,
  SyncActionResult,
  OfflineCache,
} from '@/lib/sync';

export default function OfflineSyncPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [cache, setCache] = useState<OfflineCache | null>(null);
  
  // Pending queue state
  const [queue, setQueue] = useState<OfflineAction[]>([]);
  const [syncResults, setSyncResults] = useState<SyncActionResult[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) {
          setSelectedFacilityId(res.facilities[0].id);
        }
      } catch (err) {
        console.error('Failed loading facilities', err);
      }
    })();
  }, []);

  const handleDownloadCache = async () => {
    if (!selectedFacilityId) return;
    setError(null);
    try {
      const res = await getOfflineCache(selectedFacilityId);
      setCache(res);
    } catch (err: any) {
      setError(err.message ?? 'Failed to download offline cache');
    }
  };

  useEffect(() => {
    if (selectedFacilityId) {
      handleDownloadCache();
    }
  }, [selectedFacilityId]);

  const handleTriggerBatchSync = async () => {
    if (queue.length === 0) {
      alert('No queued offline actions to synchronize.');
      return;
    }
    setIsSyncing(true);
    setError(null);
    try {
      const res = await batchOfflineSync(queue);
      setSyncResults(res.results);
      setQueue([]);
    } catch (err: any) {
      setError(err.message ?? 'Batch offline sync failed');
    } finally {
      setIsSyncing(false);
    }
  };

  const addSampleOfflineAction = (type: 'CHECK_IN' | 'WALK_IN') => {
    if (!selectedFacilityId) return;
    // idempotencyKey must be a real UUID (offlineActionSchema requires .uuid()) -
    // crypto.randomUUID() is what a real offline-capable client would generate at
    // queue-time, before it ever has network access to ask a server for one.
    const action: OfflineAction = {
      idempotencyKey: crypto.randomUUID(),
      actionType: type,
      clientTimestamp: new Date().toISOString(),
      // CHECK_IN dispatches by plateNumber+facilityId when there's no code (see
      // sync.service.ts::executeOfflineAction) - no vehicleType field exists on either
      // action's real payload shape (checkInByPlateSchema / walkInRegistrationSchema).
      payload: { plateNumber: `ET-${Math.floor(10000 + Math.random() * 90000)}`, facilityId: selectedFacilityId },
    };
    setQueue((prev) => [...prev, action]);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <WifiOff className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Offline Sync Layer</h1>
          <p className="text-slate-300 text-lg leading-relaxed">
            Batch-accept queued offline actions in clientTimestamp order with UUID idempotency key deduping.
          </p>
        </div>
        <div className="relative z-10 mt-6 md:mt-0 flex gap-2">
          <button 
            onClick={handleDownloadCache}
            className="flex items-center px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/20 transition-all text-sm"
          >
            <Download className="w-4 h-4 mr-2" /> Download Cache
          </button>
          <button 
            onClick={handleTriggerBatchSync}
            disabled={isSyncing || queue.length === 0}
            className="flex items-center px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg border border-emerald-400 disabled:opacity-50 text-sm"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : `Batch Sync (${queue.length})`}
          </button>
        </div>
      </div>

      {/* Facility Selector */}
      {facilities.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
          <label className="text-sm font-bold text-slate-700">Facility:</label>
          <select
            value={selectedFacilityId}
            onChange={(e) => setSelectedFacilityId(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.city})
              </option>
            ))}
          </select>
          <div className="ml-auto flex gap-2">
            <button
              onClick={() => addSampleOfflineAction('CHECK_IN')}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg"
            >
              + Queue Check-In Action
            </button>
            <button
              onClick={() => addSampleOfflineAction('WALK_IN')}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg"
            >
              + Queue Walk-In Action
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Offline Cache Downloaded Info */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h3 className="font-bold text-slate-900 flex items-center">
              <Smartphone className="w-5 h-5 mr-2 text-slate-400" /> Downloaded Offline Cache
            </h3>
            
            {cache ? (
              <div className="space-y-3 text-xs">
                <div className="flex justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="text-slate-500">Cached Bookings (today, CONFIRMED)</span>
                  <span className="font-bold text-slate-900">{cache.confirmedBookings.length}</span>
                </div>
                <div className="flex justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="text-slate-500">Synced At</span>
                  <span className="font-mono text-slate-800">{new Date(cache.syncedAt).toLocaleTimeString()}</span>
                </div>
                <div className="pt-2">
                  <span className="font-bold text-slate-700 block mb-1">Pre-cached Codes:</span>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {cache.confirmedBookings.length === 0 ? (
                      <p className="text-slate-400 text-center py-3">No confirmed bookings today.</p>
                    ) : (
                      cache.confirmedBookings.map((b) => (
                        <div key={b.id} className="p-1.5 bg-slate-100 rounded flex justify-between font-mono">
                          <span>{b.numericCode ?? b.bookingNumber}</span>
                          <span className="text-slate-500">{b.vehicle.plateNumber}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">Click Download Cache to load offline verification data.</p>
            )}
          </div>
        </div>

        {/* Unsynchronized Log Queue */}
        <div className="md:col-span-2">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden h-full flex flex-col">
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 flex items-center">
                <CloudOff className="w-5 h-5 mr-2 text-amber-500" /> 
                Queued Offline Actions ({queue.length})
              </h3>
            </div>
            
            <div className="flex-1 overflow-y-auto p-0 text-sm">
              {queue.length === 0 ? (
                <div className="h-48 flex flex-col items-center justify-center text-slate-400">
                  <CheckCircle className="w-10 h-10 mb-2 text-emerald-200" />
                  <p className="font-medium text-slate-500 text-xs">No pending offline actions in queue.</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white border-b border-slate-100 text-xs font-bold text-slate-400 uppercase">
                      <th className="p-4 pl-6">Client Timestamp</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Idempotency Key</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-xs">
                    {queue.map((act) => (
                      <tr key={act.idempotencyKey}>
                        <td className="p-4 pl-6 font-mono">{new Date(act.clientTimestamp).toLocaleTimeString()}</td>
                        <td className="p-4"><span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">{act.actionType}</span></td>
                        <td className="p-4 font-mono text-slate-600">{act.idempotencyKey}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {syncResults.length > 0 && (
                <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2">
                  <h4 className="font-bold text-slate-900 text-xs">Last Sync Results:</h4>
                  {syncResults.map((r) => (
                    <div key={r.idempotencyKey} className="text-xs p-2 rounded bg-white border space-y-1">
                      <div className="flex justify-between">
                        <span className="font-mono text-slate-600">{r.actionType} · {r.idempotencyKey.slice(0, 8)}...</span>
                        <span className={`font-bold ${r.success ? 'text-emerald-700' : 'text-rose-700'}`}>{r.status}</span>
                      </div>
                      {r.conflictReason && <p className="text-rose-600">{r.conflictReason}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
