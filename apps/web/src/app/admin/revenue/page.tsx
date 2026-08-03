"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DollarSign, TrendingUp, TrendingDown, Banknote, Wallet, RefreshCw, Download,
  Search, ChevronLeft, ChevronRight, X, Loader2, CheckCircle, AlertTriangle,
  AlertOctagon, MapPin, Users, FileText, Printer, Eye,
  ShieldCheck, Briefcase, SlidersHorizontal, BarChart2, Percent, Receipt as ReceiptIcon,
  CalendarRange, ShieldAlert, Landmark, ToggleLeft, Flag, Clock, Phone, Lock,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Line, BarChart, Bar,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';
import { Facility, listAdminFacilities } from '@/lib/facilities';
import { Company, listCompanies } from '@/lib/companies';
import {
  getBookingsRevenueReport, getOperatorEarningsReport, getCashDigitalSplitReport,
  getRevenueGrowthComparison, downloadReportCsv, ReportQuery,
  BookingsRevenueRow, OperatorEarningsRow, CashDigitalSplitRow, RevenuePeriodComparison,
} from '@/lib/reports';
import {
  listAdminPayments, AdminPayment, ListAdminPaymentsQuery,
  listSettlements, calculateSettlements, settlePayout, Settlement,
  listRefundRequests, approveRefundRequest, rejectRefundRequest, RefundRequest,
  getReceipt, Receipt, getFinancialConfig, FinancialConfig,
} from '@/lib/payments';
import { listAdminShifts, AdminShift } from '@/lib/shifts';
import { fileIncident } from '@/lib/incidents';

// ---------------------------------------------------------------------------
// Date helpers - fixed-window summary cards never move with the global filter
// below; only the tabbed content (Tab 1-8) respects the selected range.
// ---------------------------------------------------------------------------
function todayRange(): ReportQuery {
  const end = new Date();
  const start = new Date(end);
  start.setHours(0, 0, 0, 0);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}
function last7DaysRange(): ReportQuery {
  const end = new Date();
  const start = new Date(end.getTime() - 7 * 86_400_000);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}
function last30DaysRange(): ReportQuery {
  const end = new Date();
  const start = new Date(end.getTime() - 30 * 86_400_000);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}
function last90DaysRange(): ReportQuery {
  const end = new Date();
  const start = new Date(end.getTime() - 90 * 86_400_000);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}
function monthToDateRange(): ReportQuery {
  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth(), 1);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}
function sumRevenue(rows: BookingsRevenueRow[]) {
  return rows.reduce((s, r) => s + r.revenueGross, 0);
}

function downloadClientCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers, ...rows].map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Generic loadable hook, matching the pattern already established on the
// operators/users detail pages.
// ---------------------------------------------------------------------------
type Loadable<T> = { data: T | null; error: string | null; loading: boolean };

