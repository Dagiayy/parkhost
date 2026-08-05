"use client";

import { useEffect, useState } from 'react';
import {
  BarChart3, Car, DoorOpen, DollarSign, Wallet, CreditCard,
  RefreshCcw, XCircle, AlertTriangle, Users, Loader2, Download, AlertCircle
} from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { ApiError } from '@/lib/api';
import {
  getBookingsRevenueReport,
  getRatesReport,
  getCashDigitalSplitReport,
  getReconciliationReport,
  downloadReportCsv,
  BookingsRevenueRow,
  RatesRow,
  CashDigitalSplitRow,
  ReconciliationReport,
} from '@/lib/reports';

function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return { startDate: start.toISOString(), endDate: new Date().toISOString() };
}

export default function ReportsPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [revenue, setRevenue] = useState<BookingsRevenueRow[]>([]);
  const [rates, setRates] = useState<RatesRow[]>([]);
  const [split, setSplit] = useState<CashDigitalSplitRow[]>([]);
  const [reconciliation, setReconciliation] = useState<ReconciliationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) {
          setFacilityId(res.facilities[0].id);
        } else {
          // No facilities to report on - the facilityId effect below never fires, so
          // this is the only place that can turn off the initial spinner in that case.
          setLoading(false);
        }
      } catch (err) {
        // Previously: console.error only, leaving `loading` stuck true forever (the
        // facilityId effect below never runs without a facility) - a failed facilities
        // fetch looked like an infinite spinner with no explanation.
        setError(err instanceof ApiError ? err.message : 'Failed to load your facilities. Please retry.');
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!facilityId) return;
    (async () => {
      setLoading(true);
      setError(null);
      setForbidden(false);
      try {
        const range = { ...todayRange(), facilityId };
        const [rev, rat, spl, recon] = await Promise.all([
          getBookingsRevenueReport(range),
          getRatesReport(range),
          getCashDigitalSplitReport(range),
          getReconciliationReport(facilityId),
        ]);
        setRevenue(rev);
        setRates(rat);
        setSplit(spl);
        setReconciliation(recon);
      } catch (err: any) {
        if (err?.status === 403) setForbidden(true);
        else setError(err.message ?? 'Failed to load reports');
      } finally {
        setLoading(false);
      }
    })();
  }, [facilityId]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadReportCsv('bookings-revenue', { ...todayRange(), facilityId });
    } catch (err: any) {
      alert(err.message ?? 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const bookingsCreated = revenue.reduce((s, r) => s + r.bookingsCreated, 0);
  const walkIns = revenue.reduce((s, r) => s + r.walkIns, 0);
  const completed = revenue.reduce((s, r) => s + r.bookingsCompleted, 0);
  const grossRevenue = revenue.reduce((s, r) => s + r.revenueGross, 0);
  const cash = split.reduce((s, r) => s + r.revenueCash, 0);
  const digital = split.reduce((s, r) => s + r.revenueDigital, 0);
  const cancelled = rates.reduce((s, r) => s + r.bookingsCancelled, 0);
  const noShows = rates.reduce((s, r) => s + r.bookingsNoShow, 0);
  const refundsCount = rates.reduce((s, r) => s + r.refundsCount, 0);

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <BarChart3 className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Daily Reports & Analytics</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Monitor real-time performance, revenue splits, exceptions, and attendant cash collection — today.
          </p>
        </div>
        <div className="relative z-10 mt-6 md:mt-0">
          <button
            onClick={handleExport}
            disabled={exporting || forbidden}
            className="flex items-center px-6 py-3 bg-white text-emerald-900 font-bold rounded-xl shadow-lg hover:bg-emerald-50 transition-colors disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Download className="w-5 h-5 mr-2" />}
            Export Today&apos;s Report (CSV)
          </button>
        </div>
      </div>

      {facilities.length > 0 && (
        <div className="card-3d bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-4">
          <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Facility:</label>
          <select
            value={facilityId}
            onChange={(e) => setFacilityId(e.target.value)}
            className="border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>{f.name} ({f.city})</option>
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
      {forbidden && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-sm p-4 rounded-xl">
          These reports need the CAN_VIEW_FINANCIAL_REPORTS permission — ask your Super Admin to grant it.
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading reports…
        </div>
      ) : !forbidden && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Core Operational Metrics */}
            <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6">
              <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4 flex items-center">
                <Car className="w-4 h-4 mr-2" /> Traffic Today
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 dark:text-slate-300">Bookings Created</span>
                  <span className="text-xl font-bold text-slate-900 dark:text-white">{bookingsCreated}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 dark:text-slate-300">Walk-Ins</span>
                  <span className="text-xl font-bold text-slate-900 dark:text-white">{walkIns}</span>
                </div>
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                  <span className="font-bold text-slate-900 dark:text-white">Completed</span>
                  <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{completed}</span>
                </div>
              </div>
            </div>

            {/* Revenue Breakdown */}
            <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6">
              <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4 flex items-center">
                <DollarSign className="w-4 h-4 mr-2" /> Revenue Today
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 dark:text-slate-300">Cash</span>
                  <span className="text-xl font-bold text-slate-900 dark:text-white">{cash.toFixed(0)} ETB</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 dark:text-slate-300">Digital</span>
                  <span className="text-xl font-bold text-slate-900 dark:text-white">{digital.toFixed(0)} ETB</span>
                </div>
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                  <span className="font-bold text-slate-900 dark:text-white">Gross Total</span>
                  <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{grossRevenue.toFixed(0)} ETB</span>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6">
              <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4 flex items-center">
                <CreditCard className="w-4 h-4 mr-2" /> Collection Method
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 dark:text-slate-300 flex items-center"><Wallet className="w-4 h-4 mr-2 text-slate-400"/> Cash Collected</span>
                  <span className="text-xl font-bold text-slate-900 dark:text-white">{reconciliation?.totalCashCollected.toFixed(0) ?? '0'} ETB</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 dark:text-slate-300 flex items-center"><CreditCard className="w-4 h-4 mr-2 text-slate-400"/> Transactions</span>
                  <span className="text-xl font-bold text-slate-900 dark:text-white">{reconciliation?.transactionCount ?? 0}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Exceptions & Issues */}
            <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6 flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2 text-red-500" /> Exceptions & Irregularities
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                  <XCircle className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">{cancelled}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold mt-1">Cancelled</div>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-center">
                  <DoorOpen className="w-6 h-6 text-amber-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">{noShows}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold mt-1">No-shows</div>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-center col-span-2">
                  <RefreshCcw className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">{refundsCount}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold mt-1">Refund Requests Today</div>
                </div>
              </div>
            </div>

            {/* Attendant Cash Collection (real reconciliation data) */}
            <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6 flex items-center">
                <Users className="w-5 h-5 mr-2 text-emerald-600" /> Attendant Cash Collection Today
              </h3>
              <div className="space-y-4">
                {!reconciliation || reconciliation.byAttendant.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6">No cash payments recorded today.</p>
                ) : (
                  reconciliation.byAttendant.map((a) => (
                    <div key={a.attendantId} className="flex items-center justify-between p-4 border border-slate-100 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <div className="font-bold text-slate-900 dark:text-white">{a.attendantName}</div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-slate-900 dark:text-white">{a.count} Transactions</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{a.total.toFixed(0)} ETB Cash Collected</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
