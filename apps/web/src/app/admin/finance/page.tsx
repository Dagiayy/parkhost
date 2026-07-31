"use client";

import { useEffect, useState } from 'react';
import {
  Briefcase, RefreshCcw, CheckCircle, XCircle,
  RefreshCw, ShieldCheck, Receipt as ReceiptIcon, X, Loader2, Calendar, User
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';
import {
  listRefundRequests,
  approveRefundRequest,
  rejectRefundRequest,
  listSettlements,
  calculateSettlements,
  settlePayout,
  getReceipt,
  RefundRequest,
  Settlement,
  Receipt,
} from '@/lib/payments';

export default function FinanceManagement() {
  const { user } = useAuth();
  const canProcessRefunds = user?.role === 'SUPER_ADMIN' || (user?.permissions ?? []).includes('CAN_PROCESS_REFUNDS');

  const [activeTab, setActiveTab] = useState<'refunds' | 'settlements'>('refunds');
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiptFor, setReceiptFor] = useState<string | null>(null);
  const [viewingSettlement, setViewingSettlement] = useState<Settlement | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [refundList, settlementList] = await Promise.all([
        listRefundRequests().catch(() => []),
        listSettlements().catch(() => []),
      ]);
      setRefunds(refundList);
      setSettlements(settlementList);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load financial data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const pendingRefunds = refunds.filter((r) => r.status === 'PENDING');

  const handleApproveRefund = async (id: string) => {
    setBusyId(id);
    try {
      await approveRefundRequest(id);
      await loadData();
    } catch (err: any) {
      alert(err.message ?? 'Refund approval failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectRefund = async (id: string) => {
    const reason = window.prompt('Reason for rejecting this refund request (min 3 characters):');
    if (!reason || reason.trim().length < 3) return;
    setBusyId(id);
    try {
      await rejectRefundRequest(id, reason.trim());
      await loadData();
    } catch (err: any) {
      alert(err.message ?? 'Refund rejection failed');
    } finally {
      setBusyId(null);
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
    setBusyId(id);
    try {
      await settlePayout(id);
      await loadData();
    } catch (err: any) {
      alert(err.message ?? 'Payout execution failed');
    } finally {
      setBusyId(null);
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
          Rule #9 Refund Queue ({pendingRefunds.length})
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

      {!canProcessRefunds && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-3 rounded-xl">
          Your role can view the refund queue but cannot approve or reject requests (requires CAN_PROCESS_REFUNDS).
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
              No refund requests in the ledger.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {refunds.map((ref) => (
                <div key={ref.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">{ref.amount} ETB Refund</h3>
                      <p className="text-slate-500 text-xs mt-0.5">Reason: &quot;{ref.reason}&quot;</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                        ref.status === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ref.status === 'REJECTED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ref.status}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs space-y-1 text-slate-600">
                    <p>Requested by: {ref.requestedBy?.name ?? 'Unknown'} ({ref.requestedBy?.role ?? '—'})</p>
                    {ref.reviewedBy && (
                      <p className="text-slate-700 font-semibold">
                        {ref.status === 'REJECTED' ? 'Rejected' : 'Approved'} by {ref.reviewedBy.name}
                      </p>
                    )}
                    {ref.rejectionReason && <p className="text-rose-700">Rejection reason: &quot;{ref.rejectionReason}&quot;</p>}
                  </div>

                  {ref.paymentId && (
                    <button
                      onClick={() => setReceiptFor(ref.paymentId)}
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"
                    >
                      <ReceiptIcon className="w-3.5 h-3.5" /> View Payment Receipt
                    </button>
                  )}

                  {ref.status === 'PENDING' && canProcessRefunds && (
                    <div className="flex gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => handleApproveRefund(ref.id)}
                        disabled={busyId === ref.id}
                        className="flex-1 flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs py-2 rounded-lg"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Approve (Rule #9)
                      </button>
                      <button
                        onClick={() => handleRejectRefund(ref.id)}
                        disabled={busyId === ref.id}
                        className="flex-1 flex items-center justify-center gap-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs py-2 rounded-lg"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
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
              <p className="text-xs text-slate-500">Calculate gross revenue, per-operator commission rate, and net payouts for the last 30 days.</p>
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
                    <tr key={set.id} onClick={() => setViewingSettlement(set)} className="hover:bg-slate-50 cursor-pointer">
                      <td className="px-6 py-4 font-bold text-slate-900">{set.company?.name ?? set.companyId}</td>
                      <td className="px-6 py-4 text-slate-700 font-mono">{set.grossAmount} ETB</td>
                      <td className="px-6 py-4 text-indigo-700 font-mono font-semibold">{set.commissionAmount} ETB</td>
                      <td className="px-6 py-4 text-emerald-700 font-mono font-bold">{set.netPayable} ETB</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${set.status === 'SETTLED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {set.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {set.status !== 'SETTLED' && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handlePayout(set.id); }}
                            disabled={busyId === set.id}
                            className="px-3 py-1 bg-emerald-600 disabled:opacity-50 text-white font-bold text-xs rounded hover:bg-emerald-700"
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

      {receiptFor && <ReceiptModal paymentId={receiptFor} onClose={() => setReceiptFor(null)} />}
      {viewingSettlement && <SettlementDetailModal settlement={viewingSettlement} onClose={() => setViewingSettlement(null)} />}
    </div>
  );
}

function ReceiptModal({ paymentId, onClose }: { paymentId: string; onClose: () => void }) {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        setReceipt(await getReceipt(paymentId));
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load receipt');
      } finally {
        setLoading(false);
      }
    })();
  }, [paymentId]);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-lg flex items-center gap-2"><ReceiptIcon className="w-5 h-5 text-emerald-600" /> Payment Receipt</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5">
          {loading ? (
            <div className="flex items-center justify-center py-8 text-slate-400 text-xs gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading…
            </div>
          ) : error ? (
            <p className="text-xs text-rose-600">{error}</p>
          ) : receipt ? (
            <div className="space-y-3 text-sm">
              <div className="text-center pb-3 border-b border-dashed border-slate-200">
                <p className="font-mono font-bold text-slate-900 text-lg">{receipt.receiptNumber}</p>
                <p className="text-xs text-slate-400">{new Date(receipt.metadata.timestamp).toLocaleString()}</p>
              </div>
              <div className="flex justify-between"><span className="text-slate-500">Vehicle</span><span className="font-semibold text-slate-800">{receipt.metadata.vehiclePlate}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Facility</span><span className="font-semibold text-slate-800">{receipt.metadata.facilityName}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Method</span><span className="font-semibold text-slate-800">{receipt.metadata.method}</span></div>
              <div className="flex justify-between pt-2 border-t border-slate-100 font-bold"><span className="text-slate-700">Amount Paid</span><span className="text-emerald-700">{receipt.metadata.amount} {receipt.metadata.currency}</span></div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SettlementDetailModal({ settlement, onClose }: { settlement: Settlement; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-lg flex items-center gap-2"><Briefcase className="w-5 h-5 text-indigo-600" /> Settlement Detail</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <p className="font-bold text-slate-900">{settlement.company?.name ?? settlement.companyId}</p>
          <div className="flex items-center gap-2 text-slate-600 text-xs">
            <Calendar className="w-3.5 h-3.5" /> {new Date(settlement.periodStart).toLocaleDateString()} – {new Date(settlement.periodEnd).toLocaleDateString()}
          </div>
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="text-slate-500">Gross Revenue</span><span className="font-mono text-slate-700">{settlement.grossAmount} ETB</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Platform Commission</span><span className="font-mono text-indigo-700">{settlement.commissionAmount} ETB</span></div>
            <div className="flex justify-between pt-1.5 border-t border-slate-200 font-bold"><span className="text-slate-700">Net Payable</span><span className="font-mono text-emerald-700">{settlement.netPayable} ETB</span></div>
          </div>
          <div className="flex justify-between items-center text-xs pt-1">
            <span className="px-2 py-0.5 rounded font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200">{settlement.status}</span>
            {settlement.settledBy && (
              <span className="flex items-center gap-1 text-slate-500"><User className="w-3.5 h-3.5" /> Settled by {settlement.settledBy.name}</span>
            )}
          </div>
          {settlement.settledAt && (
            <p className="text-[11px] text-slate-400">Paid out {new Date(settlement.settledAt).toLocaleString()}</p>
          )}
        </div>
      </div>
    </div>
  );
}