function useLoadable<T>(loader: () => Promise<T>, deps: unknown[]): Loadable<T> & { reload: () => void } {
  const [state, setState] = useState<Loadable<T>>({ data: null, error: null, loading: true });
  const run = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    loader()
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((err) => setState({ data: null, error: err instanceof ApiError ? err.message : 'Failed to load', loading: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { run(); }, [run]);
  return { ...state, reload: run };
}

const RANGE_PRESETS = [
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: '90d', label: 'Last 90 Days' },
  { key: 'custom', label: 'Custom' },
] as const;
type RangeKey = (typeof RANGE_PRESETS)[number]['key'];

const TABS = [
  { key: 'overview', label: 'Overview & Trends' },
  { key: 'facility', label: 'Revenue by Facility' },
  { key: 'operator', label: 'Revenue by Operator' },
  { key: 'method', label: 'Payment Method' },
  { key: 'ledger', label: 'Transaction Ledger' },
  { key: 'settlements', label: 'Settlements' },
  { key: 'refunds', label: 'Refunds' },
  { key: 'cash', label: 'Cash Reconciliation' },
  { key: 'reports', label: 'Reports & Analytics' },
  { key: 'config', label: 'Financial Configuration' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

// Per the page's own UX recommendation: only roles with real financial visibility should
// see revenue totals, settlement amounts, and bank/mobile-money details. Matches exactly
// what the backend's own sensitive endpoints (/admin/payments, /admin/shifts,
// /admin/financial-config) already restrict to - this is a friendlier front-end mirror of
// that gate, not a replacement for it.
const FINANCIAL_ACCESS_ROLES = ['SUPER_ADMIN', 'OPS_ADMIN', 'FINANCE_ADMIN'];

const METHOD_LABELS: Record<string, string> = { MOBILE_MONEY: 'Mobile Money', BANK: 'Bank Transfer', CASH: 'Cash' };
const PAYMENT_STATUS_OPTIONS = ['PENDING', 'SUCCESSFUL', 'FAILED', 'REFUNDED'];

export default function RevenueManagementPage() {
  const router = useRouter();
  const { user } = useAuth();
  const canProcessRefunds = user?.role === 'SUPER_ADMIN' || (user?.permissions ?? []).includes('CAN_PROCESS_REFUNDS');
  const canExport = user?.role === 'SUPER_ADMIN' || (user?.permissions ?? []).includes('CAN_EXPORT_DATA');

  const [tab, setTab] = useState<TabKey>('overview');
  const [visitedTabs, setVisitedTabs] = useState<Set<TabKey>>(new Set(['overview']));
  function selectTab(t: TabKey) {
    setTab(t);
    setVisitedTabs((prev) => (prev.has(t) ? prev : new Set(prev).add(t)));
  }

  // ---- Global filters (CLAUDE.md/spec section 4) ----
  const [rangeKey, setRangeKey] = useState<RangeKey>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const globalRange = useMemo<ReportQuery>(() => {
    if (rangeKey === 'custom' && customStart && customEnd) {
      return { startDate: new Date(customStart).toISOString(), endDate: new Date(`${customEnd}T23:59:59`).toISOString() };
    }
    if (rangeKey === '7d') return last7DaysRange();
    if (rangeKey === '90d') return last90DaysRange();
    return last30DaysRange();
  }, [rangeKey, customStart, customEnd]);

  const [facilityFilter, setFacilityFilter] = useState('');
  const [operatorFilter, setOperatorFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');

  function resetFilters() {
    setRangeKey('30d'); setCustomStart(''); setCustomEnd('');
    setFacilityFilter(''); setOperatorFilter(''); setMethodFilter(''); setStatusFilter('');
    setMinAmount(''); setMaxAmount('');
  }

  const reportQuery: ReportQuery = useMemo(
    () => ({ ...globalRange, ...(facilityFilter ? { facilityId: facilityFilter } : {}) }),
    [globalRange, facilityFilter],
  );

  // ---- Reference data ----
  const facilitiesAll = useLoadable(() => listAdminFacilities().then((r) => r.facilities), []);
  const companiesAll = useLoadable(() => listCompanies().then((r) => r.companies), []);
  const facilityToCompany = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of facilitiesAll.data ?? []) if (f.companyId) map.set(f.id, f.companyId);
    return map;
  }, [facilitiesAll.data]);
  const facilityById = useMemo(() => new Map((facilitiesAll.data ?? []).map((f) => [f.id, f])), [facilitiesAll.data]);
  const companyById = useMemo(() => new Map((companiesAll.data ?? []).map((c) => [c.id, c])), [companiesAll.data]);

  // ---- Report data for the tabbed content (respects globalRange + facility filter server-side) ----
  const revenueRowsRaw = useLoadable(() => getBookingsRevenueReport(reportQuery), [reportQuery.startDate, reportQuery.endDate, reportQuery.facilityId]);
  const operatorEarningsRaw = useLoadable(() => getOperatorEarningsReport(reportQuery), [reportQuery.startDate, reportQuery.endDate, reportQuery.facilityId]);
  const splitRowsRaw = useLoadable(() => getCashDigitalSplitReport(reportQuery), [reportQuery.startDate, reportQuery.endDate, reportQuery.facilityId]);
  const growth = useLoadable(() => getRevenueGrowthComparison(globalRange.startDate!, globalRange.endDate!), [globalRange.startDate, globalRange.endDate]);
  const settlements = useLoadable(() => listSettlements().catch(() => [] as Settlement[]), []);
  const refunds = useLoadable(() => listRefundRequests().catch(() => [] as RefundRequest[]), []);

  // Client-side operator (company) narrowing - the report endpoints only accept
  // facilityId, not companyId, so this is the one filter dimension applied here
  // rather than server-side.
  const revenueRows = useMemo(
    () => (operatorFilter ? (revenueRowsRaw.data ?? []).filter((r) => facilityToCompany.get(r.facilityId) === operatorFilter) : revenueRowsRaw.data ?? []),
    [revenueRowsRaw.data, operatorFilter, facilityToCompany],
  );
  const operatorEarnings = useMemo(
    () => (operatorFilter ? (operatorEarningsRaw.data ?? []).filter((r) => r.companyId === operatorFilter) : operatorEarningsRaw.data ?? []),
    [operatorEarningsRaw.data, operatorFilter],
  );
  const splitRows = useMemo(
    () => (operatorFilter ? (splitRowsRaw.data ?? []).filter((r) => facilityToCompany.get(r.facilityId) === operatorFilter) : splitRowsRaw.data ?? []),
    [splitRowsRaw.data, operatorFilter, facilityToCompany],
  );

  // ---- Fixed-window summary cards (independent of the global filter) ----
  const [fixed, setFixed] = useState<Loadable<{ today: number; week: number; month: number; total30: number; commission30: number; net30: number }>>({ data: null, error: null, loading: true });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [today, week, month, rev30, earn30] = await Promise.all([
          getBookingsRevenueReport(todayRange()),
          getBookingsRevenueReport(last7DaysRange()),
          getBookingsRevenueReport(monthToDateRange()),
          getBookingsRevenueReport(last30DaysRange()),
          getOperatorEarningsReport(last30DaysRange()),
        ]);
        if (cancelled) return;
        setFixed({
          loading: false, error: null,
          data: {
            today: sumRevenue(today), week: sumRevenue(week), month: sumRevenue(month), total30: sumRevenue(rev30),
            commission30: earn30.reduce((s, e) => s + e.commissionAmount, 0),
            net30: earn30.reduce((s, e) => s + e.netPayable, 0),
          },
        });
      } catch (err) {
        if (!cancelled) setFixed({ loading: false, error: err instanceof ApiError ? err.message : 'Failed to load summary', data: null });
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const pendingSettlements = (settlements.data ?? []).filter((s) => s.status === 'PENDING');
  const pendingSettlementsAmount = pendingSettlements.reduce((s, x) => s + parseFloat(x.netPayable), 0);
  const refundsIssued30d = (refunds.data ?? [])
    .filter((r) => r.status === 'APPROVED' && new Date(r.reviewedAt ?? r.createdAt).getTime() >= Date.now() - 30 * 86_400_000)
    .reduce((s, r) => s + parseFloat(r.amount), 0);
  const pendingRefunds = (refunds.data ?? []).filter((r) => r.status === 'PENDING');

  // ---- Transaction Ledger (Tab 5) - the only tab hitting live tables, lazy per the
  // established "make the loading quick" convention. ----
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerSearch, setLedgerSearch] = useState('');
  useEffect(() => { setLedgerPage(1); }, [facilityFilter, operatorFilter, methodFilter, statusFilter, ledgerSearch, globalRange.startDate, globalRange.endDate]);
  const ledgerEnabled = visitedTabs.has('ledger');
  const ledger = useLoadable(
    () => (ledgerEnabled
      ? listAdminPayments({
          method: (methodFilter || undefined) as ListAdminPaymentsQuery['method'],
          status: (statusFilter || undefined) as ListAdminPaymentsQuery['status'],
          facilityId: facilityFilter || undefined,
          companyId: facilityFilter ? undefined : (operatorFilter || undefined),
          search: ledgerSearch.trim() || undefined,
          dateFrom: globalRange.startDate,
          dateTo: globalRange.endDate,
          page: ledgerPage,
          pageSize: 25,
        })
      : Promise.resolve({ payments: [] as AdminPayment[], total: 0, page: 1, pageSize: 25 })),
    [ledgerEnabled, methodFilter, statusFilter, facilityFilter, operatorFilter, ledgerSearch, globalRange.startDate, globalRange.endDate, ledgerPage],
  );

  const minAmt = minAmount ? parseFloat(minAmount) : null;
  const maxAmt = maxAmount ? parseFloat(maxAmount) : null;
  const inAmountRange = (v: number) => (minAmt === null || v >= minAmt) && (maxAmt === null || v <= maxAmt);

  // ---- Cash Reconciliation (Tab) - lazy, platform-wide, recomputed per-shift server-side. ----
  const shiftsEnabled = visitedTabs.has('cash');
  const shifts = useLoadable(
    () => (shiftsEnabled
      ? listAdminShifts({ facilityId: facilityFilter || undefined, dateFrom: globalRange.startDate, dateTo: globalRange.endDate, pageSize: 100 })
      : Promise.resolve({ shifts: [] as AdminShift[], total: 0, page: 1, pageSize: 100 })),
    [shiftsEnabled, facilityFilter, globalRange.startDate, globalRange.endDate],
  );

  // ---- Financial Configuration (Tab) - lazy, read-only. ----
  const financialConfig = useLoadable(
    () => (visitedTabs.has('config') ? getFinancialConfig() : Promise.resolve(null as FinancialConfig | null)),
    [visitedTabs.has('config')],
  );

  const pendingRefundsAmount = pendingRefunds.reduce((s, r) => s + parseFloat(r.amount), 0);
  const totalCashSplit = splitRows.reduce((s, r) => s + r.revenueCash, 0);
  const totalDigitalSplit = splitRows.reduce((s, r) => s + r.revenueDigital, 0);
  const cashSharePct = totalCashSplit + totalDigitalSplit > 0 ? (totalCashSplit / (totalCashSplit + totalDigitalSplit)) * 100 : null;

  const [receiptFor, setReceiptFor] = useState<string | null>(null);

  async function handleExportAll() {
    const payload = {
      filters: { range: globalRange, facilityFilter, operatorFilter, methodFilter, statusFilter },
      revenueByFacility: revenueRows,
      revenueByOperator: operatorEarnings,
      paymentMethodSplit: splitRows,
      settlements: settlements.data ?? [],
      refunds: refunds.data ?? [],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'revenue-management-export.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportSettlementReport() {
    downloadClientCsv(
      'settlement-report.csv',
      ['Operator', 'Period Start', 'Period End', 'Gross Revenue', 'Commission', 'Net Payable', 'Status', 'Settled At'],
      (settlements.data ?? []).map((s) => [
        s.company?.name ?? s.companyId, s.periodStart, s.periodEnd, s.grossAmount, s.commissionAmount, s.netPayable, s.status, s.settledAt ?? '',
      ]),
    );
  }

  if (!FINANCIAL_ACCESS_ROLES.includes(user?.role ?? '')) {
    return (
      <div className="max-w-lg mx-auto py-24 text-center space-y-3">
        <Lock className="w-10 h-10 text-slate-300 mx-auto" />
        <h1 className="text-lg font-bold text-slate-800">Restricted</h1>
        <p className="text-sm text-slate-500">Financial data (revenue, settlement amounts, bank/mobile-money details) is only visible to Super Admin, Ops Admin, and Finance Admin roles.</p>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto space-y-6 animate-in fade-in duration-500 pb-16">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Financial Management</h1>
          <p className="text-slate-500 mt-1 text-sm">Platform-wide revenue, settlements, refunds, cash reconciliation, and financial configuration across every operator and facility.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs px-3 py-2 rounded-lg shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" /> Print View
          </button>
          {canExport && (
            <button onClick={handleExportAll} className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs px-3 py-2 rounded-lg shadow-sm">
              <Download className="w-3.5 h-3.5" /> Export All Data
            </button>
          )}
        </div>
      </div>

      {/* Top Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <SummaryCard label="Total Revenue (30d)" value={fixed.data ? `${fixed.data.total30.toFixed(0)} ETB` : '—'} icon={DollarSign} color="text-emerald-600 bg-emerald-50" loading={fixed.loading} />
        <SummaryCard label="Today's Revenue" value={fixed.data ? `${fixed.data.today.toFixed(0)} ETB` : '—'} icon={CalendarRange} color="text-blue-600 bg-blue-50" loading={fixed.loading} />
        <SummaryCard label="Week's Revenue" value={fixed.data ? `${fixed.data.week.toFixed(0)} ETB` : '—'} icon={CalendarRange} color="text-indigo-600 bg-indigo-50" loading={fixed.loading} />
        <SummaryCard label="Month's Revenue" value={fixed.data ? `${fixed.data.month.toFixed(0)} ETB` : '—'} icon={CalendarRange} color="text-purple-600 bg-purple-50" loading={fixed.loading} />
        <SummaryCard label="Platform Commission (30d)" value={fixed.data ? `${fixed.data.commission30.toFixed(0)} ETB` : '—'} icon={Percent} color="text-amber-600 bg-amber-50" loading={fixed.loading} />
        <SummaryCard label="Operator Net Earnings (30d)" value={fixed.data ? `${fixed.data.net30.toFixed(0)} ETB` : '—'} icon={Banknote} color="text-sky-600 bg-sky-50" loading={fixed.loading} />
        <SummaryCard label="Pending Operator Settlements" value={`${pendingSettlements.length} (${pendingSettlementsAmount.toFixed(0)} ETB)`} icon={Briefcase} color="text-rose-600 bg-rose-50" loading={settlements.loading} onClick={() => selectTab('settlements')} />
        <SummaryCard label="Pending Refunds (Rule #9)" value={`${pendingRefunds.length} (${pendingRefundsAmount.toFixed(0)} ETB)`} icon={ShieldAlert} color="text-red-600 bg-red-50" loading={refunds.loading} onClick={() => selectTab('refunds')} critical={pendingRefunds.length > 0} />
        <SummaryCard label="Refunds Issued (30d)" value={`${refundsIssued30d.toFixed(0)} ETB`} icon={RefreshCw} color="text-orange-600 bg-orange-50" loading={refunds.loading} onClick={() => selectTab('refunds')} />
        <SummaryCard label="Cash vs Digital Split" value={cashSharePct != null ? `${cashSharePct.toFixed(0)}% Cash / ${(100 - cashSharePct).toFixed(0)}% Digital` : '—'} icon={Wallet} color="text-teal-600 bg-teal-50" loading={splitRowsRaw.loading} onClick={() => selectTab('method')} />
      </div>

      {/* Advanced Filters (Global) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wide">
          <SlidersHorizontal className="w-3.5 h-3.5" /> Advanced Filters
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          <div className="lg:col-span-2">
            <label className="text-[11px] font-bold text-slate-400 uppercase">Date Range</label>
            <div className="flex gap-1 mt-1">
              {RANGE_PRESETS.map((p) => (
                <button
                  key={p.key}
                  onClick={() => setRangeKey(p.key)}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border ${rangeKey === p.key ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {rangeKey === 'custom' && (
              <div className="flex gap-1 mt-1.5">
                <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="flex-1 px-2 py-1 border border-slate-200 rounded-lg text-xs" />
                <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="flex-1 px-2 py-1 border border-slate-200 rounded-lg text-xs" />
              </div>
            )}
          </div>
          <FilterSelect label="Facility" value={facilityFilter} onChange={setFacilityFilter} options={(facilitiesAll.data ?? []).map((f) => ({ value: f.id, label: f.name }))} placeholder="All Facilities" />
          <FilterSelect label="Operator" value={operatorFilter} onChange={setOperatorFilter} options={(companiesAll.data ?? []).map((c) => ({ value: c.id, label: c.name }))} placeholder="All Operators" />
          <FilterSelect label="Payment Method" value={methodFilter} onChange={setMethodFilter} options={Object.entries(METHOD_LABELS).map(([value, label]) => ({ value, label }))} placeholder="All Methods" />
          <FilterSelect label="Status (Ledger)" value={statusFilter} onChange={setStatusFilter} options={PAYMENT_STATUS_OPTIONS.map((s) => ({ value: s, label: s }))} placeholder="Any Status" />
          <div>
            <label className="text-[11px] font-bold text-slate-400 uppercase">Amount Range (ETB)</label>
            <div className="flex gap-1 mt-1">
              <input type="number" placeholder="Min" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs" />
              <input type="number" placeholder="Max" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs" />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-[11px] text-slate-400">Facility/Operator filters are single-select (the ledger endpoint filters by one facility or operator at a time). Amount range applies to the Facility/Operator revenue tables and to the currently loaded Transaction Ledger page.</p>
          <button onClick={resetFilters} className="text-xs font-bold text-slate-500 hover:text-slate-800 whitespace-nowrap ml-4">Reset Filters</button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <div className="xl:col-span-3 space-y-6">
          <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => selectTab(t.key)}
                className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${tab === t.key ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <OverviewTab revenueRows={revenueRows} loading={revenueRowsRaw.loading} error={revenueRowsRaw.error} splitRows={splitRows} growth={growth} facilityById={facilityById} />
          )}
          {tab === 'facility' && (
            <FacilityRevenueTab
              revenueRows={revenueRows} loading={revenueRowsRaw.loading} error={revenueRowsRaw.error}
              facilityById={facilityById} companyById={companyById} inAmountRange={inAmountRange}
              onView={(id) => router.push(`/admin/facilities/${id}`)} canExport={canExport}
            />
          )}
          {tab === 'operator' && (
            <OperatorRevenueTab
              earnings={operatorEarnings} loading={operatorEarningsRaw.loading} error={operatorEarningsRaw.error}
              facilitiesAll={facilitiesAll.data ?? []} settlements={settlements} inAmountRange={inAmountRange}
              globalRange={globalRange} onView={(id) => router.push(`/admin/operators/${id}`)}
              onSettled={() => settlements.reload()} canExport={canExport}
            />
          )}
          {tab === 'method' && <PaymentMethodTab splitRows={splitRows} loading={splitRowsRaw.loading} error={splitRowsRaw.error} methodFilter={methodFilter} canExport={canExport} range={globalRange} />}
          {tab === 'ledger' && (
            <LedgerTab
              ledger={ledger} page={ledgerPage} setPage={setLedgerPage} search={ledgerSearch} setSearch={setLedgerSearch}
              inAmountRange={inAmountRange} onViewReceipt={setReceiptFor}
            />
          )}
          {tab === 'settlements' && (
            <SettlementsTab settlements={settlements} globalRange={globalRange} canExport={canExport} onExportCsv={handleExportSettlementReport} />
          )}
          {tab === 'refunds' && (
            <RefundsTab refunds={refunds} canProcessRefunds={canProcessRefunds} onViewReceipt={setReceiptFor} />
          )}
          {tab === 'cash' && (
            <CashReconciliationTab shifts={shifts} splitRows={splitRows} canExport={canExport} />
          )}
          {tab === 'reports' && <ReportsTab range={globalRange} canExport={canExport} />}
          {tab === 'config' && <FinancialConfigTab config={financialConfig} />}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <SidebarQuickStats revenueRows={revenueRows} />
          <SidebarQuickActions
            onProcessSettlements={() => selectTab('settlements')}
            onApproveRefunds={() => selectTab('refunds')}
            onExportReport={() => downloadReportCsv('bookings-revenue', globalRange)}
            canExport={canExport}
          />
          <SidebarAlerts pendingRefundsCount={pendingRefunds.length} pendingSettlementsCount={pendingSettlements.length} onGoRefunds={() => selectTab('refunds')} onGoSettlements={() => selectTab('settlements')} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-400 uppercase mr-2">Export Options</span>
        {canExport && (
          <>
            <button onClick={handleExportAll} className="text-xs font-semibold px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700">Export All Data (JSON)</button>
            <button onClick={() => downloadReportCsv('bookings-revenue', globalRange)} className="text-xs font-semibold px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700">Export Revenue Report (CSV)</button>
            <button onClick={handleExportSettlementReport} className="text-xs font-semibold px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700">Export Settlement Report (CSV)</button>
          </>
        )}
        <button onClick={() => window.print()} className="text-xs font-semibold px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700">Print View</button>
        <span className="text-[11px] text-slate-400 ml-1">&quot;Export Selected&quot; is available as row checkboxes inside the Transaction Ledger tab. PDF export and scheduled reports aren&apos;t available in this system yet.</span>
      </div>

      {receiptFor && <ReceiptModal paymentId={receiptFor} onClose={() => setReceiptFor(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared small components
// ---------------------------------------------------------------------------
function SummaryCard({ label, value, icon: Icon, color, loading, onClick, critical }: { label: string; value: string; icon: React.ElementType; color: string; loading?: boolean; onClick?: () => void; critical?: boolean }) {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl border shadow-sm p-4 flex flex-col gap-2 ${critical ? 'border-red-300' : 'border-slate-200'} ${onClick ? 'cursor-pointer hover:border-emerald-300 transition-colors' : ''}`}
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-base font-extrabold text-slate-900 font-mono leading-tight">{loading ? '…' : value}</p>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mt-0.5">{label}</p>
      </div>
    </div>
  );
}

function FilterSelect({ label, value, onChange, options, placeholder }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; placeholder: string }) {
  return (
    <div>
      <label className="text-[11px] font-bold text-slate-400 uppercase">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function SectionCard({ title, icon: Icon, children, action }: { title: string; icon: React.ElementType; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2">
          <Icon className="w-4 h-4 text-slate-400" /> {title}
        </h2>
        {action}
      </div>
      {children}
    </div>
  );
}
function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-bold text-slate-400 uppercase">{label}</p>
      <p className="text-sm font-semibold text-slate-800">{value ?? '—'}</p>
    </div>
  );
}
function EmptyState({ text }: { text: string }) { return <p className="text-xs text-slate-400 py-2">{text}</p>; }
function ErrorState({ text }: { text: string }) { return <p className="text-xs text-rose-500 py-2">{text}</p>; }
function LoadingState() { return <p className="text-xs text-slate-400 py-2">Loading…</p>; }

// ---------------------------------------------------------------------------
// Tab 1: Overview & Trends
// ---------------------------------------------------------------------------
function OverviewTab({ revenueRows, loading, error, splitRows, growth, facilityById }: {
  revenueRows: BookingsRevenueRow[]; loading: boolean; error: string | null;
  splitRows: CashDigitalSplitRow[]; growth: Loadable<RevenuePeriodComparison>;
  facilityById: Map<string, Facility>;
}) {
  const byDate = useMemo(() => {
    const map = new Map<string, { date: string; revenue: number; bookings: number }>();
    for (const r of revenueRows) {
      const entry = map.get(r.date) ?? { date: r.date, revenue: 0, bookings: 0 };
      entry.revenue += r.revenueGross;
      entry.bookings += r.bookingsCreated;
      map.set(r.date, entry);
    }
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [revenueRows]);

  const byFacility = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of revenueRows) map.set(r.facilityId, (map.get(r.facilityId) ?? 0) + r.revenueGross);
    return [...map.entries()]
      .map(([facilityId, revenue]) => ({ facilityId, revenue, name: facilityById.get(facilityId)?.name ?? facilityId.slice(0, 8) }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);
  }, [revenueRows, facilityById]);

  const totalRevenue = revenueRows.reduce((s, r) => s + r.revenueGross, 0);
  const totalCompletedBookings = revenueRows.reduce((s, r) => s + r.bookingsCompleted, 0);
  const avgBookingValue = totalCompletedBookings > 0 ? totalRevenue / totalCompletedBookings : 0;
  const avgDailyRevenue = byDate.length > 0 ? totalRevenue / byDate.length : 0;
  const peakDay = byDate.length > 0 ? byDate.reduce((a, b) => (b.revenue > a.revenue ? b : a)) : null;

  const cash = splitRows.reduce((s, r) => s + r.revenueCash, 0);
  const digital = splitRows.reduce((s, r) => s + r.revenueDigital, 0);
  const pieData = [{ name: 'Digital', value: digital }, { name: 'Cash', value: cash }];

  if (loading) return <SectionCard title="Overview & Trends" icon={TrendingUp}><LoadingState /></SectionCard>;
  if (error) return <SectionCard title="Overview & Trends" icon={TrendingUp}><ErrorState text={error} /></SectionCard>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Avg Daily Revenue" value={`${avgDailyRevenue.toFixed(0)} ETB`} />
        <MetricTile label="Avg Booking Value" value={`${avgBookingValue.toFixed(0)} ETB`} />
        <MetricTile
          label="Revenue Growth Rate"
          value={growth.loading ? '…' : growth.data?.growthRatePct == null ? 'N/A' : `${growth.data.growthRatePct >= 0 ? '+' : ''}${growth.data.growthRatePct.toFixed(1)}%`}
          icon={growth.data?.growthRatePct != null && growth.data.growthRatePct < 0 ? TrendingDown : TrendingUp}
          tone={growth.data?.growthRatePct != null ? (growth.data.growthRatePct >= 0 ? 'emerald' : 'rose') : undefined}
          hint="vs. prior equal-length period"
        />
        <MetricTile label="Peak Revenue Day" value={peakDay ? `${peakDay.revenue.toFixed(0)} ETB` : '—'} hint={peakDay?.date} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard title="Revenue Trend" icon={TrendingUp}>
          {byDate.length === 0 ? <EmptyState text="No revenue in this period." /> : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={byDate} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2a78d6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#2a78d6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} formatter={(v) => `${Number(v).toFixed(0)} ETB`} />
                  <Area type="monotone" dataKey="revenue" stroke="#2a78d6" strokeWidth={2.5} fill="url(#revGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Revenue vs Bookings" icon={BarChart2}>
          {byDate.length === 0 ? <EmptyState text="No data in this period." /> : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={byDate} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
                  <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#2a78d6" fill="#2a78d6" fillOpacity={0.15} strokeWidth={2} name="Revenue (ETB)" />
                  <Line yAxisId="right" type="monotone" dataKey="bookings" stroke="#eb6834" strokeWidth={2} dot={{ r: 3 }} name="Bookings" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Revenue by Payment Method" icon={Wallet}>
          {cash + digital === 0 ? <EmptyState text="No payment data in this period." /> : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value" stroke="none">
                    {pieData.map((_, i) => <Cell key={i} fill={i === 0 ? '#2a78d6' : '#eb6834'} />)}
                  </Pie>
                  <Tooltip formatter={(v) => `${Number(v).toFixed(0)} ETB`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Revenue by Facility (Top 10)" icon={MapPin}>
          {byFacility.length === 0 ? <EmptyState text="No revenue in this period." /> : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byFacility} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} width={110} />
                  <Tooltip formatter={(v) => `${Number(v).toFixed(0)} ETB`} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
                  <Bar dataKey="revenue" fill="#2a78d6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

function MetricTile({ label, value, hint, icon: Icon, tone }: { label: string; value: string; hint?: string; icon?: React.ElementType; tone?: 'emerald' | 'rose' }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
      <div className="flex items-center gap-1.5">
        {Icon && <Icon className={`w-3.5 h-3.5 ${tone === 'rose' ? 'text-rose-500' : 'text-emerald-500'}`} />}
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{label}</p>
      </div>
      <p className={`text-lg font-extrabold mt-1 ${tone === 'rose' ? 'text-rose-600' : tone === 'emerald' ? 'text-emerald-600' : 'text-slate-900'}`}>{value}</p>
      {hint && <p className="text-[10px] text-slate-400 mt-0.5">{hint}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 2: Revenue by Facility
// ---------------------------------------------------------------------------
function FacilityRevenueTab({ revenueRows, loading, error, facilityById, companyById, inAmountRange, onView, canExport }: {
  revenueRows: BookingsRevenueRow[]; loading: boolean; error: string | null;
  facilityById: Map<string, Facility>; companyById: Map<string, Company>;
  inAmountRange: (v: number) => boolean; onView: (facilityId: string) => void; canExport: boolean;
}) {
  const rows = useMemo(() => {
    const map = new Map<string, { facilityId: string; revenue: number; bookings: number }>();
    for (const r of revenueRows) {
      const entry = map.get(r.facilityId) ?? { facilityId: r.facilityId, revenue: 0, bookings: 0 };
      entry.revenue += r.revenueGross;
      entry.bookings += r.bookingsCompleted;
      map.set(r.facilityId, entry);
    }
    return [...map.values()]
      .map((r) => {
        const facility = facilityById.get(r.facilityId);
        const company = facility?.companyId ? companyById.get(facility.companyId) : undefined;
        const rate = company ? parseFloat(company.commissionRate) : 0;
        const commission = r.revenue * rate;
        return {
          ...r,
          facilityName: facility?.name ?? r.facilityId.slice(0, 8),
          operatorName: company?.name ?? '—',
          commission,
          operatorEarnings: r.revenue - commission,
          avgBookingValue: r.bookings > 0 ? r.revenue / r.bookings : 0,
        };
      })
      .filter((r) => inAmountRange(r.revenue))
      .sort((a, b) => b.revenue - a.revenue);
  }, [revenueRows, facilityById, companyById, inAmountRange]);

  function exportCsv() {
    downloadClientCsv(
      'revenue-by-facility.csv',
      ['Facility', 'Operator', 'Total Revenue', 'Commission', 'Operator Earnings', 'Bookings', 'Avg Booking Value'],
      rows.map((r) => [r.facilityName, r.operatorName, r.revenue.toFixed(2), r.commission.toFixed(2), r.operatorEarnings.toFixed(2), r.bookings, r.avgBookingValue.toFixed(2)]),
    );
  }

  if (loading) return <SectionCard title="Revenue by Facility" icon={MapPin}><LoadingState /></SectionCard>;
  if (error) return <SectionCard title="Revenue by Facility" icon={MapPin}><ErrorState text={error} /></SectionCard>;

  return (
    <SectionCard
      title={`Revenue by Facility (${rows.length})`}
      icon={MapPin}
      action={canExport && <button onClick={exportCsv} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"><Download className="w-3.5 h-3.5" /> Export CSV</button>}
    >
      <p className="text-[11px] text-slate-400 -mt-2">Commission and Operator Earnings are computed per facility using each operator&apos;s real commission rate (revenue × rate), the same formula the settlement engine uses at the operator level.</p>
      {rows.length === 0 ? <EmptyState text="No facilities with revenue match the current filters." /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
              <tr>
                <th className="py-2 pr-4">Facility</th><th className="py-2 pr-4">Operator</th><th className="py-2 pr-4">Total Revenue</th>
                <th className="py-2 pr-4">Commission</th><th className="py-2 pr-4">Operator Earnings</th><th className="py-2 pr-4">Bookings</th>
                <th className="py-2 pr-4">Avg Booking Value</th><th className="py-2 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.facilityId} className="hover:bg-slate-50">
                  <td className="py-2 pr-4 font-semibold text-slate-800">{r.facilityName}</td>
                  <td className="py-2 pr-4 text-slate-600">{r.operatorName}</td>
                  <td className="py-2 pr-4 font-semibold text-slate-900">{r.revenue.toFixed(0)} ETB</td>
                  <td className="py-2 pr-4 text-amber-700">{r.commission.toFixed(0)} ETB</td>
                  <td className="py-2 pr-4 text-emerald-700">{r.operatorEarnings.toFixed(0)} ETB</td>
                  <td className="py-2 pr-4 text-slate-700">{r.bookings}</td>
                  <td className="py-2 pr-4 text-slate-700">{r.avgBookingValue.toFixed(0)} ETB</td>
                  <td className="py-2 pr-4 text-right">
                    <button onClick={() => onView(r.facilityId)} className="text-emerald-600 hover:text-emerald-700 font-semibold inline-flex items-center gap-1"><Eye className="w-3 h-3" /> View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Tab 3: Revenue by Operator
// ---------------------------------------------------------------------------
function OperatorRevenueTab({ earnings, loading, error, facilitiesAll, settlements, inAmountRange, globalRange, onView, onSettled, canExport }: {
  earnings: OperatorEarningsRow[]; loading: boolean; error: string | null; facilitiesAll: Facility[];
  settlements: Loadable<Settlement[]> & { reload: () => void }; inAmountRange: (v: number) => boolean;
  globalRange: ReportQuery; onView: (companyId: string) => void; onSettled: () => void; canExport: boolean;
}) {
  const [running, setRunning] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const rows = useMemo(() => earnings.filter((e) => inAmountRange(e.grossAmount)).sort((a, b) => b.grossAmount - a.grossAmount), [earnings, inAmountRange]);

  function latestSettlement(companyId: string) {
    const list = (settlements.data ?? []).filter((s) => s.companyId === companyId);
    if (list.length === 0) return null;
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  }

  async function runCalculation() {
    setRunning(true);
    setErr(null);
    try {
      await calculateSettlements(globalRange.startDate!, globalRange.endDate!);
      onSettled();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Settlement calculation failed');
    } finally {
      setRunning(false);
    }
  }

  async function handleSettle(id: string) {
    setBusyId(id);
    try {
      await settlePayout(id);
      onSettled();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Payout failed');
    } finally {
      setBusyId(null);
    }
  }

  function exportCsv() {
    downloadClientCsv(
      'revenue-by-operator.csv',
      ['Operator', 'Facilities', 'Total Revenue', 'Commission Rate', 'Platform Commission', 'Net Earnings'],
      rows.map((r) => [r.companyName, facilitiesAll.filter((f) => f.companyId === r.companyId).length, r.grossAmount.toFixed(2), `${(r.commissionRate * 100).toFixed(1)}%`, r.commissionAmount.toFixed(2), r.netPayable.toFixed(2)]),
    );
  }

  if (loading) return <SectionCard title="Revenue by Operator" icon={Briefcase}><LoadingState /></SectionCard>;
  if (error) return <SectionCard title="Revenue by Operator" icon={Briefcase}><ErrorState text={error} /></SectionCard>;

  return (
    <SectionCard
      title={`Revenue by Operator (${rows.length})`}
      icon={Briefcase}
      action={
        <div className="flex items-center gap-2">
          <button disabled={running} onClick={runCalculation} className="text-xs font-bold px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg">
            {running ? 'Calculating…' : 'Run Settlement Calculation'}
          </button>
          {canExport && <button onClick={exportCsv} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"><Download className="w-3.5 h-3.5" /> Export CSV</button>}
        </div>
      }
    >
      {err && <ErrorState text={err} />}
      {rows.length === 0 ? <EmptyState text="No operators with revenue match the current filters." /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
              <tr>
                <th className="py-2 pr-4">Operator</th><th className="py-2 pr-4">Facilities</th><th className="py-2 pr-4">Total Revenue</th>
                <th className="py-2 pr-4">Commission Rate</th><th className="py-2 pr-4">Platform Commission</th><th className="py-2 pr-4">Net Earnings</th>
                <th className="py-2 pr-4">Settlement Status</th><th className="py-2 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const settlement = latestSettlement(r.companyId);
                return (
                  <tr key={r.companyId} className="hover:bg-slate-50">
                    <td className="py-2 pr-4 font-semibold text-slate-800">{r.companyName}</td>
                    <td className="py-2 pr-4 text-slate-600">{facilitiesAll.filter((f) => f.companyId === r.companyId).length}</td>
                    <td className="py-2 pr-4 font-semibold text-slate-900">{r.grossAmount.toFixed(0)} ETB</td>
                    <td className="py-2 pr-4 text-slate-600">{(r.commissionRate * 100).toFixed(0)}%</td>
                    <td className="py-2 pr-4 text-amber-700">{r.commissionAmount.toFixed(0)} ETB</td>
                    <td className="py-2 pr-4 text-emerald-700">{r.netPayable.toFixed(0)} ETB</td>
                    <td className="py-2 pr-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${!settlement ? 'bg-slate-100 text-slate-500 border-slate-200' : settlement.status === 'SETTLED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                        {settlement ? settlement.status : 'Not Calculated'}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-right space-x-2">
                      <button onClick={() => onView(r.companyId)} className="text-emerald-600 hover:text-emerald-700 font-semibold">View</button>
                      {settlement && settlement.status === 'PENDING' && (
                        <button disabled={busyId === settlement.id} onClick={() => handleSettle(settlement.id)} className="text-indigo-600 hover:text-indigo-700 font-semibold disabled:opacity-50">Settle</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Tab 4: Revenue by Payment Method
// ---------------------------------------------------------------------------
function PaymentMethodTab({ splitRows, loading, error, methodFilter, canExport, range }: {
  splitRows: CashDigitalSplitRow[]; loading: boolean; error: string | null; methodFilter: string; canExport: boolean; range: ReportQuery;
}) {
  const cash = splitRows.reduce((s, r) => s + r.revenueCash, 0);
  const digital = splitRows.reduce((s, r) => s + r.revenueDigital, 0);
  const total = cash + digital;
  const pieData = [{ name: 'Digital (Mobile Money + Bank)', value: digital }, { name: 'Cash', value: cash }].filter((d) =>
    !methodFilter || (methodFilter === 'CASH' ? d.name === 'Cash' : d.name.startsWith('Digital')),
  );

  if (loading) return <SectionCard title="Revenue by Payment Method" icon={Wallet}><LoadingState /></SectionCard>;
  if (error) return <SectionCard title="Revenue by Payment Method" icon={Wallet}><ErrorState text={error} /></SectionCard>;

  return (
    <div className="space-y-6">
      <SectionCard
        title="Cash vs Digital Revenue Split"
        icon={Wallet}
        action={canExport && <button onClick={() => downloadReportCsv('cash-digital-split', range)} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"><Download className="w-3.5 h-3.5" /> Export CSV</button>}
      >
        <p className="text-[11px] text-slate-400 -mt-2">
          This system records payments as Mobile Money, Bank Transfer, or Cash (filter the Transaction Ledger tab by method), but the aggregated revenue report backing this tab only tracks a two-way Cash vs. Digital split with no daily breakdown — a 3-way Mobile Money/Bank/Cash revenue split, per-provider (Telebirr/CBE Birr) distinction, and a day-by-day payment-method trend chart aren&apos;t available from this data source.
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {total === 0 ? <EmptyState text="No payment data in this period." /> : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value" stroke="none">
                    {pieData.map((d, i) => <Cell key={i} fill={d.name === 'Cash' ? '#eb6834' : '#2a78d6'} />)}
                  </Pie>
                  <Tooltip formatter={(v) => `${Number(v).toFixed(0)} ETB`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr><th className="py-2 pr-4">Method</th><th className="py-2 pr-4">Revenue</th><th className="py-2 pr-4">Share</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr><td className="py-2 pr-4 font-semibold text-slate-800">Digital (Mobile Money + Bank)</td><td className="py-2 pr-4 font-semibold text-slate-900">{digital.toFixed(0)} ETB</td><td className="py-2 pr-4 text-slate-600">{total > 0 ? ((digital / total) * 100).toFixed(1) : '0.0'}%</td></tr>
                <tr><td className="py-2 pr-4 font-semibold text-slate-800">Cash</td><td className="py-2 pr-4 font-semibold text-slate-900">{cash.toFixed(0)} ETB</td><td className="py-2 pr-4 text-slate-600">{total > 0 ? ((cash / total) * 100).toFixed(1) : '0.0'}%</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Per-Facility Breakdown" icon={MapPin}>
        {splitRows.length === 0 ? <EmptyState text="No data for this period." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr><th className="py-2 pr-4">Facility</th><th className="py-2 pr-4">Cash</th><th className="py-2 pr-4">Digital</th><th className="py-2 pr-4">Cash Share</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {splitRows.map((r) => (
                  <tr key={r.facilityId}>
                    <td className="py-2 pr-4 font-semibold text-slate-800">{r.facilityName}</td>
                    <td className="py-2 pr-4 text-slate-700">{r.revenueCash.toFixed(0)} ETB</td>
                    <td className="py-2 pr-4 text-slate-700">{r.revenueDigital.toFixed(0)} ETB</td>
                    <td className="py-2 pr-4 text-slate-600">{(r.cashSharePct * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 5: Transaction Ledger
// ---------------------------------------------------------------------------
function LedgerTab({ ledger, page, setPage, search, setSearch, inAmountRange, onViewReceipt }: {
  ledger: Loadable<{ payments: AdminPayment[]; total: number; page: number; pageSize: number }>;
  page: number; setPage: (p: number) => void; search: string; setSearch: (s: string) => void;
  inAmountRange: (v: number) => boolean; onViewReceipt: (paymentId: string) => void;
}) {
  const [searchInput, setSearchInput] = useState(search);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const rows = (ledger.data?.payments ?? []).filter((p) => inAmountRange(parseFloat(p.amount)));
  const total = ledger.data?.total ?? 0;
  const pageSize = ledger.data?.pageSize ?? 25;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function toggleSelect(id: string) {
    setSelected((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  }

  function facilityAndOperator(p: AdminPayment) {
    const facility = p.booking?.facility ?? p.session?.facility;
    return { facilityName: facility?.name ?? '—', operatorName: facility?.company.name ?? '—' };
  }
  function customerLabel(p: AdminPayment) {
    if (p.booking?.driver) return p.booking.driver.name;
    if (p.session) return `Walk-in (${p.session.plateNumber})`;
    return '—';
  }

  function exportCsv(rowsToExport: AdminPayment[], filename: string) {
    downloadClientCsv(
      filename,
      ['TXN ID', 'Date', 'Facility', 'Operator', 'Customer', 'Booking ID', 'Amount', 'Method', 'Status', 'Type'],
      rowsToExport.map((p) => {
        const { facilityName, operatorName } = facilityAndOperator(p);
        return [p.id, p.createdAt, facilityName, operatorName, customerLabel(p), p.booking?.bookingNumber ?? '—', p.amount, METHOD_LABELS[p.method] ?? p.method, p.status, 'Payment'];
      }),
    );
  }

  return (
    <SectionCard
      title={`Transaction Ledger (${total} total)`}
      icon={FileText}
      action={
        <div className="flex items-center gap-2">
          <button onClick={() => exportCsv(rows, 'transaction-ledger-page.csv')} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"><Download className="w-3.5 h-3.5" /> Export Page</button>
          <button disabled={selected.size === 0} onClick={() => exportCsv(rows.filter((r) => selected.has(r.id)), 'transaction-ledger-selected.csv')} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700 disabled:opacity-40">
            <Download className="w-3.5 h-3.5" /> Export Selected ({selected.size})
          </button>
        </div>
      }
    >
      <p className="text-[11px] text-slate-400 -mt-2">Every row here is a payment; refunds and settlements are tracked in their own tabs to avoid double-counting. The amount range filter above applies only to the currently loaded page.</p>
      <form onSubmit={(e) => { e.preventDefault(); setSearch(searchInput); }} className="flex gap-2">
        <input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search booking number, customer name, or plate…"
          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
        />
        <button className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold"><Search className="w-3.5 h-3.5" /> Search</button>
      </form>

      {ledger.loading ? <LoadingState /> : ledger.error ? <ErrorState text={ledger.error} /> : rows.length === 0 ? <EmptyState text="No transactions match the current filters." /> : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr>
                  <th className="py-2 pr-2"></th><th className="py-2 pr-4">TXN ID</th><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Facility</th>
                  <th className="py-2 pr-4">Operator</th><th className="py-2 pr-4">Customer</th><th className="py-2 pr-4">Booking ID</th>
                  <th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Method</th><th className="py-2 pr-4">Status</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((p) => {
                  const { facilityName, operatorName } = facilityAndOperator(p);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-2 pr-2"><input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleSelect(p.id)} /></td>
                      <td className="py-2 pr-4 font-mono text-slate-500">{p.id.slice(0, 8)}…</td>
                      <td className="py-2 pr-4 text-slate-500">{new Date(p.createdAt).toLocaleString()}</td>
                      <td className="py-2 pr-4 text-slate-700">{facilityName}</td>
                      <td className="py-2 pr-4 text-slate-600">{operatorName}</td>
                      <td className="py-2 pr-4 text-slate-700">{customerLabel(p)}</td>
                      <td className="py-2 pr-4 font-mono text-slate-500">{p.booking?.bookingNumber ?? '—'}</td>
                      <td className="py-2 pr-4 font-semibold text-slate-900">{p.amount} ETB</td>
                      <td className="py-2 pr-4 text-slate-600">{METHOD_LABELS[p.method] ?? p.method}</td>
                      <td className="py-2 pr-4"><StatusBadge status={p.status} /></td>
                      <td className="py-2 pr-4 text-slate-500">Payment</td>
                      <td className="py-2 pr-4 text-right"><button onClick={() => onViewReceipt(p.id)} className="text-emerald-600 hover:text-emerald-700 font-semibold inline-flex items-center gap-1"><ReceiptIcon className="w-3 h-3" /> Receipt</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between pt-2">
            <p className="text-[11px] text-slate-400">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2 py-1 border border-slate-200 rounded-lg disabled:opacity-40"><ChevronLeft className="w-3.5 h-3.5" /></button>
              <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-2 py-1 border border-slate-200 rounded-lg disabled:opacity-40"><ChevronRight className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        </>
      )}
    </SectionCard>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color =
    status === 'SUCCESSFUL' || status === 'SETTLED' || status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : status === 'FAILED' || status === 'REJECTED' ? 'bg-rose-50 text-rose-700 border-rose-200'
    : status === 'REFUNDED' ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
    : 'bg-amber-50 text-amber-700 border-amber-200';
  return <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${color}`}>{status}</span>;
}

// ---------------------------------------------------------------------------
// Tab 6: Settlements
// ---------------------------------------------------------------------------
function SettlementsTab({ settlements, globalRange, canExport, onExportCsv }: {
  settlements: Loadable<Settlement[]> & { reload: () => void }; globalRange: ReportQuery; canExport: boolean; onExportCsv: () => void;
}) {
  const [running, setRunning] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Settlement | null>(null);

  const pending = (settlements.data ?? []).filter((s) => s.status === 'PENDING');
  const history = (settlements.data ?? []).filter((s) => s.status === 'SETTLED');

  async function runCalculation() {
    setRunning(true); setErr(null);
    try {
      await calculateSettlements(globalRange.startDate!, globalRange.endDate!);
      settlements.reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Settlement calculation failed');
    } finally {
      setRunning(false);
    }
  }

  async function handlePayout(id: string) {
    setBusyId(id); setErr(null);
    try {
      await settlePayout(id);
      settlements.reload();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Payout failed');
    } finally {
      setBusyId(null);
    }
  }

  function table(rows: Settlement[], showAction: boolean) {
    if (settlements.loading) return <LoadingState />;
    if (rows.length === 0) return <EmptyState text="No settlements here yet." />;
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
            <tr>
              <th className="py-2 pr-4">Operator</th><th className="py-2 pr-4">Period</th><th className="py-2 pr-4">Gross</th>
              <th className="py-2 pr-4">Commission</th><th className="py-2 pr-4">Net Payout</th><th className="py-2 pr-4">Settled</th><th className="py-2 pr-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="py-2 pr-4 font-semibold text-slate-800">{s.company?.name ?? s.companyId}</td>
                <td className="py-2 pr-4 text-slate-500">{new Date(s.periodStart).toLocaleDateString()} – {new Date(s.periodEnd).toLocaleDateString()}</td>
                <td className="py-2 pr-4 text-slate-700">{s.grossAmount} ETB</td>
                <td className="py-2 pr-4 text-amber-700">{s.commissionAmount} ETB</td>
                <td className="py-2 pr-4 font-semibold text-emerald-700">{s.netPayable} ETB</td>
                <td className="py-2 pr-4 text-slate-500">{s.settledAt ? new Date(s.settledAt).toLocaleDateString() : '—'}</td>
                <td className="py-2 pr-4 text-right space-x-2">
                  <button onClick={() => setViewing(s)} className="text-emerald-600 hover:text-emerald-700 font-semibold">View</button>
                  {showAction && <button disabled={busyId === s.id} onClick={() => handlePayout(s.id)} className="text-indigo-600 hover:text-indigo-700 font-semibold disabled:opacity-50">Process</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {err && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3 rounded-xl">{err}</div>}
      <SectionCard
        title={`Pending Settlements (${pending.length})`}
        icon={Briefcase}
        action={
          <div className="flex items-center gap-2">
            <button disabled={running} onClick={runCalculation} className="text-xs font-bold px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg">{running ? 'Calculating…' : 'Run Settlement Calculation'}</button>
            {canExport && <button onClick={onExportCsv} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"><Download className="w-3.5 h-3.5" /> Export</button>}
          </div>
        }
      >
        {table(pending, true)}
      </SectionCard>
      <SectionCard title={`Settlement History (${history.length})`} icon={FileText}>
        {table(history, false)}
      </SectionCard>
      {viewing && <SettlementDetailModal settlement={viewing} onClose={() => setViewing(null)} />}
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
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="text-slate-500">Gross Revenue</span><span className="font-mono text-slate-700">{settlement.grossAmount} ETB</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Platform Commission</span><span className="font-mono text-indigo-700">{settlement.commissionAmount} ETB</span></div>
            <div className="flex justify-between pt-1.5 border-t border-slate-200 font-bold"><span className="text-slate-700">Net Payable</span><span className="font-mono text-emerald-700">{settlement.netPayable} ETB</span></div>
          </div>
          <div className="flex justify-between items-center text-xs pt-1">
            <span className="px-2 py-0.5 rounded font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200">{settlement.status}</span>
            {settlement.settledBy && <span className="flex items-center gap-1 text-slate-500"><Users className="w-3.5 h-3.5" /> Settled by {settlement.settledBy.name}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 7: Refunds
// ---------------------------------------------------------------------------
function RefundsTab({ refunds, canProcessRefunds, onViewReceipt }: {
  refunds: Loadable<RefundRequest[]> & { reload: () => void }; canProcessRefunds: boolean; onViewReceipt: (paymentId: string) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const list = refunds.data ?? [];
  const pending = list.filter((r) => r.status === 'PENDING');
  const approved = list.filter((r) => r.status === 'APPROVED');
  const rejected = list.filter((r) => r.status === 'REJECTED');
  const approvedAmount = approved.reduce((s, r) => s + parseFloat(r.amount), 0);

  async function handleApprove(id: string) {
    setBusyId(id);
    try { await approveRefundRequest(id); refunds.reload(); } catch (e) { alert(e instanceof ApiError ? e.message : 'Approval failed'); } finally { setBusyId(null); }
  }
  async function handleReject(id: string) {
    const reason = window.prompt('Reason for rejecting this refund (min 3 characters):');
    if (!reason || reason.trim().length < 3) return;
    setBusyId(id);
    try { await rejectRefundRequest(id, reason.trim()); refunds.reload(); } catch (e) { alert(e instanceof ApiError ? e.message : 'Rejection failed'); } finally { setBusyId(null); }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricTile label="Total Refund Requests" value={String(list.length)} />
        <MetricTile label="Pending Approval" value={String(pending.length)} tone={pending.length > 0 ? 'rose' : undefined} />
        <MetricTile label="Approved (Total)" value={`${approvedAmount.toFixed(0)} ETB`} tone="emerald" />
        <MetricTile label="Rejected" value={String(rejected.length)} />
      </div>

      {!canProcessRefunds && <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-3 rounded-xl">Your role can view refunds but cannot approve or reject requests (requires CAN_PROCESS_REFUNDS).</div>}

      <SectionCard title={`Refund Requests (${list.length})`} icon={RefreshCw}>
        <p className="text-[11px] text-slate-400 -mt-2">Refunds always reverse against the original payment method (Rule requirement) - there is no path to send a refund through a different channel than the customer paid with.</p>
        {refunds.loading ? <LoadingState /> : refunds.error ? <ErrorState text={refunds.error} /> : list.length === 0 ? (
          <div className="text-center py-8"><ShieldCheck className="w-8 h-8 text-emerald-500 mx-auto mb-2" /><EmptyState text="No refund requests." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr>
                  <th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Method</th><th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Linked Booking</th><th className="py-2 pr-4">Reason</th><th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Audit Trail</th><th className="py-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((r) => {
                  const customer = refundCustomerInfo(r);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-2 pr-4 font-semibold text-slate-900">{r.amount} ETB</td>
                      <td className="py-2 pr-4 text-slate-600">{r.payment ? (METHOD_LABELS[r.payment.method] ?? r.payment.method) : '—'}</td>
                      <td className="py-2 pr-4 text-slate-700">
                        {customer ? (
                          <>
                            <div className="font-semibold">{customer.name}</div>
                            {customer.phone && <div className="text-slate-500 flex items-center gap-1"><Phone className="w-3 h-3" /> {customer.phone}</div>}
                          </>
                        ) : '—'}
                      </td>
                      <td className="py-2 pr-4 text-slate-600">
                        {customer ? (
                          <>
                            <div className="font-mono">{customer.label}</div>
                            <div className="text-slate-400">{customer.facility} · {new Date(customer.when).toLocaleDateString()}</div>
                          </>
                        ) : '—'}
                      </td>
                      <td className="py-2 pr-4 text-slate-600 max-w-[160px] truncate" title={r.reason}>{r.reason}</td>
                      <td className="py-2 pr-4"><StatusBadge status={r.status} /></td>
                      <td className="py-2 pr-4 text-slate-500">
                        <div className="flex items-center gap-1"><Clock className="w-3 h-3" /> Requested {new Date(r.createdAt).toLocaleDateString()} by {r.requestedBy?.name ?? '—'} ({r.requestedBy?.role ?? '—'})</div>
                        {r.reviewedBy && (
                          <div className="flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" /> {r.status === 'REJECTED' ? 'Rejected' : 'Approved'} {r.reviewedAt ? new Date(r.reviewedAt).toLocaleDateString() : ''} by {r.reviewedBy.name}
                          </div>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-right space-x-2 whitespace-nowrap">
                        <button onClick={() => onViewReceipt(r.paymentId)} className="text-slate-500 hover:text-slate-700 font-semibold">View</button>
                        {r.status === 'PENDING' && canProcessRefunds && (
                          <>
                            <button disabled={busyId === r.id} onClick={() => handleApprove(r.id)} className="text-emerald-600 hover:text-emerald-700 font-semibold disabled:opacity-50">Approve</button>
                            <button disabled={busyId === r.id} onClick={() => handleReject(r.id)} className="text-rose-600 hover:text-rose-700 font-semibold disabled:opacity-50">Reject</button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

// Exactly one of payment.booking/payment.session is ever populated
// (Payment_linked_to_something_check) - a walk-in has a plate but no registered
// driver/phone, shown honestly rather than blank-guessed.
function refundCustomerInfo(r: RefundRequest) {
  const booking = r.payment?.booking;
  const session = r.payment?.session;
  if (booking) return { name: booking.driver.name, phone: booking.driver.phone, facility: booking.facility.name, when: booking.startTime, label: booking.bookingNumber };
  if (session) return { name: `Walk-in (${session.plateNumber})`, phone: null, facility: session.facility.name, when: session.entryTime, label: session.plateNumber };
  return null;
}

// ---------------------------------------------------------------------------
// Cash Reconciliation & Shift Reports
// ---------------------------------------------------------------------------
const RECONCILIATION_TOLERANCE_ETB = 1;

function CashReconciliationTab({ shifts, splitRows, canExport }: {
  shifts: Loadable<{ shifts: AdminShift[]; total: number }>; splitRows: CashDigitalSplitRow[]; canExport: boolean;
}) {
  const [viewing, setViewing] = useState<AdminShift | null>(null);
  const [flaggingId, setFlaggingId] = useState<string | null>(null);
  const list = shifts.data?.shifts ?? [];
  const closed = list.filter((s) => s.status === 'CLOSED');
  const discrepancies = closed.filter((s) => s.variance != null && Math.abs(s.variance) > RECONCILIATION_TOLERANCE_ETB);
  const totalCash = splitRows.reduce((s, r) => s + r.revenueCash, 0);
  const totalDigital = splitRows.reduce((s, r) => s + r.revenueDigital, 0);

  async function handleFlag(s: AdminShift) {
    const notes = window.prompt(
      'Describe the discrepancy (goes into the platform incident queue):',
      `Cash discrepancy for ${s.attendant.name}'s shift at ${s.facility.name} on ${new Date(s.startedAt).toLocaleDateString()}: expected ${s.expectedClosingBalance.toFixed(2)} ETB, closed at ${s.closingCashBalance ?? '—'} ETB (variance ${s.variance?.toFixed(2)} ETB).`,
    );
    if (!notes) return;
    setFlaggingId(s.id);
    try {
      await fileIncident({ facilityId: s.facilityId, type: 'GENERAL_DISPUTE', notes });
      alert('Discrepancy logged as an incident.');
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to log discrepancy');
    } finally {
      setFlaggingId(null);
    }
  }

  function exportCsv() {
    downloadClientCsv(
      'shift-reconciliation.csv',
      ['Attendant', 'Facility', 'Shift Date', 'Opening', 'Closing', 'Expected', 'Variance', 'Status'],
      list.map((s) => [
        s.attendant.name, s.facility.name, new Date(s.startedAt).toLocaleDateString(),
        s.openingCashBalance, s.closingCashBalance ?? '', s.expectedClosingBalance.toFixed(2),
        s.variance != null ? s.variance.toFixed(2) : '', shiftReconciliationStatus(s),
      ]),
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-[11px] text-slate-400">Since attendants collect cash directly (Rule per CLAUDE.md §4.H), this tab tracks it against real payment records to catch fraud/discrepancies early - all figures below are recomputed from live Payment rows, not a self-reported number alone.</p>

      <SectionCard
        title="Daily Cash Collection by Facility"
        icon={Wallet}
        action={canExport && <button onClick={() => downloadReportCsv('cash-digital-split', {})} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"><Download className="w-3.5 h-3.5" /> Export CSV</button>}
      >
        <div className="grid grid-cols-2 gap-3">
          <MetricTile label="Total Cash Collected" value={`${totalCash.toFixed(0)} ETB`} />
          <MetricTile label="Total Digital Collected" value={`${totalDigital.toFixed(0)} ETB`} />
        </div>
        {splitRows.length === 0 ? <EmptyState text="No payment data for this period." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr><th className="py-2 pr-4">Facility</th><th className="py-2 pr-4">Cash</th><th className="py-2 pr-4">Digital</th><th className="py-2 pr-4">Cash Share</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {splitRows.map((r) => (
                  <tr key={r.facilityId}>
                    <td className="py-2 pr-4 font-semibold text-slate-800">{r.facilityName}</td>
                    <td className="py-2 pr-4 text-slate-700">{r.revenueCash.toFixed(0)} ETB</td>
                    <td className="py-2 pr-4 text-slate-700">{r.revenueDigital.toFixed(0)} ETB</td>
                    <td className="py-2 pr-4 text-slate-600">{(r.cashSharePct * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title={`Shift Reconciliation Reports (${list.length})`}
        icon={ShieldAlert}
        action={
          <div className="flex items-center gap-3">
            {discrepancies.length > 0 && <span className="text-xs font-bold text-red-600">{discrepancies.length} discrepanc{discrepancies.length === 1 ? 'y' : 'ies'}</span>}
            {canExport && <button onClick={exportCsv} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"><Download className="w-3.5 h-3.5" /> Export CSV</button>}
          </div>
        }
      >
        {shifts.loading ? <LoadingState /> : shifts.error ? <ErrorState text={shifts.error} /> : list.length === 0 ? (
          <EmptyState text="No shifts recorded for the selected date range/facility filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr>
                  <th className="py-2 pr-4">Attendant</th><th className="py-2 pr-4">Facility</th><th className="py-2 pr-4">Shift Date</th>
                  <th className="py-2 pr-4">Opening</th><th className="py-2 pr-4">Closing</th><th className="py-2 pr-4">Expected</th>
                  <th className="py-2 pr-4">Variance</th><th className="py-2 pr-4">Status</th><th className="py-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((s) => {
                  const statusLabel = shiftReconciliationStatus(s);
                  const isDiscrepancy = statusLabel === 'Discrepancy';
                  return (
                    <tr key={s.id} className={isDiscrepancy ? 'bg-red-50' : ''}>
                      <td className="py-2 pr-4 font-semibold text-slate-800">{s.attendant.name}</td>
                      <td className="py-2 pr-4 text-slate-600">{s.facility.name}</td>
                      <td className="py-2 pr-4 text-slate-500">{new Date(s.startedAt).toLocaleDateString()}</td>
                      <td className="py-2 pr-4 text-slate-600">{s.openingCashBalance} ETB</td>
                      <td className="py-2 pr-4 text-slate-600">{s.closingCashBalance ?? '—'} {s.closingCashBalance != null && 'ETB'}</td>
                      <td className="py-2 pr-4 text-slate-600">{s.expectedClosingBalance.toFixed(2)} ETB</td>
                      <td className={`py-2 pr-4 font-semibold ${isDiscrepancy ? 'text-red-700' : 'text-slate-600'}`}>{s.variance != null ? `${s.variance >= 0 ? '+' : ''}${s.variance.toFixed(2)} ETB` : '—'}</td>
                      <td className="py-2 pr-4"><ReconciliationBadge status={statusLabel} /></td>
                      <td className="py-2 pr-4 text-right space-x-2 whitespace-nowrap">
                        <button onClick={() => setViewing(s)} className="text-emerald-600 hover:text-emerald-700 font-semibold">View</button>
                        {isDiscrepancy && (
                          <button disabled={flaggingId === s.id} onClick={() => handleFlag(s)} className="text-red-600 hover:text-red-700 font-semibold disabled:opacity-50 inline-flex items-center gap-1"><Flag className="w-3 h-3" /> Flag</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {viewing && <ShiftDetailModal shift={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

function shiftReconciliationStatus(s: AdminShift): 'Active' | 'Reconciled' | 'Discrepancy' {
  if (s.status === 'ACTIVE') return 'Active';
  if (s.variance == null) return 'Reconciled';
  return Math.abs(s.variance) > RECONCILIATION_TOLERANCE_ETB ? 'Discrepancy' : 'Reconciled';
}

function ReconciliationBadge({ status }: { status: 'Active' | 'Reconciled' | 'Discrepancy' }) {
  const color = status === 'Discrepancy' ? 'bg-red-100 text-red-700 border-red-200' : status === 'Active' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200';
  return <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${color}`}>{status}</span>;
}

function ShiftDetailModal({ shift, onClose }: { shift: AdminShift; onClose: () => void }) {
  const statusLabel = shiftReconciliationStatus(shift);
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-lg">Shift Details</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <div>
            <p className="font-bold text-slate-900">{shift.attendant.name}</p>
            <p className="text-slate-500 text-xs">{shift.facility.name} · {shift.facility.company?.name ?? 'No operator'}</p>
          </div>
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="text-slate-500">Shift Started</span><span className="font-mono text-slate-700">{new Date(shift.startedAt).toLocaleString()}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Shift Ended</span><span className="font-mono text-slate-700">{shift.endedAt ? new Date(shift.endedAt).toLocaleString() : 'In progress'}</span></div>
            <div className="flex justify-between pt-1.5 border-t border-slate-200"><span className="text-slate-500">Opening Balance</span><span className="font-mono text-slate-700">{shift.openingCashBalance} ETB</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Cash Collected (from Payments)</span><span className="font-mono text-slate-700">{shift.cashCollectedDuringShift.toFixed(2)} ETB</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Expected Closing</span><span className="font-mono text-slate-700">{shift.expectedClosingBalance.toFixed(2)} ETB</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Actual Closing</span><span className="font-mono text-slate-700">{shift.closingCashBalance ?? '—'}</span></div>
            <div className="flex justify-between pt-1.5 border-t border-slate-200 font-bold"><span className="text-slate-700">Variance</span><span className={`font-mono ${shift.variance != null && Math.abs(shift.variance) > RECONCILIATION_TOLERANCE_ETB ? 'text-red-700' : 'text-emerald-700'}`}>{shift.variance != null ? `${shift.variance >= 0 ? '+' : ''}${shift.variance.toFixed(2)} ETB` : '—'}</span></div>
          </div>
          <ReconciliationBadge status={statusLabel} />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Financial Configuration (read-only)
// ---------------------------------------------------------------------------
function FinancialConfigTab({ config }: { config: Loadable<FinancialConfig | null> }) {
  return (
    <div className="space-y-6">
      <div className="bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs p-3 rounded-xl">
        This tab is read-only. Some of the financial controls a platform like this eventually needs (settlement scheduling, per-gateway toggles) don&apos;t exist as adjustable settings anywhere in this system yet - shown honestly below rather than as fake switches.
      </div>

      <SectionCard title="Refund Approval Threshold (Rule #9)" icon={ShieldAlert}>
        {config.loading ? <LoadingState /> : config.error ? <ErrorState text={config.error} /> : config.data && (
          <>
            <MetricTile label="Auto-Approve Below" value={`${config.data.refundAutoApproveLimitEtb.toFixed(0)} ETB`} />
            <p className="text-[11px] text-slate-400">Refunds below this amount are approved automatically; at or above it, they require separate Finance/Super Admin approval. Configured via a server environment variable (<code className="font-mono">REFUND_AUTO_APPROVE_LIMIT_ETB</code>) - not adjustable from this UI yet.</p>
          </>
        )}
      </SectionCard>

      <SectionCard title="Platform Commission Rate" icon={Landmark}>
        {config.loading ? <LoadingState /> : config.data && (
          <>
            <MetricTile label="Default for New Operators" value={`${(config.data.defaultCommissionRateForNewOperators * 100).toFixed(0)}%`} />
            <p className="text-[11px] text-slate-400">This is the database schema&apos;s default commission rate applied when a new operator signs up - not a global switch that changes existing operators. Each operator&apos;s rate can be adjusted individually from the Operators page.</p>
          </>
        )}
      </SectionCard>

      <SectionCard title="Settlement Cycle Configuration" icon={CalendarRange}>
        <EmptyState text="Not available - settlements are only ever calculated on-demand for a chosen date range (see the Settlements tab); there is no recurring Daily/Weekly/Monthly payout schedule configured anywhere in this system." />
      </SectionCard>

      <SectionCard title="Payment Method Management" icon={ToggleLeft}>
        <div className="flex flex-wrap gap-2">
          {Object.values(METHOD_LABELS).map((label) => (
            <span key={label} className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">{label} - always enabled</span>
          ))}
        </div>
        <p className="text-[11px] text-slate-400">These are the only three payment methods this system supports (a fixed field, not a configurable list) - there is no per-gateway enable/disable toggle, and no Telebirr/CBE Birr-specific control since the schema doesn&apos;t distinguish sub-providers within Mobile Money/Bank.</p>
      </SectionCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 8: Reports & Analytics
// ---------------------------------------------------------------------------
const PREBUILT_REPORTS: { key: 'bookings-revenue' | 'operator-earnings' | 'occupancy' | 'rates' | 'cash-digital-split' | 'popular-locations'; label: string; description: string }[] = [
  { key: 'bookings-revenue', label: 'Bookings & Revenue', description: 'Daily bookings created/confirmed/cancelled/completed with gross, cash, and digital revenue per facility.' },
  { key: 'operator-earnings', label: 'Operator Earnings', description: 'Gross revenue, platform commission, and net payable per operator.' },
  { key: 'occupancy', label: 'Facility Occupancy', description: 'Occupied minutes vs. capacity minutes and occupancy rate per facility.' },
  { key: 'rates', label: 'Cancellation / No-Show / Refund Rates', description: 'Rate of cancelled, no-show, and refunded bookings per facility.' },
  { key: 'cash-digital-split', label: 'Cash vs Digital Split', description: 'Cash and digital revenue share per facility.' },
  { key: 'popular-locations', label: 'Popular Locations', description: 'Bookings created/completed and walk-ins per facility, ranked by usage.' },
];

function ReportsTab({ range, canExport }: { range: ReportQuery; canExport: boolean }) {
  return (
    <SectionCard title="Reports & Analytics" icon={FileText}>
      <p className="text-[11px] text-slate-400 -mt-2">Scheduled automated reports and PDF export aren&apos;t available in this system yet — every report below exports as CSV for the date range selected in the Advanced Filters bar.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {PREBUILT_REPORTS.map((r) => (
          <div key={r.key} className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col gap-2">
            <h3 className="font-bold text-slate-800 text-sm">{r.label}</h3>
            <p className="text-xs text-slate-500 flex-1">{r.description}</p>
            <button
              disabled={!canExport}
              onClick={() => downloadReportCsv(r.key, range)}
              className="flex items-center gap-1.5 justify-center text-xs font-bold px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-lg"
            >
              <Download className="w-3.5 h-3.5" /> Generate & Export CSV
            </button>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------
function SidebarQuickStats({ revenueRows }: { revenueRows: BookingsRevenueRow[] }) {
  const totalRevenue = revenueRows.reduce((s, r) => s + r.revenueGross, 0);
  const totalBookings = revenueRows.reduce((s, r) => s + r.bookingsCompleted, 0);
  const avg = totalBookings > 0 ? totalRevenue / totalBookings : 0;
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
      <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide">Quick Stats (Selected Period)</h3>
      <Field label="Revenue" value={`${totalRevenue.toFixed(0)} ETB`} />
      <Field label="Completed Bookings" value={String(totalBookings)} />
      <Field label="Avg Booking Value" value={`${avg.toFixed(0)} ETB`} />
    </div>
  );
}

function SidebarQuickActions({ onProcessSettlements, onApproveRefunds, onExportReport, canExport }: {
  onProcessSettlements: () => void; onApproveRefunds: () => void; onExportReport: () => void; canExport: boolean;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-2">
      <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide mb-1">Quick Actions</h3>
      <button onClick={onProcessSettlements} className="w-full flex items-center gap-2 text-xs font-semibold px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700"><Briefcase className="w-3.5 h-3.5 text-indigo-600" /> Process Settlements</button>
      <button onClick={onApproveRefunds} className="w-full flex items-center gap-2 text-xs font-semibold px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700"><CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Approve Pending Refunds</button>
      {canExport && <button onClick={onExportReport} className="w-full flex items-center gap-2 text-xs font-semibold px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700"><Download className="w-3.5 h-3.5 text-slate-500" /> Export Financial Report</button>}
    </div>
  );
}

function SidebarAlerts({ pendingRefundsCount, pendingSettlementsCount, onGoRefunds, onGoSettlements }: {
  pendingRefundsCount: number; pendingSettlementsCount: number; onGoRefunds: () => void; onGoSettlements: () => void;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-2">
      <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide mb-1">Alerts</h3>
      {pendingRefundsCount === 0 && pendingSettlementsCount === 0 ? (
        <EmptyState text="No pending financial actions." />
      ) : (
        <>
          {pendingRefundsCount > 0 && (
            <button onClick={onGoRefunds} className="w-full flex items-center justify-between text-left text-xs font-semibold px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg text-rose-700">
              <span className="flex items-center gap-1.5"><AlertOctagon className="w-3.5 h-3.5" /> Large Refunds Awaiting Approval</span>
              <span className="font-bold">{pendingRefundsCount}</span>
            </button>
          )}
          {pendingSettlementsCount > 0 && (
            <button onClick={onGoSettlements} className="w-full flex items-center justify-between text-left text-xs font-semibold px-3 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg text-amber-700">
              <span className="flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Pending Settlements</span>
              <span className="font-bold">{pendingSettlementsCount}</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Receipt modal (view + print), reused for both the Ledger and Refunds tabs.
// ---------------------------------------------------------------------------
function ReceiptModal({ paymentId, onClose }: { paymentId: string; onClose: () => void }) {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true); setError(null);
      try { setReceipt(await getReceipt(paymentId)); } catch (err) { setError(err instanceof ApiError ? err.message : 'Failed to load receipt'); } finally { setLoading(false); }
    })();
  }, [paymentId]);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 print:bg-white">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 print:hidden">
          <h2 className="font-bold text-slate-900 text-lg flex items-center gap-2"><ReceiptIcon className="w-5 h-5 text-emerald-600" /> Payment Receipt</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5">
          {loading ? (
            <div className="flex items-center justify-center py-8 text-slate-400 text-xs gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>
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
              <button onClick={() => window.print()} className="w-full flex items-center justify-center gap-2 mt-2 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold print:hidden">
                <Printer className="w-3.5 h-3.5" /> Print Receipt
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
