"use client";

import { useEffect, useState } from 'react';
import { 
  DollarSign, Briefcase, RefreshCcw, CheckCircle, Clock, 
  RefreshCw, AlertTriangle, ShieldCheck
} from 'lucide-react';
import {
  listRefundRequests,
  approveRefundRequest,
  listSettlements,
  calculateSettlements,
  settlePayout,
  RefundRequest,
  Settlement,
} from '@/lib/payments';

export default function FinanceManagement() {
  const [activeTab, setActiveTab] = useState<'refunds' | 'settlements'>('refunds');
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [refRes, setRes] = await Promise.all([
        listRefundRequests().catch(() => ({ refunds: [] })),
        listSettlements().catch(() => ({ settlements: [] })),
      ]);
      setRefunds(refRes.refunds);
      setSettlements(setRes.settlements);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load financial data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApproveRefund = async (id: string) => {
    try {
      await approveRefundRequest(id);
      await loadData();
    } catch (err: any) {
      alert(err.message ?? 'Refund approval failed');
    }
  };

  const handleRunSettlements = async () => {
    const end = new Date().toISOString();
    const start = new Date(Date.now() - 30 * 86400000).toISOString();
    try {
      await calculateSettlements(start, end);
      await loadData();
    } catch (err: any) {
      alert(err.message ?? 'Settlement calculation failed');
    }
  };

  const handlePayout = async (id: string) => {
    try {
      await settlePayout(id);
      await loadData();
    } catch (err: any) {
      alert(err.message ?? 'Payout execution failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Financial Engine & Settlement Hub</h1>
          <p className="text-slate-500 mt-1 text-sm">Enforce Rule #9 threshold refund approvals and platform operator settlements.</p>
        </div>
        <button
          onClick={loadData}
          className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Ledger
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-slate-100/50 p-1 rounded-xl w-fit border border-slate-200">
        <button
          onClick={() => setActiveTab('refunds')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'refunds' ? 'bg-white text-slate-900 shadow-sm border' : 'text-slate-500'
          }`}
        >
          <RefreshCcw className="w-4 h-4 text-rose-600" />
          Rule #9 Refund Queue ({refunds.length})
        </button>
        <button
          onClick={() => setActiveTab('settlements')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'settlements' ? 'bg-white text-slate-900 shadow-sm border' : 'text-slate-500'
          }`}
        >
          <Briefcase className="w-4 h-4 text-emerald-600" />
          Operator Settlements ({settlements.length})
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      {/* Refunds Queue Tab */}
      {activeTab === 'refunds' && (
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12 text-slate-400 text-sm">Loading refund queue...</div>
          ) : refunds.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
              <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
              No pending refund approval requests in queue.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {refunds.map((ref) => (
                <div key={ref.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">{ref.amount} ETB Refund</h3>
                      <p className="text-slate-500 text-xs mt-0.5">Reason: "{ref.reason}"</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                        ref.requiresSecondApproval
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {ref.requiresSecondApproval ? '2-Person Needed' : ref.status}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs space-y-1 text-slate-600">
                    <p>Requested by: {ref.requestedBy?.name ?? 'Manager'}</p>
                    {ref.firstApprovedById && <p className="text-emerald-700 font-semibold">1st Approved by user ID: {ref.firstApprovedById}</p>}
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => handleApproveRefund(ref.id)}
                      className="flex-1 flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 rounded-lg"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Approve & Release Funds (Rule #9)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Settlements Tab */}
      {activeTab === 'settlements' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Settlement Engine</h3>
              <p className="text-xs text-slate-500">Calculate gross revenue, 15% platform take-rate, and operator payouts.</p>
            </div>
            <button
              onClick={handleRunSettlements}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm"
            >
              Run Settlement Calculation
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 uppercase font-bold">
                <tr>
                  <th className="px-6 py-4">Company</th>
                  <th className="px-6 py-4">Gross Revenue</th>
                  <th className="px-6 py-4">Platform Commission</th>
                  <th className="px-6 py-4">Net Payout</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {settlements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-400 text-xs">No settlement records found. Click Run Settlement Calculation.</td>
                  </tr>
                ) : (
                  settlements.map((set) => (
                    <tr key={set.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-bold text-slate-900">{set.company?.name ?? set.companyId}</td>
                      <td className="px-6 py-4 text-slate-700 font-mono">{set.totalGrossRevenue} ETB</td>
                      <td className="px-6 py-4 text-indigo-700 font-mono font-semibold">{set.platformCommission} ETB</td>
                      <td className="px-6 py-4 text-emerald-700 font-mono font-bold">{set.netPayoutAmount} ETB</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${set.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {set.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {set.status !== 'PAID' && (
                          <button
                            onClick={() => handlePayout(set.id)}
                            className="px-3 py-1 bg-emerald-600 text-white font-bold text-xs rounded hover:bg-emerald-700"
                          >
                            Execute Payout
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
      )}
    </div>
  );
}
