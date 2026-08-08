"use client";

import { useEffect, useState } from 'react';
import { Car, CheckCircle2, XCircle, Loader2, ShieldQuestion, Phone, Mail } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { AdminVehicle, VehicleVerificationStatus, listAdminVehicles, updateVehicleVerification } from '@/lib/vehicles';

const TABS: { label: string; value: VehicleVerificationStatus | '' }[] = [
  { label: 'Pending Review', value: 'PENDING' },
  { label: 'Verified', value: 'VERIFIED' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'All', value: '' },
];

const VEHICLE_TYPE_LABELS: Record<AdminVehicle['vehicleType'], string> = {
  MOTORCYCLE: 'Motorcycle',
  SMALL_CAR: 'Small Car',
  SEDAN: 'Sedan',
  SUV: 'SUV',
  MINIBUS: 'Minibus',
  DELIVERY: 'Delivery Vehicle',
};

export default function VehicleVerificationPage() {
  const [tab, setTab] = useState<VehicleVerificationStatus | ''>('PENDING');
  const [vehicles, setVehicles] = useState<AdminVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await listAdminVehicles(tab || undefined);
      setVehicles(data.vehicles);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function decide(id: string, verificationStatus: VehicleVerificationStatus) {
    setBusyId(id);
    setError(null);
    try {
      await updateVehicleVerification(id, verificationStatus);
      // Re-fetch rather than patch the row locally - a decision that moves a vehicle
      // off the currently active tab (e.g. approving while viewing "Pending Review")
      // should make it disappear from this list, not linger with a stale badge.
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update verification status');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight">Vehicle Verification</h1>
        <p className="text-slate-500 mt-1 text-sm">Review driver-submitted vehicles and approve or reject them.</p>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.label}
            onClick={() => setTab(t.value)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors ${
              tab === t.value
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading vehicles…
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4">Vehicle</th>
                  <th className="px-6 py-4">Owner</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Submitted</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-500/20">
                          <Car className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{v.plateNumber}</div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {[VEHICLE_TYPE_LABELS[v.vehicleType], v.model, v.color].filter(Boolean).join(' · ')}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-slate-800 dark:text-slate-200 font-semibold text-xs">{v.driver.name}</div>
                      <div className="mt-1 space-y-1">
                        {v.driver.phone && (
                          <div className="flex items-center gap-1.5 text-slate-500 text-xs">
                            <Phone className="w-3 h-3 opacity-70" /> {v.driver.phone}
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 text-slate-500 text-xs">
                          <Mail className="w-3 h-3 opacity-70" /> {v.driver.email}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <VerificationBadge status={v.verificationStatus} />
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-500">
                      {new Date(v.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          disabled={busyId === v.id || v.verificationStatus === 'VERIFIED'}
                          onClick={() => decide(v.id, 'VERIFIED')}
                          className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          disabled={busyId === v.id || v.verificationStatus === 'REJECTED'}
                          onClick={() => decide(v.id, 'REJECTED')}
                          className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {vehicles.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-400 text-sm">
                      No vehicles {tab ? `in "${TABS.find((t) => t.value === tab)?.label}"` : ''} found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function VerificationBadge({ status }: { status: VehicleVerificationStatus }) {
  const color =
    status === 'VERIFIED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : status === 'REJECTED' ? 'bg-rose-50 text-rose-700 border-rose-200'
    : 'bg-slate-100 text-slate-600 border-slate-200';
  const Icon = status === 'VERIFIED' ? CheckCircle2 : status === 'REJECTED' ? XCircle : ShieldQuestion;
  const label = status === 'VERIFIED' ? 'Verified' : status === 'REJECTED' ? 'Rejected' : 'Pending Review';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${color}`}>
      <Icon className="w-3 h-3" /> {label}
    </span>
  );
}
