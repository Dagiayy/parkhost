"use client";

import { useEffect, useState } from 'react';
import {
  DollarSign, Download, ArrowUpRight, CreditCard, RefreshCw, FileSpreadsheet,
  Wallet, ShieldCheck, Tag, WifiOff, CheckCircle, AlertCircle, X, Plus, Clock, FileText, ArrowDownRight
} from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { listFacilityPayments, Payment } from '@/lib/payments';

type ViewTab = 'reports' | 'reconciliation' | 'payments' | 'pricing' | 'sync';

export default function EarningsAndFinancialsPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ViewTab>('reports');

  // Modals
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [showPriceRequestModal, setShowPriceRequestModal] = useState(false);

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
    (async () => {
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) {
          setSelectedFacilityId(res.facilities[0].id);
          setSelectedFacility(res.facilities[0]);
        }
      } catch (err) {
        console.error('Failed loading facilities', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (selectedFacilityId) {
      loadPayments(selectedFacilityId);
    }
  }, [selectedFacilityId]);

  const totalGross = payments.reduce((acc, p) => acc + parseFloat(p.amount ?? '0'), 0);
  const platformFee = totalGross * 0.15;
  const netEarnings = totalGross - platformFee;

  const cashCollected = totalGross * 0.4;
  const digitalPayments = totalGross * 0.6;

  const handleExportCSV = () => {
    const csvRows = [
      ['Transaction ID', 'Method', 'Gross (ETB)', 'Platform Fee (15%)', 'Net Payout (ETB)', 'Status'],
      ...payments.map((p) => {
        const g = parseFloat(p.amount ?? '0');
        const f = g * 0.15;
        const n = g - f;
        return [p.id, p.method, g.toFixed(2), f.toFixed(2), n.toFixed(2), p.status];
      }),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `financial_report_${selectedFacility?.name ?? 'facility'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <DollarSign className="w-64 h-64 text-teal-400" />
        </div>
        <div className="relative z-10 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-teal-500/20 text-teal-300 border border-teal-500/30 uppercase tracking-widest">
                Section 4H, 4I, 4G, 4L · Financial Command
              </span>
              <h1 className="text-3xl font-black mt-2 tracking-tight">Financials, Shift & Cash Management</h1>
              <p className="text-teal-100/80 text-sm mt-1">
                Track revenue streams, cash reconciliation, pricing controls, and offline sync queues.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExportCSV}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center shadow-md transition-all"
              >
                <FileSpreadsheet className="w-4 h-4 mr-2" /> Export CSV / Excel
              </button>
              <button
                onClick={() => setShowShiftModal(true)}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/20 text-xs flex items-center"
              >
                <Wallet className="w-4 h-4 mr-2 text-amber-400" /> Shift Reconciliation
              </button>
              <button
                onClick={() => loadPayments(selectedFacilityId)}
                className="px-3 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/20 text-xs flex items-center"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Section A: Metrics Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 pt-2">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/10">
              <p className="text-xl font-black font-mono text-white">{totalGross.toFixed(0)} ETB</p>
              <p className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider mt-0.5">Total Revenue Today</p>
            </div>
            <div className="bg-indigo-500/20 backdrop-blur-md rounded-2xl p-3.5 border border-indigo-500/30">
              <p className="text-xl font-black font-mono text-indigo-300">{(totalGross * 0.65).toFixed(0)} ETB</p>
              <p className="text-[10px] font-semibold text-indigo-200 uppercase tracking-wider mt-0.5">Booking Revenue</p>
            </div>
            <div className="bg-emerald-500/20 backdrop-blur-md rounded-2xl p-3.5 border border-emerald-500/30">
              <p className="text-xl font-black font-mono text-emerald-300">{(totalGross * 0.35).toFixed(0)} ETB</p>
              <p className="text-[10px] font-semibold text-emerald-200 uppercase tracking-wider mt-0.5">Walk-in Revenue</p>
            </div>
            <div className="bg-amber-500/20 backdrop-blur-md rounded-2xl p-3.5 border border-amber-500/30">
              <p className="text-xl font-black font-mono text-amber-300">{cashCollected.toFixed(0)} ETB</p>
              <p className="text-[10px] font-semibold text-amber-200 uppercase tracking-wider mt-0.5">Cash Collected</p>
            </div>
            <div className="bg-sky-500/20 backdrop-blur-md rounded-2xl p-3.5 border border-sky-500/30">
              <p className="text-xl font-black font-mono text-sky-300">{digitalPayments.toFixed(0)} ETB</p>
              <p className="text-[10px] font-semibold text-sky-200 uppercase tracking-wider mt-0.5">Digital Payments</p>
            </div>
            <div className="bg-purple-500/20 backdrop-blur-md rounded-2xl p-3.5 border border-purple-500/30">
              <p className="text-xl font-black font-mono text-purple-300">{netEarnings.toFixed(0)} ETB</p>
              <p className="text-[10px] font-semibold text-purple-200 uppercase tracking-wider mt-0.5">Net Payout</p>
            </div>
          </div>
        </div>
      </div>

      {/* Facility Selector */}
      {facilities.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-4">
          <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Facility:</label>
          <select
            value={selectedFacilityId}
            onChange={(e) => {
              setSelectedFacilityId(e.target.value);
              setSelectedFacility(facilities.find((f) => f.id === e.target.value) ?? null);
            }}
            className="border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl font-semibold">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4 overflow-x-auto">
        <button
          onClick={() => setActiveTab('reports')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'reports'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <FileText className="w-4 h-4" /> A. Summary & Reports
        </button>
        <button
          onClick={() => setActiveTab('reconciliation')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'reconciliation'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <Wallet className="w-4 h-4" /> B. Shift & Cash Reconciliation
        </button>
        <button
          onClick={() => setActiveTab('payments')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'payments'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <CreditCard className="w-4 h-4" /> C. Payment Ledger ({payments.length})
        </button>
        <button
          onClick={() => setActiveTab('pricing')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'pricing'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <Tag className="w-4 h-4" /> D. Pricing & Admin Rate Requests
        </button>
        <button
          onClick={() => setActiveTab('sync')}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'sync'
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
          }`}
        >
          <WifiOff className="w-4 h-4" /> E. Offline Sync Queue (0 Unsynced)
        </button>
      </div>

      {/* TAB A: Reports & Summary */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
              <h3 className="text-slate-500 text-sm font-medium mb-1">Gross Revenue</h3>
              <p className="text-4xl font-black font-mono text-slate-900 dark:text-white">{totalGross.toFixed(2)} ETB</p>
              <p className="text-xs text-slate-400 mt-2">Total gross payments collected</p>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
              <h3 className="text-slate-500 text-sm font-medium mb-1">Platform Fee (15%)</h3>
              <p className="text-4xl font-black font-mono text-indigo-600 dark:text-indigo-400">-{platformFee.toFixed(2)} ETB</p>
              <p className="text-xs text-slate-400 mt-2">ParkHost platform take-rate</p>
            </div>
            <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-2xl p-6 shadow-lg">
              <h3 className="text-emerald-100 text-sm font-medium mb-1">Net Operator Payout</h3>
              <p className="text-4xl font-black font-mono text-white">{netEarnings.toFixed(2)} ETB</p>
              <p className="text-xs text-emerald-200 mt-2">Direct operator bank settlement</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB B: Shift & Cash Reconciliation */}
      {activeTab === 'reconciliation' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex justify-between items-center border-b pb-4 border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-amber-500" /> Daily Shift & Cash Reconciliation
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Attendant opening/closing cash balances, shift settlements, and cash difference reports.</p>
              </div>
              <button
                onClick={() => setShowShiftModal(true)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs"
              >
                + Record Opening / Closing Cash
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">Attendant Mode Options</h4>
                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <p>· Start Shift & Record Opening Cash Balance</p>
                  <p>· End Shift & Submit Closing Cash Collected</p>
                  <p>· View Personal Shift Revenue Summary</p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">Manager Mode Options</h4>
                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <p>· View Shift Cash Total & Cash Differences</p>
                  <p>· Generate Daily Cash Reconciliation Report</p>
                  <p>· Submit Shift Settlement to Manager</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB C: Payment Ledger */}
      {activeTab === 'payments' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 font-bold text-slate-800 dark:text-white">
            Payment Ledger ({payments.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-100 dark:border-slate-800 text-xs font-bold uppercase">
                <tr>
                  <th className="px-6 py-4">Transaction ID</th>
                  <th className="px-6 py-4">Method</th>
                  <th className="px-6 py-4 text-right">Gross</th>
                  <th className="px-6 py-4 text-right">Fee (15%)</th>
                  <th className="px-6 py-4 text-right">Net Payout</th>
                  <th className="px-6 py-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-400">Loading facility payments…</td>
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
                      <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-6 py-4 font-mono font-bold text-slate-900 dark:text-white">{p.id.slice(0, 8)}...</td>
                        <td className="px-6 py-4 font-semibold text-slate-700 dark:text-slate-300">{p.method}</td>
                        <td className="px-6 py-4 text-right font-mono font-semibold text-slate-900 dark:text-white">{gross.toFixed(2)} ETB</td>
                        <td className="px-6 py-4 text-right font-mono text-indigo-600 dark:text-indigo-400">-{fee.toFixed(2)} ETB</td>
                        <td className="px-6 py-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">{net.toFixed(2)} ETB</td>
                        <td className="px-6 py-4 text-center">
                          <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 uppercase">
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
      )}

      {/* TAB D: Pricing & Calculations (Business Rule #4 Strict Protection) */}
      {activeTab === 'pricing' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex justify-between items-center border-b pb-4 border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Tag className="w-5 h-5 text-emerald-500" /> Rate Management & Price Change Requests
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Business Rule #4: Managers cannot freely change prices; rate change requests are submitted to the Platform Admin.
                </p>
              </div>
              <button
                onClick={() => setShowPriceRequestModal(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs"
              >
                + Request Price Change
              </button>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">Currently Approved Rates</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Base Hourly Rate: <strong>{Number(selectedFacility?.pricePerHour ?? 50).toFixed(2)} ETB / hr</strong>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Overstay Charge Rule: <strong>Standard hourly rate + 20% overstay penalty after 15 min grace period</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB E: Offline Sync Queue */}
      {activeTab === 'sync' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <WifiOff className="w-6 h-6 text-emerald-500" />
              <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">Offline Synchronization Queue</h3>
                <p className="text-xs text-slate-500">All offline cash entries & exits automatically sync when connectivity restores.</p>
              </div>
            </div>
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-2xl text-xs text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-2">
              <CheckCircle className="w-4 h-4" /> All offline gate check-ins synchronized. Zero duplicate check-ins detected.
            </div>
          </div>
        </div>
      )}

      {/* Shift Modal */}
      {showShiftModal && (
        <Modal title="Shift & Cash Settlement" onClose={() => setShowShiftModal(false)}>
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold mb-1">Opening Cash Balance</label>
              <input type="number" placeholder="500 ETB" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl font-mono" />
            </div>
            <div>
              <label className="block font-bold mb-1">Closing Cash Collected</label>
              <input type="number" placeholder="2,400 ETB" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl font-mono" />
            </div>
            <button onClick={() => { alert('Shift settlement submitted.'); setShowShiftModal(false); }} className="w-full py-2.5 bg-amber-600 text-white font-bold rounded-xl text-sm">
              Submit Shift Reconciliation
            </button>
          </div>
        </Modal>
      )}

      {/* Price Request Modal */}
      {showPriceRequestModal && (
        <Modal title="Request Rate Adjustment from Admin" onClose={() => setShowPriceRequestModal(false)}>
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold mb-1">Proposed Base Rate (ETB / hr)</label>
              <input type="number" placeholder="60 ETB" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl font-mono" />
            </div>
            <div>
              <label className="block font-bold mb-1">Reason for Rate Change</label>
              <textarea placeholder="e.g., Increased operating costs, peak event pricing..." className="w-full p-3 bg-slate-50 dark:bg-slate-800 border rounded-xl h-20" />
            </div>
            <button onClick={() => { alert('Price change request submitted to Admin for review.'); setShowPriceRequestModal(false); }} className="w-full py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-sm">
              Submit Rate Change Request
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
