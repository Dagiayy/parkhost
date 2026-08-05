"use client";

import { useEffect, useState } from 'react';
import { ReceiptText, RefreshCw, RefreshCcw, X, Loader2, FileText, AlertCircle } from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { listFacilityPayments, createRefundRequest, getReceipt, Payment, Receipt } from '@/lib/payments';
import { ApiError } from '@/lib/api';

export default function TransactionsPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Payment | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) {
          setSelectedFacilityId(res.facilities[0].id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load your facilities. Please retry.');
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
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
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

      {error && (
        <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm p-4 rounded-xl font-semibold">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="p-4 pl-6">Transaction ID</th>
                <th className="p-4">Method</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
                <th className="p-4 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800 text-sm">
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
                  <tr key={p.id} onClick={() => setSelected(p)} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer">
                    <td className="p-4 pl-6 font-mono font-bold text-slate-900 dark:text-white">{p.id.slice(0, 8)}...</td>
                    <td className="p-4 font-semibold text-slate-700 dark:text-slate-300">{p.method}</td>
                    <td className="p-4 font-mono font-bold text-emerald-700 dark:text-emerald-400">{p.amount} ETB</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300">
                        {p.status}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-slate-500 dark:text-slate-400">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td className="p-4 pr-6 text-right">
                      {p.status === 'SUCCESSFUL' && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleRequestRefund(p.id, p.amount); }}
                          className="px-3 py-1 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 font-bold text-xs rounded border border-amber-200 dark:border-amber-800 flex items-center gap-1 ml-auto"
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

      {selected && (
        <PaymentDetailModal
          payment={selected}
          onClose={() => setSelected(null)}
          onRequestRefund={selected.status === 'SUCCESSFUL' ? () => { const p = selected; setSelected(null); handleRequestRefund(p.id, p.amount); } : undefined}
        />
      )}
    </div>
  );
}

function PaymentDetailModal({ payment, onClose, onRequestRefund }: { payment: Payment; onClose: () => void; onRequestRefund?: () => void }) {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);

  const loadReceipt = async () => {
    setReceiptLoading(true);
    setReceiptError(null);
    try {
      setReceipt(await getReceipt(payment.id));
    } catch (err) {
      setReceiptError(err instanceof ApiError ? err.message : 'No receipt available for this payment');
    } finally {
      setReceiptLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white text-lg font-mono">{payment.id.slice(0, 8)}...</h2>
            <p className="text-xs text-slate-400 mt-0.5">{new Date(payment.createdAt).toLocaleString()}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 text-[10px] font-bold uppercase rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300">{payment.status}</span>
            <span className="px-2.5 py-1 text-[10px] font-bold uppercase rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">{payment.method}</span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-lg p-3 text-sm space-y-1.5">
            <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Amount</span><span className="font-bold text-slate-900 dark:text-white">{payment.amount} ETB</span></div>
            {payment.booking && <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Booking</span><span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{payment.booking.bookingNumber}</span></div>}
            {payment.session && <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Vehicle</span><span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{payment.session.plateNumber}</span></div>}
            {payment.providerReference && <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Gateway reference</span><span className="font-mono text-xs text-slate-800 dark:text-slate-200">{payment.providerReference}</span></div>}
            {payment.recordedBy && <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Recorded by</span><span className="font-semibold text-slate-800 dark:text-slate-200">{payment.recordedBy.name}</span></div>}
          </div>

          {receipt ? (
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900 rounded-lg p-3 text-sm space-y-1">
              <p className="font-bold text-emerald-800 dark:text-emerald-300">Receipt {receipt.receiptNumber}</p>
              <p className="text-emerald-700 dark:text-emerald-400 text-xs">{receipt.metadata.facilityName} · {receipt.metadata.vehiclePlate} · {receipt.metadata.amount} {receipt.metadata.currency}</p>
            </div>
          ) : (
            <button
              onClick={loadReceipt}
              disabled={receiptLoading}
              className="w-full flex items-center justify-center gap-2 py-2 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-50"
            >
              {receiptLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
              View Receipt
            </button>
          )}
          {receiptError && <p className="text-xs text-slate-400 text-center">{receiptError}</p>}

          {onRequestRefund && (
            <button
              onClick={onRequestRefund}
              className="w-full py-2.5 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 font-bold rounded-xl border border-amber-200 dark:border-amber-800 transition-colors text-sm flex items-center justify-center gap-1.5"
            >
              <RefreshCcw className="w-3.5 h-3.5" /> Request Refund
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
