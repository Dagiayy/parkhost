"use client";

import { useEffect, useMemo, useState } from 'react';
import { Search, MapPin, CheckCircle, XCircle, Clock, User, DollarSign, Layers, AlertCircle } from 'lucide-react';
import { ApiError } from '@/lib/api';
import {
  approveFacility,
  listAdminFacilities,
  rejectFacility,
  type Facility,
  type FacilityStatus,
} from '@/lib/facilities';

const TABS: { key: FacilityStatus | 'ALL'; label: string }[] = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'SUSPENDED', label: 'Suspended' },
  { key: 'ALL', label: 'All' },
];

const STATUS_BADGE: Record<FacilityStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  APPROVED: 'bg-emerald-100 text-emerald-700',
  REJECTED: 'bg-red-100 text-red-700',
  SUSPENDED: 'bg-slate-200 text-slate-700',
};

export default function SpotApprovals() {
  const [spots, setSpots] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<FacilityStatus | 'ALL'>('PENDING');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  async function reload() {
    setLoading(true);
    setError(null);
    try {
      const data = await listAdminFacilities();
      setSpots(data.facilities);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load parking spots.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      await reload();
    })();
  }, []);

  const counts = useMemo(
    () => ({
      PENDING: spots.filter((s) => s.status === 'PENDING').length,
      APPROVED: spots.filter((s) => s.status === 'APPROVED').length,
      REJECTED: spots.filter((s) => s.status === 'REJECTED').length,
      SUSPENDED: spots.filter((s) => s.status === 'SUSPENDED').length,
      ALL: spots.length,
    }),
    [spots],
  );

  const filteredSpots = useMemo(() => {
    const q = search.trim().toLowerCase();
    return spots.filter((spot) => {
      if (tab !== 'ALL' && spot.status !== tab) return false;
      if (!q) return true;
      return (
        spot.name.toLowerCase().includes(q) ||
        spot.provider?.name.toLowerCase().includes(q) ||
        spot.provider?.email.toLowerCase().includes(q) ||
        spot.id.toLowerCase().includes(q)
      );
    });
  }, [spots, tab, search]);

  // Derived rather than synced via effect: falls back to the first visible spot
  // whenever the current selection isn't (or is no longer) in the filtered list.
  const selectedSpot = filteredSpots.find((s) => s.id === selectedId) ?? filteredSpots[0] ?? null;

  async function handleApprove() {
    if (!selectedSpot) return;
    setActionError(null);
    setActionLoading(true);
    try {
      const { facility } = await approveFacility(selectedSpot.id);
      setSpots((prev) => prev.map((s) => (s.id === facility.id ? facility : s)));
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to approve this spot.');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject() {
    if (!selectedSpot) return;
    if (rejectReason.trim().length < 3) {
      setActionError('Please provide a reason (at least 3 characters) for the provider.');
      return;
    }
    setActionError(null);
    setActionLoading(true);
    try {
      const { facility } = await rejectFacility(selectedSpot.id, rejectReason.trim());
      setSpots((prev) => prev.map((s) => (s.id === facility.id ? facility : s)));
      setRejecting(false);
      setRejectReason('');
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to reject this spot.');
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-8rem)] flex flex-col md:flex-row gap-6 animate-in fade-in duration-500">

      {/* Left List Pane */}
      <div className="w-full md:w-1/3 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <h2 className="font-bold text-slate-900 text-lg mb-4">Spot Verification</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, provider, or ID..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-shadow"
            />
          </div>
          <div className="flex gap-2 mt-3 flex-wrap">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  tab === t.key
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {t.label} ({counts[t.key]})
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {loading && <div className="text-center text-slate-400 text-sm py-8">Loading…</div>}
          {!loading && error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm px-3 py-2.5 m-1">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {!loading && !error && filteredSpots.length === 0 && (
            <div className="text-center text-slate-400 text-sm py-8">No spots in this view.</div>
          )}
          {filteredSpots.map((spot) => (
            <div
              key={spot.id}
              onClick={() => {
                setSelectedId(spot.id);
                setRejecting(false);
                setActionError(null);
              }}
              className={`p-3 rounded-xl cursor-pointer transition-all border ${
                selectedId === spot.id
                  ? 'bg-emerald-50/50 border-emerald-200 shadow-sm'
                  : 'bg-white border-slate-100 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold text-slate-400 truncate">{spot.id.slice(0, 8)}</span>
                <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full ${STATUS_BADGE[spot.status]}`}>
                  {spot.status}
                </span>
              </div>
              <h3 className="font-semibold text-slate-900 text-sm truncate">{spot.name}</h3>
              <p className="text-xs text-slate-500 mt-1 truncate">{spot.provider?.name ?? 'Unknown provider'}</p>
              <div className="flex items-center text-xs text-slate-400 mt-2">
                <Clock className="w-3 h-3 mr-1" />
                {new Date(spot.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Detail Pane */}
      <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-y-auto relative">
        {!selectedSpot ? (
          <div className="h-full flex items-center justify-center text-slate-400">Select a spot to review it.</div>
        ) : (
          <>
            <div className="p-6 sm:p-8 border-b border-slate-100 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${STATUS_BADGE[selectedSpot.status]}`}>
                    {selectedSpot.status}
                  </span>
                  <span className="text-xs text-slate-400">{selectedSpot.id}</span>
                </div>
                <h1 className="text-2xl font-bold text-slate-900">{selectedSpot.name}</h1>
                <p className="flex items-center text-slate-500 mt-2">
                  <MapPin className="w-4 h-4 mr-1" />
                  {selectedSpot.address}, {selectedSpot.city}
                </p>
              </div>

              {selectedSpot.status === 'PENDING' && (
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setRejecting((v) => !v);
                      setActionError(null);
                    }}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-white text-red-600 font-medium rounded-xl shadow-sm border border-red-200 hover:bg-red-50 flex items-center transition-colors disabled:opacity-60"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </button>
                  <button
                    onClick={handleApprove}
                    disabled={actionLoading}
                    className="px-6 py-2 bg-emerald-600 text-white font-bold rounded-xl shadow-md shadow-emerald-500/20 hover:bg-emerald-700 flex items-center transition-colors disabled:opacity-60"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve Listing
                  </button>
                </div>
              )}
            </div>

            {actionError && (
              <div className="mx-6 sm:mx-8 mt-6 flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            {rejecting && (
              <div className="mx-6 sm:mx-8 mt-6 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">Reason for rejection</label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={3}
                  placeholder="Let the provider know what needs to change..."
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                />
                <div className="flex justify-end gap-2 mt-3">
                  <button
                    onClick={() => {
                      setRejecting(false);
                      setRejectReason('');
                      setActionError(null);
                    }}
                    className="px-4 py-2 text-slate-600 font-medium rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReject}
                    disabled={actionLoading}
                    className="px-5 py-2 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 disabled:opacity-60 transition-colors"
                  >
                    Confirm Rejection
                  </button>
                </div>
              </div>
            )}

            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-8">
                <section>
                  <h3 className="text-lg font-bold text-slate-900 mb-4">Spot Details</h3>
                  <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 grid grid-cols-2 gap-y-4">
                    <div>
                      <p className="text-sm font-medium text-slate-500 flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" /> Price / hour</p>
                      <p className="font-semibold text-slate-900">${Number(selectedSpot.pricePerHour).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-500 flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> Total Slots</p>
                      <p className="font-semibold text-slate-900">{selectedSpot.totalCapacity}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-500">Coordinates</p>
                      <p className="font-semibold text-slate-900">{selectedSpot.latitude.toFixed(5)}, {selectedSpot.longitude.toFixed(5)}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-500">Submitted</p>
                      <p className="font-semibold text-slate-900">{new Date(selectedSpot.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                </section>

                {selectedSpot.description && (
                  <section>
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Description</h3>
                    <p className="text-slate-700 bg-slate-50 rounded-xl p-5 border border-slate-100">{selectedSpot.description}</p>
                  </section>
                )}

                {selectedSpot.status === 'REJECTED' && selectedSpot.rejectionReason && (
                  <section>
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Rejection Reason</h3>
                    <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl">
                      <p className="text-red-800 font-medium text-sm">{selectedSpot.rejectionReason}</p>
                    </div>
                  </section>
                )}

                {selectedSpot.status === 'APPROVED' && (
                  <section>
                    <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl">
                      <p className="text-emerald-800 font-medium text-sm">
                        Approved{selectedSpot.reviewedAt ? ` on ${new Date(selectedSpot.reviewedAt).toLocaleString()}` : ''}. This spot is live for drivers.
                      </p>
                    </div>
                  </section>
                )}
              </div>

              <div>
                <section className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                  <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Provider Info</h3>
                  <div className="flex items-center mb-4">
                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 font-bold text-xl mr-3">
                      <User className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{selectedSpot.provider?.name ?? 'Unknown'}</p>
                      <p className="text-sm text-slate-500 truncate">{selectedSpot.provider?.email ?? ''}</p>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
