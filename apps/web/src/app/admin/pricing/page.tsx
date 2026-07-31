"use client";

import { useEffect, useState } from 'react';
import { 
  DollarSign, CheckCircle, XCircle, Clock, MapPin, 
  Percent, AlertTriangle, Building2, Calendar,
  ShieldCheck, RefreshCw, Layers
} from 'lucide-react';
import {
  listPriceChangeRequestsQueue,
  reviewPriceChangeRequest,
  PriceChangeRequest,
} from '@/lib/pricing';

export default function PricingManagement() {
  const [activeTab, setActiveTab] = useState<'requests' | 'global'>('requests');
  const [requests, setRequests] = useState<PriceChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadQueue = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listPriceChangeRequestsQueue('PENDING');
      setRequests(res.requests);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load price change request queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    let rejectionReason: string | undefined;
    if (status === 'REJECTED') {
      const reason = prompt('Reason for rejecting this price change (required):');
      if (!reason || !reason.trim()) return;
      rejectionReason = reason.trim();
    }
    try {
      await reviewPriceChangeRequest(id, status, rejectionReason);
      await loadQueue();
    } catch (err: any) {
      alert(err.message ?? 'Action failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Pricing & Approval Engine</h1>
          <p className="text-slate-500 mt-1 text-sm">Review manager price-change requests (Rule #4) and manage dynamic pricing policies.</p>
        </div>
        <button
          onClick={loadQueue}
          className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Queue
        </button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-slate-100/50 p-1 rounded-xl w-fit border border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab('requests')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'requests' ? 'bg-white text-slate-900 shadow-sm border' : 'text-slate-500'
          }`}
        >
          <Clock className="w-4 h-4 text-emerald-600" />
          Pending Price Approvals ({requests.length})
        </button>
        <button
          onClick={() => setActiveTab('global')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'global' ? 'bg-white text-slate-900 shadow-sm border' : 'text-slate-500'
          }`}
        >
          <DollarSign className="w-4 h-4 text-indigo-600" />
          Global Platform Constraints
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      {activeTab === 'requests' && (
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12 text-slate-400 text-sm">Loading pending approval queue...</div>
          ) : requests.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
              <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
              No pending price change requests to review.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {requests.map((req) => (
                <div key={req.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">{req.facility?.name ?? 'Facility'}</h3>
                    </div>
                    <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full uppercase">
                      {req.status}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs space-y-1">
                    <p className="font-semibold text-slate-700">Requested Pricing Changes:</p>
                    <pre className="text-slate-800 font-mono text-[11px] whitespace-pre-wrap">
                      {JSON.stringify(req.requestedChanges, null, 2)}
                    </pre>
                    {req.note && <p className="text-slate-500 italic mt-2">Note: &quot;{req.note}&quot;</p>}
                  </div>

                  <div className="text-xs text-slate-500 flex justify-between">
                    <span>Requested by: {req.requestedBy?.name ?? 'Manager'}</span>
                    <span>Date: {new Date(req.createdAt).toLocaleDateString()}</span>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => handleReview(req.id, 'APPROVED')}
                      className="flex-1 flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 rounded-lg"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Approve Rates
                    </button>
                    <button
                      onClick={() => handleReview(req.id, 'REJECTED')}
                      className="flex-1 flex items-center justify-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs py-2 rounded-lg border border-rose-200"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject Request
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'global' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 rounded-xl">
            These aren&apos;t global platform constraints — grace period, commission rate, and overstay charge are all
            configured per-facility (see each facility&apos;s <code className="font-mono text-xs">FacilityPricing</code> row
            and <code className="font-mono text-xs">Facility.gracePeriodMinutes</code>), not a single platform-wide value.
            The numbers below are illustrative defaults, not live data — check <a href="/admin/facilities" className="font-bold underline">Facilities</a> for a specific location&apos;s actual configuration.
          </div>
          <h3 className="font-bold text-slate-800 text-base">Typical Defaults</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 text-xs font-semibold block">Default Grace Period</span>
              <span className="font-bold text-slate-900 text-lg">30 Minutes</span>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 text-xs font-semibold block">Default Platform Commission</span>
              <span className="font-bold text-slate-900 text-lg">10%</span>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 text-xs font-semibold block">Overstay Billing Penalty</span>
              <span className="font-bold text-slate-900 text-lg">Set per-facility</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
