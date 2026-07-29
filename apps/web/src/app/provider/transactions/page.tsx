"use client";

import { useEffect, useState } from 'react';
import { ReceiptText, RefreshCw, RefreshCcw } from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { listFacilityPayments, createRefundRequest, Payment } from '@/lib/payments';

export default function TransactionsPage() {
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

  const loadFacilityPayments = async (facilityId: string) => {
    if (!facilityId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await listFacilityPayments(facilityId);
      setPayments(res.payments);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load facility payments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedFacilityId) {
      loadFacilityPayments(selectedFacilityId);
    }
  }, [selectedFacilityId]);

  const handleRequestRefund = async (paymentId: string, amount: string) => {
    const reason = prompt('Enter reason for refund:') ?? undefined;
    if (!reason) return;
    try {
      await createRefundRequest(paymentId, parseFloat(amount), reason);
      alert('Refund request submitted to Admin approval queue (Rule #9).');
      await loadFacilityPayments(selectedFacilityId);
    } catch (err: any) {
      alert(err.message ?? 'Refund request failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <ReceiptText className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Transactions & Payment Ledger</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Detailed ledger of mobile money, bank, and cash payments.
          </p>
        </div>
        <button
          onClick={() => loadFacilityPayments(selectedFacilityId)}
          className="relative z-10 mt-4 md:mt-0 flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg transition-colors border border-emerald-400 text-sm"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Facility Selector */}
      {facilities.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
          <label className="text-sm font-bold text-slate-700">Select Facility:</label>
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

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <th className="p-4 pl-6">Transaction ID</th>
                <th className="p-4">Method</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
                <th className="p-4 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">Loading facility transactions...</td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 font-medium">No transaction records found for this facility.</td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 pl-6 font-mono font-bold text-slate-900">{p.id.slice(0, 8)}...</td>
                    <td className="p-4 font-semibold text-slate-700">{p.method}</td>
                    <td className="p-4 font-mono font-bold text-emerald-700">{p.amount} ETB</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                        {p.status}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-slate-500">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td className="p-4 pr-6 text-right">
                      {p.status === 'SUCCESSFUL' && (
                        <button
                          onClick={() => handleRequestRefund(p.id, p.amount)}
                          className="px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs rounded border border-amber-200 flex items-center gap-1 ml-auto"
                        >
                          <RefreshCcw className="w-3 h-3" /> Request Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
