"use client";

import { useEffect, useState } from 'react';
import { DollarSign, Tag, AlertTriangle, CheckCircle, Send, Lock, Clock } from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import {
  getFacilityPricing,
  createPriceChangeRequest,
  listFacilityPriceChangeRequests,
  FacilityPricing,
  PriceChangeRequest,
} from '@/lib/pricing';

export default function PricingPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [pricing, setPricing] = useState<FacilityPricing | null>(null);
  const [history, setHistory] = useState<PriceChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state - hourlyRate and overstayChargePerHour are required on every request
  // (see upsertFacilityPricingSchema), so both are editable, pre-filled from current pricing.
  const [proposedRate, setProposedRate] = useState('');
  const [proposedOverstayRate, setProposedOverstayRate] = useState('');
  const [reasonPreset, setReasonPreset] = useState('Market Adjustment');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) {
          setSelectedFacilityId(res.facilities[0].id);
        }
      } catch (err) {
        console.error('Failed to load facilities', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const loadFacilityData = async (facilityId: string) => {
    if (!facilityId) return;
    try {
      const [pricingRes, historyRes] = await Promise.all([
        getFacilityPricing(facilityId).catch(() => ({ pricing: null })),
        listFacilityPriceChangeRequests(facilityId).catch(() => ({ requests: [] })),
      ]);
      setPricing(pricingRes.pricing);
      setHistory(historyRes.requests);
      if (pricingRes.pricing) {
        setProposedRate(pricingRes.pricing.hourlyRate);
        setProposedOverstayRate(pricingRes.pricing.overstayChargePerHour);
      }
    } catch (err) {
      console.error('Failed loading facility pricing data', err);
    }
  };

  useEffect(() => {
    if (selectedFacilityId) {
      loadFacilityData(selectedFacilityId);
    }
  }, [selectedFacilityId]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const rateNum = parseFloat(proposedRate);
    const overstayNum = parseFloat(proposedOverstayRate);
    if (isNaN(rateNum) || rateNum <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid positive proposed hourly rate.' });
      return;
    }
    if (isNaN(overstayNum) || overstayNum < 0) {
      setMessage({ type: 'error', text: 'Please enter a valid overstay charge per hour.' });
      return;
    }
    setSubmitting(true);
    try {
      await createPriceChangeRequest(
        selectedFacilityId,
        { hourlyRate: rateNum, overstayChargePerHour: overstayNum },
        reasonPreset,
      );
      setMessage({ type: 'success', text: 'Price change request submitted to Super Admin (Rule #4).' });
      await loadFacilityData(selectedFacilityId);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message ?? 'Submission failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const selectedFacility = facilities.find((f) => f.id === selectedFacilityId);

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <DollarSign className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Pricing Management</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            View approved rates and submit price-change requests to Super Admin under Rule #4.
          </p>
        </div>
      </div>

      {/* Facility Selector */}
      {facilities.length > 0 && (
        <div className="card-3d bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-4">
          <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Select Facility:</label>
          <select
            value={selectedFacilityId}
            onChange={(e) => setSelectedFacilityId(e.target.value)}
            className="border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.city})
              </option>
            ))}
          </select>
        </div>
      )}

      {message && (
        <div
          className={`p-4 rounded-xl text-sm font-medium ${
            message.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
              : 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Approved Rates & Request Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-8 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center">
                <Lock className="w-5 h-5 mr-2 text-slate-400" />
                Approved Base Rates
              </h2>
              <span className="bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 px-3 py-1 rounded-full text-xs font-bold flex items-center">
                <CheckCircle className="w-3 h-3 mr-1" /> Active
              </span>
            </div>

            <p className="text-sm text-slate-500 dark:text-slate-400">
              Under Rule #4, Facility Managers cannot edit base prices directly. Submitting a change request creates a pending entry for Super Admin review.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Hourly Rate</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white">
                  {pricing?.hourlyRate ?? selectedFacility?.pricePerHour ?? '20'} ETB
                </p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Daily Rate</p>
                <p className="text-3xl font-bold text-slate-900 dark:text-white">
                  {pricing?.dailyRate ?? 'Not set'} {pricing?.dailyRate && 'ETB'}
                </p>
              </div>
              <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900 rounded-xl">
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400 mb-1 flex items-center">
                  <AlertTriangle className="w-3 h-3 mr-1" /> Overstay Penalty
                </p>
                <p className="text-3xl font-bold text-rose-700 dark:text-rose-400">
                  {pricing?.overstayChargePerHour ?? '30'} <span className="text-xs font-medium">ETB / hr</span>
                </p>
              </div>
            </div>

            {/* Request Form */}
            <form onSubmit={handleSubmitRequest} className="border-t border-slate-100 dark:border-slate-800 pt-6 space-y-4">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Request Price Change</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Proposed Hourly Rate (ETB)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="e.g. 25.00"
                    value={proposedRate}
                    onChange={(e) => setProposedRate(e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Overstay Charge (ETB/hr)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 30.00"
                    value={proposedOverstayRate}
                    onChange={(e) => setProposedOverstayRate(e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Reason for Change</label>
                  <select
                    value={reasonPreset}
                    onChange={(e) => setReasonPreset(e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm font-medium"
                  >
                    <option value="Market Adjustment">Market Adjustment</option>
                    <option value="Facility Upgrade">Facility Upgrade</option>
                    <option value="Seasonal Demand">Seasonal Demand</option>
                  </select>
                </div>
              </div>
              <p className="text-xs text-slate-400">Both the hourly rate and overstay charge are required on every request, even if you&apos;re only changing one.</p>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 transition-all flex items-center text-sm disabled:opacity-50"
              >
                <Send className="w-4 h-4 mr-2" />
                {submitting ? 'Submitting...' : 'Submit Request to Admin'}
              </button>
            </form>
          </div>
        </div>

        {/* Request History */}
        <div className="space-y-6">
          <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center">
              <Clock className="w-5 h-5 mr-2 text-indigo-600 dark:text-indigo-400" />
              Request History
            </h2>

            {history.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No previous price change requests for this facility.</p>
            ) : (
              <div className="space-y-3">
                {history.map((req) => (
                  <div key={req.id} className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-xl space-y-1 text-xs">
                    <div className="flex justify-between font-bold">
                      <span className="text-slate-800 dark:text-slate-200">
                        Hourly: {String(req.requestedChanges?.hourlyRate ?? '-')} ETB
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] uppercase ${
                          req.status === 'APPROVED'
                            ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                            : req.status === 'PENDING'
                            ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
                            : 'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-300'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    {req.note && <p className="text-slate-500 dark:text-slate-400 italic">&quot;{req.note}&quot;</p>}
                    {req.status === 'REJECTED' && req.rejectionReason && (
                      <p className="text-rose-600 dark:text-rose-400">Rejected: &quot;{req.rejectionReason}&quot;</p>
                    )}
                    <p className="text-slate-400 text-[10px]">{new Date(req.createdAt).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
