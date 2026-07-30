"use client";

import { useEffect, useState } from 'react';
import { DollarSign, Download, ArrowUpRight, CreditCard, RefreshCw } from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { listFacilityPayments, Payment } from '@/lib/payments';

export default function EarningsAndTransactions() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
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
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const loadPayments = async (facilityId: string) => {
    if (!facilityId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await listFacilityPayments(facilityId);
      setPayments(res.payments);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load earnings payments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedFacilityId) {
      loadPayments(selectedFacilityId);
    }
  }, [selectedFacilityId]);

  const totalGross = payments.reduce((acc, p) => acc + parseFloat(p.amount ?? '0'), 0);
  const platformFee = totalGross * 0.15;
  const netEarnings = totalGross - platformFee;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <DollarSign className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Earnings & Transactions</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Track gross revenue, 15% platform take-rate, and net payouts.
          </p>
        </div>
        <button
          onClick={() => loadPayments(selectedFacilityId)}
          className="relative z-10 mt-4 md:mt-0 flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg transition-colors border border-emerald-400 text-sm"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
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
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h3 className="text-slate-500 text-sm font-medium mb-1">Gross Revenue</h3>
          <p className="text-4xl font-bold text-slate-900">{totalGross.toFixed(2)} ETB</p>
          <p className="text-xs text-slate-400 mt-2">Total payments collected</p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <h3 className="text-slate-500 text-sm font-medium mb-1">Platform Fee (15%)</h3>
          <p className="text-4xl font-bold text-indigo-600">-{platformFee.toFixed(2)} ETB</p>
          <p className="text-xs text-slate-400 mt-2">ParkHost take-rate</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 text-white rounded-2xl p-6 shadow-sm">
          <h3 className="text-emerald-100 text-sm font-medium mb-1">Net Earnings Payout</h3>
          <p className="text-4xl font-bold text-white">{netEarnings.toFixed(2)} ETB</p>
          <p className="text-xs text-emerald-200 mt-2">Net operator revenue</p>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 font-bold text-slate-800">
          Payment Ledger ({payments.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100 text-xs font-bold uppercase">
              <tr>
                <th className="px-6 py-4">Transaction ID</th>
                <th className="px-6 py-4">Method</th>
                <th className="px-6 py-4 text-right">Gross</th>
                <th className="px-6 py-4 text-right">Fee (15%)</th>
                <th className="px-6 py-4 text-right">Net</th>
                <th className="px-6 py-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">Loading facility earnings...</td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 font-medium">No payment ledger records found.</td>
                </tr>
              ) : (
                payments.map((p) => {
                  const gross = parseFloat(p.amount);
                  const fee = gross * 0.15;
                  const net = gross - fee;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-slate-900">{p.id.slice(0, 8)}...</td>
                      <td className="px-6 py-4 font-semibold text-slate-700">{p.method}</td>
                      <td className="px-6 py-4 text-right font-mono font-semibold text-slate-900">{gross.toFixed(2)} ETB</td>
                      <td className="px-6 py-4 text-right font-mono text-indigo-700">-{fee.toFixed(2)} ETB</td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-emerald-700">{net.toFixed(2)} ETB</td>
                      <td className="px-6 py-4 text-center">
                        <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800 uppercase">
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
