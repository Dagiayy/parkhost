"use client";

import { useEffect, useState } from 'react';
import {
  Banknote, Clock, Users, RefreshCw, Wallet, Receipt, Loader2, AlertTriangle
} from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { getReconciliationReport, ReconciliationReport } from '@/lib/reports';

// This page used to model an "open register / cash float / close & reconcile variance"
// shift concept - there is no backend for that (no Shift/AttendantShift model or
// endpoint exists anywhere). What IS real and backend-supported is a live daily cash
// reconciliation: every CASH payment recorded today, broken down by who recorded it,
// down to the individual transaction (GET /reports/facilities/:id/reconciliation).
// This page is that, honestly - not a shift register.
export default function CashReconciliationPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [report, setReport] = useState<ReconciliationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) setFacilityId(res.facilities[0].id);
      } catch (err) {
        console.error('Failed loading facilities', err);
      }
    })();
  }, []);

  const load = async () => {
    if (!facilityId) return;
    setLoading(true);
    setError(null);
    setForbidden(false);
    try {
      const res = await getReconciliationReport(facilityId, date);
      setReport(res);
    } catch (err: any) {
      if (err?.status === 403) setForbidden(true);
      else setError(err.message ?? 'Failed to load reconciliation report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facilityId, date]);

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Banknote className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Cash Reconciliation</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Every cash payment recorded at the gate today, by attendant and by transaction.
          </p>
        </div>
        <div className="relative z-10 mt-6 md:mt-0 flex items-center gap-2">
          <button
            onClick={load}
            className="flex items-center px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/20 transition-colors backdrop-blur-sm text-sm"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="card-3d bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center gap-4">
        {facilities.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Facility:</label>
            <select
              value={facilityId}
              onChange={(e) => setFacilityId(e.target.value)}
              className="border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {facilities.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.city})</option>)}
            </select>
          </div>
        )}
        <div className="flex items-center gap-2">
          <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Date:</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            max={new Date().toISOString().slice(0, 10)}
            className="border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {error && <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm p-4 rounded-xl">{error}</div>}
      {forbidden && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-sm p-4 rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          This report needs the CAN_VIEW_FINANCIAL_REPORTS permission — ask your Super Admin to grant it.
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading…
        </div>
      ) : report && !forbidden ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2"><Receipt className="w-5 h-5 text-slate-400" /> Transactions ({report.transactionCount})</h3>
              </div>
              {report.transactions.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">No cash transactions recorded for this date.</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {report.transactions.map((t) => (
                    <div key={t.paymentId} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-lg text-sm">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-200">{t.reference ?? t.paymentId.slice(0, 8)}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{t.recordedBy} · {new Date(t.time).toLocaleTimeString()}</p>
                      </div>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{t.amount.toFixed(2)} ETB</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 space-y-4">
              <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900 rounded-xl p-4 text-center">
                <Wallet className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mx-auto mb-1" />
                <p className="text-2xl font-bold text-emerald-800 dark:text-emerald-300">{report.totalCashCollected.toFixed(2)} ETB</p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold uppercase">Total Cash Collected</p>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5"><Clock className="w-4 h-4" /> Date</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{report.date}</span>
              </div>
            </div>

            <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center mb-4">
                <Users className="w-5 h-5 mr-2 text-slate-400" /> By Attendant
              </h3>
              {report.byAttendant.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">No cash collected yet.</p>
              ) : (
                <div className="space-y-2">
                  {report.byAttendant.map((a) => (
                    <div key={a.attendantId} className="flex justify-between items-center p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-lg text-sm">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{a.attendantName}</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">{a.total.toFixed(2)} ETB <span className="text-xs text-slate-400 font-normal">({a.count})</span></span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
