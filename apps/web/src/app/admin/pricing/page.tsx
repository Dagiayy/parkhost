"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DollarSign, CheckCircle, XCircle, Clock, Percent, AlertTriangle,
  ShieldCheck, RefreshCw, Layers, Lock, Download, X, Loader2, Eye, Mail,
  TrendingUp, TrendingDown, History, Sparkles, Info, CalendarClock,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';
import { Facility, listAdminFacilities } from '@/lib/facilities';
import { Company, listCompanies } from '@/lib/companies';
import {
  FacilityPricing, PricingInput, PriceChangeRequest,
  getFacilityPricing, upsertFacilityPricing, listPriceChangeRequestsQueue,
  reviewPriceChangeRequest, getPricingChangeLog, PricingAuditLogEntry,
} from '@/lib/pricing';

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

function useLazyLoadable<T>(loader: () => Promise<T>, deps: unknown[], enabled: boolean): Loadable<T> & { reload: () => void } {
  const [state, setState] = useState<Loadable<T>>({ data: null, error: null, loading: false });
  const [started, setStarted] = useState(false);
  const run = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    loader()
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((err) => setState({ data: null, error: err instanceof ApiError ? err.message : 'Failed to load', loading: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    if (enabled && !started) { setStarted(true); run(); }
  }, [enabled, started, run]);
  return { ...state, reload: run };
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

const PRICE_FIELD_LABELS: Record<string, string> = {
  hourlyRate: 'Hourly Rate', dailyRate: 'Daily Rate', overnightRate: 'Overnight Rate',
  cancellationFee: 'Cancellation Fee', overstayChargePerHour: 'Overstay Charge',
  minBookingMinutes: 'Min Booking Duration', maxBookingMinutes: 'Max Booking Duration',
  platformCommissionRate: 'Platform Commission Rate',
};
const PRICE_UNIT: Record<string, string> = {
  hourlyRate: 'ETB', dailyRate: 'ETB', overnightRate: 'ETB', cancellationFee: 'ETB', overstayChargePerHour: 'ETB/hr',
  minBookingMinutes: 'min', maxBookingMinutes: 'min', platformCommissionRate: '%',
};
function formatPriceValue(field: string, value: unknown): string {
  if (value == null) return '—';
  const n = Number(value);
  if (field === 'platformCommissionRate') return `${(n * 100).toFixed(1)}%`;
  return `${n} ${PRICE_UNIT[field] ?? ''}`.trim();
}

const TABS = [
  { key: 'pending', label: 'Pending Approvals' },
  { key: 'constraints', label: 'Global Platform Constraints' },
  { key: 'approved', label: 'Approved Pricing by Facility' },
  { key: 'history', label: 'Price Change History' },
  { key: 'phase2', label: 'Phase 2 Features' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

const PRICING_ACCESS_ROLES = ['SUPER_ADMIN', 'FINANCE_ADMIN'];
const ESCALATION_HOURS = 48;
const DEVIATION_THRESHOLD = 0.3;
const STALE_PRICING_MONTHS = 6;

export default function PricingManagementPage() {
  const router = useRouter();
  const { user } = useAuth();
  const canApprove = user?.role === 'SUPER_ADMIN' || (user?.permissions ?? []).includes('CAN_CHANGE_PRICES');

  const [tab, setTab] = useState<TabKey>('pending');
  const [visitedTabs, setVisitedTabs] = useState<Set<TabKey>>(new Set(['pending']));
  function selectTab(t: TabKey) {
    setTab(t);
    setVisitedTabs((prev) => (prev.has(t) ? prev : new Set(prev).add(t)));
  }

  const facilitiesAll = useLoadable(() => listAdminFacilities().then((r) => r.facilities), []);
  const companiesAll = useLoadable(() => listCompanies().then((r) => r.companies), []);
  const allRequests = useLoadable(() => listPriceChangeRequestsQueue('ALL', 100).then((r) => r.requests), []);

  const facilityById = useMemo(() => new Map((facilitiesAll.data ?? []).map((f) => [f.id, f])), [facilitiesAll.data]);
  const companyById = useMemo(() => new Map((companiesAll.data ?? []).map((c) => [c.id, c])), [companiesAll.data]);

  // Current pricing per facility - needed for "current vs requested" comparisons (Tab 1)
  // and the full pricing table (Tab 3), lazy since it's N calls (one per facility).
  const needsPricing = visitedTabs.has('pending') || visitedTabs.has('approved');
  const pricingByFacility = useLazyLoadable(
    async () => {
      const facilities = facilitiesAll.data ?? [];
      const entries = await Promise.all(
        facilities.map((f) => getFacilityPricing(f.id).then((r) => [f.id, r.pricing] as const).catch(() => [f.id, null] as const)),
      );
      return new Map(entries);
    },
    [facilitiesAll.data],
    needsPricing && !facilitiesAll.loading,
  );

  const auditLog = useLazyLoadable(() => getPricingChangeLog(100).then((r) => r.logs), [], visitedTabs.has('history'));
  const [historyFacilityFilter, setHistoryFacilityFilter] = useState('');

  const requests = allRequests.data ?? [];
  const pending = useMemo(() => requests.filter((r) => r.status === 'PENDING').sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()), [requests]);
  const todayStr = new Date().toDateString();
  const approvedToday = requests.filter((r) => r.status === 'APPROVED' && r.reviewedAt && new Date(r.reviewedAt).toDateString() === todayStr);
  const rejectedToday = requests.filter((r) => r.status === 'REJECTED' && r.reviewedAt && new Date(r.reviewedAt).toDateString() === todayStr);
  const weekAgo = Date.now() - 7 * 86_400_000;
  const approvedThisWeek = requests.filter((r) => r.status === 'APPROVED' && r.reviewedAt && new Date(r.reviewedAt).getTime() >= weekAgo);
  const rejectedThisWeek = requests.filter((r) => r.status === 'REJECTED' && r.reviewedAt && new Date(r.reviewedAt).getTime() >= weekAgo);
  const reviewedRequests = requests.filter((r) => r.reviewedAt);
  const avgApprovalMs = reviewedRequests.length > 0
    ? reviewedRequests.reduce((s, r) => s + (new Date(r.reviewedAt!).getTime() - new Date(r.createdAt).getTime()), 0) / reviewedRequests.length
    : null;

  const pricingMap = pricingByFacility.data;
  const facilitiesWithPricing = pricingMap ? [...pricingMap.values()].filter((p) => p != null).length : null;
  const avgCommission = companiesAll.data && companiesAll.data.length > 0
    ? companiesAll.data.reduce((s, c) => s + parseFloat(c.commissionRate), 0) / companiesAll.data.length
    : null;

  const avgHourlyRate = useMemo(() => {
    if (!pricingMap) return null;
    const rates = [...pricingMap.values()].filter((p): p is FacilityPricing => p != null).map((p) => parseFloat(p.hourlyRate));
    return rates.length > 0 ? rates.reduce((s, r) => s + r, 0) / rates.length : null;
  }, [pricingMap]);

  const escalated = pending.filter((r) => Date.now() - new Date(r.createdAt).getTime() > ESCALATION_HOURS * 3_600_000);
  const deviating = pending.filter((r) => {
    const hourly = r.requestedChanges.hourlyRate;
    return avgHourlyRate != null && hourly != null && Math.abs(hourly - avgHourlyRate) / avgHourlyRate > DEVIATION_THRESHOLD;
  });
  const stalePricing = useMemo(() => {
    if (!pricingMap) return [];
    const cutoff = Date.now() - STALE_PRICING_MONTHS * 30 * 86_400_000;
    return (facilitiesAll.data ?? []).filter((f) => {
      const p = pricingMap.get(f.id);
      return !p || new Date(p.updatedAt).getTime() < cutoff;
    });
  }, [pricingMap, facilitiesAll.data]);

  async function handleExportPricing() {
    const facilities = facilitiesAll.data ?? [];
    downloadClientCsv(
      'approved-pricing-by-facility.csv',
      ['Facility', 'Operator', 'Hourly', 'Daily', 'Overnight', 'Overstay', 'Cancellation Fee', 'Last Updated'],
      facilities.map((f) => {
        const p = pricingMap?.get(f.id);
        const company = f.companyId ? companyById.get(f.companyId) : null;
        return [f.name, company?.name ?? '—', p?.hourlyRate ?? '', p?.dailyRate ?? '', p?.overnightRate ?? '', p?.overstayChargePerHour ?? '', p?.cancellationFee ?? '', p ? new Date(p.updatedAt).toLocaleDateString() : 'Not configured'];
      }),
    );
  }

  function handleContactManager() {
    const oldest = pending[0];
    if (!oldest?.requestedBy?.email) return;
    window.location.href = `mailto:${oldest.requestedBy.email}?subject=Pricing request for ${facilityById.get(oldest.facilityId)?.name ?? 'your facility'}`;
  }

  if (!PRICING_ACCESS_ROLES.includes(user?.role ?? '')) {
    return (
      <div className="max-w-lg mx-auto py-24 text-center space-y-3">
        <Lock className="w-10 h-10 text-slate-300 mx-auto" />
        <h1 className="text-lg font-bold text-slate-800">Restricted</h1>
        <p className="text-sm text-slate-500">Pricing approval is a Super Admin / Finance Admin function (CLAUDE.md Rule #4).</p>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto space-y-6 animate-in fade-in duration-500 pb-16">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Pricing & Approval Engine</h1>
          <p className="text-slate-500 mt-1 text-sm">Review manager price-change requests (Rule #4), and see every facility&apos;s approved pricing and change history.</p>
        </div>
        <button
          onClick={() => { allRequests.reload(); pricingByFacility.reload(); }}
          className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs px-3 py-2 rounded-lg shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${allRequests.loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Top Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <SummaryCard label="Pending Price Requests" value={String(pending.length)} icon={Clock} color="text-amber-600 bg-amber-50" onClick={() => selectTab('pending')} critical={pending.length > 0} />
        <SummaryCard label="Approved Today" value={String(approvedToday.length)} icon={CheckCircle} color="text-emerald-600 bg-emerald-50" loading={allRequests.loading} />
        <SummaryCard label="Rejected Today" value={String(rejectedToday.length)} icon={XCircle} color="text-rose-600 bg-rose-50" loading={allRequests.loading} />
        <SummaryCard label="Facilities With Pricing Set" value={facilitiesWithPricing != null ? `${facilitiesWithPricing} / ${facilitiesAll.data?.length ?? 0}` : '—'} icon={Layers} color="text-indigo-600 bg-indigo-50" loading={pricingByFacility.loading} onClick={() => selectTab('approved')} />
        <SummaryCard label="Average Platform Commission" value={avgCommission != null ? `${(avgCommission * 100).toFixed(1)}%` : '—'} icon={Percent} color="text-sky-600 bg-sky-50" loading={companiesAll.loading} />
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
                {t.label}{t.key === 'pending' && pending.length > 0 ? ` (${pending.length})` : ''}
              </button>
            ))}
          </div>

          {tab === 'pending' && (
            <PendingApprovalsTab
              pending={pending} facilityById={facilityById} companyById={companyById}
              pricingByFacility={pricingMap} pricingLoading={pricingByFacility.loading}
              avgHourlyRate={avgHourlyRate} canApprove={canApprove}
              onReviewed={() => allRequests.reload()} onViewFacility={(id) => router.push(`/admin/facilities/${id}`)}
            />
          )}
          {tab === 'constraints' && <GlobalConstraintsTab />}
          {tab === 'approved' && (
            <ApprovedPricingTab
              facilities={facilitiesAll.data ?? []} companyById={companyById} pricingByFacility={pricingMap}
              loading={pricingByFacility.loading} canApprove={canApprove}
              onChanged={() => pricingByFacility.reload()} onExport={handleExportPricing}
              onViewHistory={(id) => { setHistoryFacilityFilter(id); selectTab('history'); }}
            />
          )}
          {tab === 'history' && (
            <HistoryTab requests={requests} auditLog={auditLog} facilityById={facilityById} facilityFilter={historyFacilityFilter} onFacilityFilterChange={setHistoryFacilityFilter} />
          )}
          {tab === 'phase2' && <Phase2Tab />}
        </div>

        <div className="space-y-4">
          <SidebarQuickStats pending={pending.length} approvedThisWeek={approvedThisWeek.length} rejectedThisWeek={rejectedThisWeek.length} avgApprovalMs={avgApprovalMs} />
          <SidebarQuickActions onExport={handleExportPricing} onViewConstraints={() => selectTab('constraints')} onContactManager={handleContactManager} hasPending={pending.length > 0} />
          <SidebarAlerts escalated={escalated.length} deviating={deviating.length} stale={stalePricing.length} onGoPending={() => selectTab('pending')} onGoApproved={() => selectTab('approved')} />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared small components
// ---------------------------------------------------------------------------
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
function MetricTile({ label, value, tone }: { label: string; value: string; tone?: 'rose' | 'emerald' | 'amber' }) {
  const color = tone === 'rose' ? 'text-rose-600' : tone === 'emerald' ? 'text-emerald-600' : tone === 'amber' ? 'text-amber-600' : 'text-slate-900';
  return (
    <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
      <p className={`text-lg font-extrabold ${color}`}>{value}</p>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{label}</p>
    </div>
  );
}

function SummaryCard({ label, value, icon: Icon, color, loading, onClick, critical }: {
  label: string; value: string; icon: React.ElementType; color: string; loading?: boolean; onClick?: () => void; critical?: boolean;
}) {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl border shadow-sm p-4 flex flex-col gap-2 ${critical ? 'border-amber-300' : 'border-slate-200'} ${onClick ? 'cursor-pointer hover:border-emerald-300 transition-colors' : ''}`}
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

function ReqStatusBadge({ status }: { status: string }) {
  const color = status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : status === 'REJECTED' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-orange-50 text-orange-700 border-orange-200';
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${color}`}>{status}</span>;
}

// ---------------------------------------------------------------------------
// Tab 1: Pending Price Approvals (Expanded)
// ---------------------------------------------------------------------------
function PendingApprovalsTab({ pending, facilityById, companyById, pricingByFacility, pricingLoading, avgHourlyRate, canApprove, onReviewed, onViewFacility }: {
  pending: PriceChangeRequest[]; facilityById: Map<string, Facility>; companyById: Map<string, Company>;
  pricingByFacility: Map<string, FacilityPricing | null> | null; pricingLoading: boolean; avgHourlyRate: number | null;
  canApprove: boolean; onReviewed: () => void; onViewFacility: (facilityId: string) => void;
}) {
  const [facilityFilter, setFacilityFilter] = useState('');
  const [operatorFilter, setOperatorFilter] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'facility' | 'impact'>('date');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let rows = pending.filter((r) => {
      const facility = facilityById.get(r.facilityId);
      if (facilityFilter && r.facilityId !== facilityFilter) return false;
      if (operatorFilter && facility?.companyId !== operatorFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        const matchesFacility = facility?.name.toLowerCase().includes(q);
        const matchesManager = r.requestedBy?.name.toLowerCase().includes(q);
        if (!matchesFacility && !matchesManager) return false;
      }
      return true;
    });
    if (sortBy === 'facility') rows = [...rows].sort((a, b) => (facilityById.get(a.facilityId)?.name ?? '').localeCompare(facilityById.get(b.facilityId)?.name ?? ''));
    else if (sortBy === 'impact') rows = [...rows].sort((a, b) => Math.abs(b.requestedChanges.hourlyRate - (avgHourlyRate ?? 0)) - Math.abs(a.requestedChanges.hourlyRate - (avgHourlyRate ?? 0)));
    else rows = [...rows].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    return rows;
  }, [pending, facilityFilter, operatorFilter, search, sortBy, facilityById, avgHourlyRate]);

  async function handleApprove(id: string) {
    setBusyId(id);
    try { await reviewPriceChangeRequest(id, 'APPROVED'); onReviewed(); } catch (e) { alert(e instanceof ApiError ? e.message : 'Approval failed'); } finally { setBusyId(null); }
  }
  async function handleReject(id: string) {
    const reason = window.prompt('Reason for rejecting this price change (required - this is also what the manager sees, so it doubles as revision guidance):');
    if (!reason || reason.trim().length < 3) return;
    setBusyId(id);
    try { await reviewPriceChangeRequest(id, 'REJECTED', reason.trim()); onReviewed(); } catch (e) { alert(e instanceof ApiError ? e.message : 'Rejection failed'); } finally { setBusyId(null); }
  }

  const facilityOptions = [...facilityById.values()];
  const operatorOptions = [...companyById.values()];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase">Facility</label>
          <select value={facilityFilter} onChange={(e) => setFacilityFilter(e.target.value)} className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
            <option value="">All Facilities</option>
            {facilityOptions.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase">Operator</label>
          <select value={operatorFilter} onChange={(e) => setOperatorFilter(e.target.value)} className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
            <option value="">All Operators</option>
            {operatorOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase">Sort By</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
            <option value="date">Date Submitted (oldest first)</option>
            <option value="facility">Facility Name</option>
            <option value="impact">Impact Level (deviation from average)</option>
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase">Search</label>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Facility or manager name…" className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          No pending price change requests match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((req) => (
            <RequestCard
              key={req.id} req={req} facility={facilityById.get(req.facilityId)} company={facilityById.get(req.facilityId)?.companyId ? companyById.get(facilityById.get(req.facilityId)!.companyId!) : undefined}
              currentPricing={pricingByFacility?.get(req.facilityId) ?? null} pricingLoading={pricingLoading}
              avgHourlyRate={avgHourlyRate} allFacilities={facilityOptions} pricingByFacility={pricingByFacility}
              canApprove={canApprove} busy={busyId === req.id}
              onApprove={() => handleApprove(req.id)} onReject={() => handleReject(req.id)} onViewFacility={() => onViewFacility(req.facilityId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function RequestCard({ req, facility, company, currentPricing, pricingLoading, avgHourlyRate, allFacilities, pricingByFacility, canApprove, busy, onApprove, onReject, onViewFacility }: {
  req: PriceChangeRequest; facility?: Facility; company?: Company; currentPricing: FacilityPricing | null; pricingLoading: boolean;
  avgHourlyRate: number | null; allFacilities: Facility[]; pricingByFacility: Map<string, FacilityPricing | null> | null;
  canApprove: boolean; busy: boolean; onApprove: () => void; onReject: () => void; onViewFacility: () => void;
}) {
  const changedFields = Object.entries(req.requestedChanges).filter(([, v]) => v !== undefined);
  const hoursOld = (Date.now() - new Date(req.createdAt).getTime()) / 3_600_000;
  const escalated = hoursOld > ESCALATION_HOURS;
  const requestedHourly = req.requestedChanges.hourlyRate;
  const deviatesFromAverage = avgHourlyRate != null && requestedHourly != null && Math.abs(requestedHourly - avgHourlyRate) / avgHourlyRate > DEVIATION_THRESHOLD;

  // Real revenue-impact estimate (last 30 days is out of scope for a per-card fetch at
  // queue scale, so this uses the same historical booking count already available
  // elsewhere on the platform) - intentionally NOT computed here to avoid an unbounded
  // N+1 report call per card; see the honest note below instead.
  const cityPeers = facility ? allFacilities.filter((f) => f.id !== facility.id && f.city === facility.city) : [];
  const cityPeerRates = cityPeers.map((f) => pricingByFacility?.get(f.id)).filter((p): p is FacilityPricing => !!p).map((p) => parseFloat(p.hourlyRate));
  const cityAvg = cityPeerRates.length > 0 ? cityPeerRates.reduce((s, r) => s + r, 0) / cityPeerRates.length : null;

  return (
    <div className={`bg-white rounded-xl border shadow-sm p-5 space-y-4 ${escalated ? 'border-red-300' : 'border-slate-200'}`}>
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-1.5">
            {facility?.name ?? 'Facility'}
            {escalated && <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-bold uppercase">Pending &gt;48h</span>}
          </h3>
          <p className="text-xs text-slate-500">{company?.name ?? 'Unknown operator'} · {facility?.city}</p>
        </div>
        <ReqStatusBadge status={req.status} />
      </div>

      <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
        <span>Requested by: <span className="font-semibold text-slate-700">{req.requestedBy?.name ?? 'Manager'}</span> (Facility Manager)</span>
        <span>{new Date(req.createdAt).toLocaleString()}</span>
      </div>

      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-2">
        <p className="text-[11px] font-bold text-slate-400 uppercase">Requested Changes</p>
        {pricingLoading ? <LoadingState /> : (
          <table className="w-full text-xs">
            <thead className="text-slate-400"><tr><th className="text-left pb-1">Price Type</th><th className="text-left pb-1">Current</th><th className="text-left pb-1">Requested</th></tr></thead>
            <tbody>
              {changedFields.map(([field, value]) => {
                const current = currentPricing ? (currentPricing as unknown as Record<string, unknown>)[field] : null;
                return (
                  <tr key={field} className="border-t border-slate-100">
                    <td className="py-1 font-semibold text-slate-700">{PRICE_FIELD_LABELS[field] ?? field}</td>
                    <td className="py-1 text-slate-500">{currentPricing ? formatPriceValue(field, current) : 'Not set yet'}</td>
                    <td className={`py-1 font-bold ${deviatesFromAverage && field === 'hourlyRate' ? 'text-amber-600' : 'text-emerald-700'}`}>{formatPriceValue(field, value)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {req.note && <p className="text-slate-600 italic pt-1 border-t border-slate-100">Reason: &quot;{req.note}&quot;</p>}
      </div>

      <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 text-xs space-y-1.5">
        <p className="font-bold text-indigo-800 uppercase text-[11px] flex items-center gap-1"><Info className="w-3 h-3" /> Impact Analysis</p>
        <p className="text-indigo-700">Existing bookings are unaffected - pricing is locked in at booking time, so this only applies to reservations made after approval.</p>
        {cityAvg != null && requestedHourly != null ? (
          <p className="text-indigo-700 flex items-center gap-1">
            {requestedHourly > cityAvg ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            Requested hourly rate ({requestedHourly} ETB) is {Math.abs(((requestedHourly - cityAvg) / cityAvg) * 100).toFixed(0)}% {requestedHourly > cityAvg ? 'above' : 'below'} the {cityPeers.length} other facilit{cityPeers.length === 1 ? 'y' : 'ies'} in {facility?.city}.
          </p>
        ) : (
          <p className="text-indigo-700">No other facilities in {facility?.city ?? 'this city'} with pricing configured to compare against.</p>
        )}
        {deviatesFromAverage && <p className="text-amber-700 font-semibold flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Deviates &gt;30% from the platform-wide average hourly rate - worth double-checking before approving.</p>}
      </div>

      {!canApprove && <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">Your role can view this request but not approve/reject it (requires CAN_CHANGE_PRICES).</p>}

      <div className="flex gap-2 pt-2 border-t border-slate-100">
        <button onClick={onViewFacility} className="flex items-center justify-center gap-1 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold"><Eye className="w-3.5 h-3.5" /> View Facility</button>
        {canApprove && (
          <>
            <button disabled={busy} onClick={onApprove} className="flex-1 flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs py-2 rounded-lg">
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />} Approve
            </button>
            <button disabled={busy} onClick={onReject} className="flex-1 flex items-center justify-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs py-2 rounded-lg border border-rose-200 disabled:opacity-50">
              <XCircle className="w-3.5 h-3.5" /> Reject
            </button>
          </>
        )}
      </div>
      <p className="text-[10px] text-slate-400">Approvals take effect immediately - this system doesn&apos;t support scheduling a future effective date. A rejection is terminal; the manager submits a new request rather than a revision to this one.</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 2: Global Platform Constraints (Expanded)
// ---------------------------------------------------------------------------
function GlobalConstraintsTab() {
  return (
    <div className="space-y-6">
      <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 rounded-xl">
        Grace period, commission rate, overstay charge, and cancellation fee are all configured <span className="font-bold">per facility</span> (see the Approved Pricing tab), not as a single enforced platform-wide value. Everything below is either a real default applied only at creation time, or explicitly flagged as not implemented - none of it is a live, editable &quot;platform setting&quot; today.
      </div>

      <SectionCard title="Default Pricing Templates" icon={DollarSign}>
        <p className="text-[11px] text-slate-400 -mt-2">These are the real defaults applied only when a facility&apos;s pricing is first created and a field is omitted (see <code className="font-mono">PRICING_DEFAULTS</code>) - editing them here isn&apos;t possible because they&apos;re not stored as adjustable state, and no Min/Max bounds are enforced on any pricing write today (a facility can be priced at any positive number).</p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
              <tr><th className="py-2 pr-4">Rate Type</th><th className="py-2 pr-4">Default Value</th><th className="py-2 pr-4">Min Allowed</th><th className="py-2 pr-4">Max Allowed</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr><td className="py-2 pr-4 font-semibold text-slate-800">Hourly Rate</td><td className="py-2 pr-4 text-slate-400 italic">No default - required on every write</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td></tr>
              <tr><td className="py-2 pr-4 font-semibold text-slate-800">Daily Rate</td><td className="py-2 pr-4 text-slate-400 italic">None - falls back to hourly billing</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td></tr>
              <tr><td className="py-2 pr-4 font-semibold text-slate-800">Overnight Rate</td><td className="py-2 pr-4 text-slate-400 italic">None - falls back to hourly billing</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td></tr>
              <tr><td className="py-2 pr-4 font-semibold text-slate-800">Overstay Charge (per hour)</td><td className="py-2 pr-4 text-slate-400 italic">No default - required on every write</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td></tr>
              <tr><td className="py-2 pr-4 font-semibold text-slate-800">Cancellation Fee</td><td className="py-2 pr-4 font-mono text-slate-700">0 ETB</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td></tr>
              <tr><td className="py-2 pr-4 font-semibold text-slate-800">Minimum Booking Duration</td><td className="py-2 pr-4 font-mono text-slate-700">30 minutes</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td></tr>
              <tr><td className="py-2 pr-4 font-semibold text-slate-800">Maximum Booking Duration</td><td className="py-2 pr-4 font-mono text-slate-700">10,080 minutes (7 days)</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td><td className="py-2 pr-4 text-slate-400 italic">Not enforced</td></tr>
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard title="Platform Commission Settings" icon={Percent}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Default Commission Rate (new operators)" value="10%" />
          <Field label="Commission Type" value="Percentage of revenue (the only model this system supports)" />
        </div>
        <p className="text-[11px] text-slate-400">Commission-by-operator-tier (different rates by volume) is explicitly Phase 2 - today every operator&apos;s rate is set individually on the Operators page, with no tier logic. &quot;Last updated&quot; isn&apos;t a single value either, since commission is per-operator - see recent changes below.</p>
      </SectionCard>

      <SectionCard title="Change History" icon={History}>
        <p className="text-[11px] text-slate-400 -mt-2">Save Changes / Reset to Defaults don&apos;t apply here since there&apos;s nothing globally editable on this tab yet - the actual change history for pricing lives on the Price Change History tab.</p>
      </SectionCard>

      <SectionCard title="Pricing Rules & Policies" icon={ShieldCheck}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Arrival Grace Period" value="15-30 minutes, set per facility - enforced at the schema level (Rule #5)" />
          <Field label="No-Show Policy" value="Space is released automatically; no charge is applied (Rule #6) - there is no configurable % charge after grace period" />
          <Field label="Overstay Alerting" value="Reactive, not threshold-based: the system alerts as soon as a checked-in vehicle passes its booked end time (Rule #7) - there's no configurable “alert N minutes before the next reservation”" />
          <Field label="Price Change Notice Period" value="Not enforced - a manager's request can be submitted and reviewed at any time, with no minimum advance-notice requirement" />
        </div>
      </SectionCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 3: Approved Pricing by Facility
// ---------------------------------------------------------------------------
function ApprovedPricingTab({ facilities, companyById, pricingByFacility, loading, canApprove, onChanged, onExport, onViewHistory }: {
  facilities: Facility[]; companyById: Map<string, Company>; pricingByFacility: Map<string, FacilityPricing | null> | null;
  loading: boolean; canApprove: boolean; onChanged: () => void; onExport: () => void; onViewHistory: (facilityId: string) => void;
}) {
  const [operatorFilter, setOperatorFilter] = useState('');
  const [search, setSearch] = useState('');
  const [minRate, setMinRate] = useState('');
  const [maxRate, setMaxRate] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Facility | null>(null);
  const [bulkEditing, setBulkEditing] = useState(false);

  const rows = useMemo(() => {
    return facilities
      .map((f) => ({ facility: f, pricing: pricingByFacility?.get(f.id) ?? null, company: f.companyId ? companyById.get(f.companyId) : undefined }))
      .filter((r) => {
        if (operatorFilter && r.facility.companyId !== operatorFilter) return false;
        if (search && !r.facility.name.toLowerCase().includes(search.toLowerCase())) return false;
        const rate = r.pricing ? parseFloat(r.pricing.hourlyRate) : null;
        if (minRate && (rate == null || rate < parseFloat(minRate))) return false;
        if (maxRate && (rate == null || rate > parseFloat(maxRate))) return false;
        return true;
      });
  }, [facilities, pricingByFacility, companyById, operatorFilter, search, minRate, maxRate]);

  function toggleSelect(id: string) {
    setSelected((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase">Operator</label>
          <select value={operatorFilter} onChange={(e) => setOperatorFilter(e.target.value)} className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
            <option value="">All Operators</option>
            {[...companyById.values()].map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase">Hourly Rate Range (ETB)</label>
          <div className="flex gap-1 mt-1">
            <input type="number" placeholder="Min" value={minRate} onChange={(e) => setMinRate(e.target.value)} className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs" />
            <input type="number" placeholder="Max" value={maxRate} onChange={(e) => setMaxRate(e.target.value)} className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs" />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="text-[11px] font-bold text-slate-400 uppercase">Search Facility</label>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Facility name…" className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs" />
        </div>
      </div>

      <SectionCard
        title={`Facility Pricing (${rows.length})`}
        icon={Layers}
        action={
          <div className="flex items-center gap-2">
            {canApprove && (
              <button disabled={selected.size < 2} onClick={() => setBulkEditing(true)} className="text-xs font-bold text-indigo-600 hover:underline disabled:opacity-40 disabled:no-underline">Bulk Edit ({selected.size})</button>
            )}
            <button onClick={onExport} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"><Download className="w-3.5 h-3.5" /> Export CSV</button>
          </div>
        }
      >
        {loading ? <LoadingState /> : rows.length === 0 ? <EmptyState text="No facilities match the current filters." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr>
                  <th className="py-2 pr-2"></th><th className="py-2 pr-4">Facility</th><th className="py-2 pr-4">Operator</th>
                  <th className="py-2 pr-4">Hourly</th><th className="py-2 pr-4">Daily</th><th className="py-2 pr-4">Overnight</th>
                  <th className="py-2 pr-4">Overstay</th><th className="py-2 pr-4">Cancellation</th><th className="py-2 pr-4">Last Updated</th><th className="py-2 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(({ facility, pricing, company }) => (
                  <tr key={facility.id} className="hover:bg-slate-50">
                    <td className="py-2 pr-2">{canApprove && <input type="checkbox" checked={selected.has(facility.id)} onChange={() => toggleSelect(facility.id)} />}</td>
                    <td className="py-2 pr-4 font-semibold text-slate-800">{facility.name}</td>
                    <td className="py-2 pr-4 text-slate-600">{company?.name ?? '—'}</td>
                    <td className="py-2 pr-4 text-slate-700">{pricing ? `${pricing.hourlyRate} ETB` : <span className="text-rose-500 italic">Not set</span>}</td>
                    <td className="py-2 pr-4 text-slate-700">{pricing?.dailyRate ? `${pricing.dailyRate} ETB` : '—'}</td>
                    <td className="py-2 pr-4 text-slate-700">{pricing?.overnightRate ? `${pricing.overnightRate} ETB` : '—'}</td>
                    <td className="py-2 pr-4 text-slate-700">{pricing ? `${pricing.overstayChargePerHour} ETB/hr` : '—'}</td>
                    <td className="py-2 pr-4 text-slate-700">{pricing ? `${pricing.cancellationFee} ETB` : '—'}</td>
                    <td className="py-2 pr-4 text-slate-500">{pricing ? new Date(pricing.updatedAt).toLocaleDateString() : '—'}</td>
                    <td className="py-2 pr-4 text-right space-x-2 whitespace-nowrap">
                      {canApprove && <button onClick={() => setEditing(facility)} className="text-emerald-600 hover:text-emerald-700 font-semibold">Edit</button>}
                      <button onClick={() => onViewHistory(facility.id)} className="text-indigo-600 hover:text-indigo-700 font-semibold">History</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {editing && (
        <PricingEditModal
          facility={editing} current={pricingByFacility?.get(editing.id) ?? null}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); onChanged(); }}
        />
      )}
      {bulkEditing && (
        <BulkPricingEditModal
          facilityIds={[...selected]}
          onClose={() => setBulkEditing(false)}
          onSaved={() => { setBulkEditing(false); setSelected(new Set()); onChanged(); }}
        />
      )}
    </div>
  );
}

function PricingEditModal({ facility, current, onClose, onSaved }: { facility: Facility; current: FacilityPricing | null; onClose: () => void; onSaved: () => void }) {
  const [hourlyRate, setHourlyRate] = useState(current?.hourlyRate ?? '');
  const [dailyRate, setDailyRate] = useState(current?.dailyRate ?? '');
  const [overnightRate, setOvernightRate] = useState(current?.overnightRate ?? '');
  const [overstayChargePerHour, setOverstayChargePerHour] = useState(current?.overstayChargePerHour ?? '0');
  const [cancellationFee, setCancellationFee] = useState(current?.cancellationFee ?? '0');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const input: PricingInput = {
      hourlyRate: Number(hourlyRate),
      overstayChargePerHour: Number(overstayChargePerHour || 0),
      dailyRate: dailyRate ? Number(dailyRate) : undefined,
      overnightRate: overnightRate ? Number(overnightRate) : undefined,
      cancellationFee: cancellationFee ? Number(cancellationFee) : undefined,
    };
    if (!Number.isFinite(input.hourlyRate) || input.hourlyRate <= 0) { setError('Hourly rate must be a positive number.'); return; }
    setSubmitting(true);
    try {
      await upsertFacilityPricing(facility.id, input);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save pricing');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-lg">Edit Pricing - {facility.name}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-2 rounded-lg">{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-[11px] font-bold text-slate-400 uppercase">Hourly Rate</label><input required type="number" step="0.01" min="0" className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-sm" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} /></div>
            <div><label className="text-[11px] font-bold text-slate-400 uppercase">Daily Rate</label><input type="number" step="0.01" min="0" className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-sm" value={dailyRate} onChange={(e) => setDailyRate(e.target.value)} /></div>
            <div><label className="text-[11px] font-bold text-slate-400 uppercase">Overnight Rate</label><input type="number" step="0.01" min="0" className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-sm" value={overnightRate} onChange={(e) => setOvernightRate(e.target.value)} /></div>
            <div><label className="text-[11px] font-bold text-slate-400 uppercase">Overstay/hr</label><input type="number" step="0.01" min="0" className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-sm" value={overstayChargePerHour} onChange={(e) => setOverstayChargePerHour(e.target.value)} /></div>
            <div><label className="text-[11px] font-bold text-slate-400 uppercase">Cancellation Fee</label><input type="number" step="0.01" min="0" className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-sm" value={cancellationFee} onChange={(e) => setCancellationFee(e.target.value)} /></div>
          </div>
          <div className="flex gap-2 pt-2">
            <button disabled={submitting} className="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold">{submitting ? 'Saving…' : 'Save'}</button>
            <button type="button" onClick={onClose} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function BulkPricingEditModal({ facilityIds, onClose, onSaved }: { facilityIds: string[]; onClose: () => void; onSaved: () => void }) {
  const [hourlyRate, setHourlyRate] = useState('');
  const [overstayChargePerHour, setOverstayChargePerHour] = useState('0');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; failed: number } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const hourly = Number(hourlyRate);
    const overstay = Number(overstayChargePerHour || 0);
    if (!Number.isFinite(hourly) || hourly <= 0) { setError('Hourly rate must be a positive number.'); return; }
    setSubmitting(true);
    let done = 0; let failed = 0;
    for (const id of facilityIds) {
      try { await upsertFacilityPricing(id, { hourlyRate: hourly, overstayChargePerHour: overstay }); done++; } catch { failed++; }
      setProgress({ done, failed });
    }
    setSubmitting(false);
    if (failed === 0) onSaved();
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-lg">Bulk Edit ({facilityIds.length} Facilities)</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          <p className="text-xs text-slate-500">Applies the same hourly rate and overstay charge to all {facilityIds.length} selected facilities - daily/overnight/cancellation fee are left as each facility currently has them (a true partial patch).</p>
          {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-2 rounded-lg">{error}</div>}
          {progress && <div className="bg-slate-50 border border-slate-100 rounded-lg p-2 text-xs">{progress.done + progress.failed}/{facilityIds.length} processed{progress.failed > 0 ? ` (${progress.failed} failed)` : ''}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-[11px] font-bold text-slate-400 uppercase">Hourly Rate</label><input required type="number" step="0.01" min="0" className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-sm" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} /></div>
            <div><label className="text-[11px] font-bold text-slate-400 uppercase">Overstay/hr</label><input type="number" step="0.01" min="0" className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-sm" value={overstayChargePerHour} onChange={(e) => setOverstayChargePerHour(e.target.value)} /></div>
          </div>
          <div className="flex gap-2 pt-2">
            <button disabled={submitting} className="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold">{submitting ? 'Applying…' : `Apply to ${facilityIds.length} Facilities`}</button>
            <button type="button" onClick={onClose} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 4: Price Change History & Audit Log
// ---------------------------------------------------------------------------
function HistoryTab({ requests, auditLog, facilityById, facilityFilter, onFacilityFilterChange }: {
  requests: PriceChangeRequest[]; auditLog: Loadable<PricingAuditLogEntry[]>; facilityById: Map<string, Facility>;
  facilityFilter: string; onFacilityFilterChange: (id: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState('');

  const filteredRequests = useMemo(() => {
    return requests
      .filter((r) => (!facilityFilter || r.facilityId === facilityFilter) && (!statusFilter || r.status === statusFilter))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [requests, facilityFilter, statusFilter]);

  const filteredAuditLog = useMemo(() => {
    return (auditLog.data ?? []).filter((l) => !facilityFilter || l.entityId === facilityFilter);
  }, [auditLog.data, facilityFilter]);

  function exportRequests() {
    downloadClientCsv(
      'price-change-requests.csv',
      ['Date', 'Facility', 'Requested By', 'Requested Changes', 'Reason', 'Status', 'Reviewed By', 'Rejection Reason'],
      filteredRequests.map((r) => [
        new Date(r.createdAt).toLocaleString(), facilityById.get(r.facilityId)?.name ?? r.facilityId, r.requestedBy?.name ?? '—',
        Object.entries(r.requestedChanges).filter(([, v]) => v !== undefined).map(([f, v]) => `${PRICE_FIELD_LABELS[f] ?? f}: ${formatPriceValue(f, v)}`).join('; '),
        r.note ?? '', r.status, r.reviewedBy?.name ?? '', r.rejectionReason ?? '',
      ]),
    );
  }

  function exportAuditLog() {
    downloadClientCsv(
      'direct-pricing-changes.csv',
      ['Date', 'Facility', 'Changed By', 'Field Changed', 'Old Value', 'New Value'],
      filteredAuditLog.flatMap((l) => {
        const facility = l.entityId ? facilityById.get(l.entityId) : null;
        const before = (l.beforeState ?? {}) as Record<string, unknown>;
        const after = (l.afterState ?? {}) as Record<string, unknown>;
        const fields = Object.keys(after).filter((f) => String(before[f] ?? '') !== String(after[f] ?? ''));
        return fields.map((f) => [new Date(l.createdAt).toLocaleString(), facility?.name ?? l.entityId ?? '—', l.actor?.name ?? '—', PRICE_FIELD_LABELS[f] ?? f, formatPriceValue(f, before[f]), formatPriceValue(f, after[f])]);
      }),
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase">Facility</label>
          <select value={facilityFilter} onChange={(e) => onFacilityFilterChange(e.target.value)} className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
            <option value="">All Facilities</option>
            {[...facilityById.values()].map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase">Status (Requests)</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full mt-1 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white">
            <option value="">Any Status</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      <SectionCard
        title={`Price Change Requests (${filteredRequests.length})`}
        icon={History}
        action={<button onClick={exportRequests} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"><Download className="w-3.5 h-3.5" /> Export CSV</button>}
      >
        <p className="text-[11px] text-slate-400 -mt-2">Manager-submitted requests, with the requested new values and the admin decision - since a request only ever stores what was requested (not what the rate was at the time), &quot;old value&quot; isn&apos;t shown here reliably. For real old→new values per field, see the Direct Pricing Changes table below.</p>
        {filteredRequests.length === 0 ? <EmptyState text="No price change requests match the current filters." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr>
                  <th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Facility</th><th className="py-2 pr-4">Changed By</th>
                  <th className="py-2 pr-4">Requested Changes</th><th className="py-2 pr-4">Status</th><th className="py-2 pr-4">Approved/Rejected By</th><th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-4 text-slate-500">{new Date(r.createdAt).toLocaleString()}</td>
                    <td className="py-2 pr-4 font-semibold text-slate-800">{facilityById.get(r.facilityId)?.name ?? '—'}</td>
                    <td className="py-2 pr-4 text-slate-600">{r.requestedBy?.name ?? '—'}</td>
                    <td className="py-2 pr-4 text-slate-600">
                      {Object.entries(r.requestedChanges).filter(([, v]) => v !== undefined).map(([f, v]) => `${PRICE_FIELD_LABELS[f] ?? f}: ${formatPriceValue(f, v)}`).join(', ')}
                    </td>
                    <td className="py-2 pr-4"><ReqStatusBadge status={r.status} /></td>
                    <td className="py-2 pr-4 text-slate-500">{r.reviewedBy?.name ?? '—'}</td>
                    <td className="py-2 pr-4">
                      {r.status === 'REJECTED' && r.rejectionReason && <span title={r.rejectionReason} className="text-rose-600 underline cursor-help">View Reason</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title={`Direct Pricing Changes (${filteredAuditLog.length})`}
        icon={DollarSign}
        action={<button onClick={exportAuditLog} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"><Download className="w-3.5 h-3.5" /> Export CSV</button>}
      >
        <p className="text-[11px] text-slate-400 -mt-2">Every actual write to a facility&apos;s pricing table (Rule #3), whether it came from approving a request above or a direct edit - this is the one place with a real, reliable Old Value → New Value per field.</p>
        {auditLog.loading ? <LoadingState /> : auditLog.error ? <ErrorState text={auditLog.error} /> : filteredAuditLog.length === 0 ? <EmptyState text="No direct pricing changes recorded." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Facility</th><th className="py-2 pr-4">Changed By</th><th className="py-2 pr-4">Field</th><th className="py-2 pr-4">Old Value</th><th className="py-2 pr-4">New Value</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAuditLog.flatMap((l) => {
                  const facility = l.entityId ? facilityById.get(l.entityId) : null;
                  const before = (l.beforeState ?? {}) as Record<string, unknown>;
                  const after = (l.afterState ?? {}) as Record<string, unknown>;
                  const fields = Object.keys(after).filter((f) => String(before[f] ?? '') !== String(after[f] ?? ''));
                  return fields.map((f) => (
                    <tr key={`${l.id}-${f}`}>
                      <td className="py-2 pr-4 text-slate-500">{new Date(l.createdAt).toLocaleString()}</td>
                      <td className="py-2 pr-4 font-semibold text-slate-800">{facility?.name ?? '—'}</td>
                      <td className="py-2 pr-4 text-slate-600">{l.actor?.name ?? '—'}</td>
                      <td className="py-2 pr-4 text-slate-600">{PRICE_FIELD_LABELS[f] ?? f}</td>
                      <td className="py-2 pr-4 text-slate-500">{formatPriceValue(f, before[f])}</td>
                      <td className="py-2 pr-4 font-semibold text-emerald-700">{formatPriceValue(f, after[f])}</td>
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 5: Phase 2 Features
// ---------------------------------------------------------------------------
const PHASE2_FEATURES = [
  { title: 'Dynamic Pricing Rules', desc: 'Automatic price adjustments based on occupancy (e.g. +20% when occupancy > 80%).' },
  { title: 'Event Pricing', desc: 'Special rates for specific dates/events.' },
  { title: 'Weekend/Holiday Pricing', desc: 'Different rates for weekends and Ethiopian holidays.' },
  { title: 'Discount Codes', desc: 'Create and manage promotional discount codes.' },
  { title: 'Early-Booking Discounts', desc: 'Automatic discounts for bookings made far in advance.' },
  { title: 'Operator-Specific Commission Agreements', desc: 'Different commission rates by operator tier/volume.' },
];
function Phase2Tab() {
  return (
    <SectionCard title="Phase 2 Features" icon={Sparkles}>
      <p className="text-[11px] text-slate-400 -mt-2">None of these exist in this system yet - explicitly deferred past MVP per CLAUDE.md&apos;s build-priority list. Shown here for visibility, not as a preview of working functionality.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {PHASE2_FEATURES.map((f) => (
          <div key={f.title} className="bg-slate-50 border border-slate-200 rounded-xl p-4 opacity-60">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-bold text-slate-600 text-sm">{f.title}</h3>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-slate-200 text-slate-500">Coming Soon</span>
            </div>
            <p className="text-xs text-slate-500">{f.desc}</p>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------
function SidebarQuickStats({ pending, approvedThisWeek, rejectedThisWeek, avgApprovalMs }: {
  pending: number; approvedThisWeek: number; rejectedThisWeek: number; avgApprovalMs: number | null;
}) {
  const avgHours = avgApprovalMs != null ? avgApprovalMs / 3_600_000 : null;
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
      <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide">Quick Stats</h3>
      <Field label="Pending Requests" value={String(pending)} />
      <Field label="Approved This Week" value={String(approvedThisWeek)} />
      <Field label="Rejected This Week" value={String(rejectedThisWeek)} />
      <Field label="Average Approval Time" value={avgHours != null ? (avgHours < 24 ? `${avgHours.toFixed(1)} hours` : `${(avgHours / 24).toFixed(1)} days`) : 'No reviewed requests yet'} />
    </div>
  );
}

function SidebarQuickActions({ onExport, onViewConstraints, onContactManager, hasPending }: {
  onExport: () => void; onViewConstraints: () => void; onContactManager: () => void; hasPending: boolean;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-2">
      <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide mb-1">Quick Actions</h3>
      <button onClick={onExport} className="w-full flex items-center gap-2 text-xs font-semibold px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700"><Download className="w-3.5 h-3.5 text-slate-500" /> Export Pricing Report</button>
      <button onClick={onViewConstraints} className="w-full flex items-center gap-2 text-xs font-semibold px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700"><ShieldCheck className="w-3.5 h-3.5 text-indigo-600" /> View Platform Constraints</button>
      <button disabled={!hasPending} onClick={onContactManager} className="w-full flex items-center gap-2 text-xs font-semibold px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700 disabled:opacity-40"><Mail className="w-3.5 h-3.5 text-slate-500" /> Contact Facility Manager</button>
      <p className="text-[10px] text-slate-400 pt-1">&quot;Approve All&quot; isn&apos;t available - each request&apos;s impact analysis is different enough (facility, city, deviation) that a single blanket decision risks approving something that needed a closer look.</p>
    </div>
  );
}

function SidebarAlerts({ escalated, deviating, stale, onGoPending, onGoApproved }: {
  escalated: number; deviating: number; stale: number; onGoPending: () => void; onGoApproved: () => void;
}) {
  const hasAlerts = escalated > 0 || deviating > 0 || stale > 0;
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-2">
      <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide mb-1">Alerts</h3>
      {!hasAlerts ? <EmptyState text="No pricing alerts right now." /> : (
        <>
          {escalated > 0 && (
            <button onClick={onGoPending} className="w-full flex items-center justify-between text-left text-xs font-semibold px-3 py-2 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg text-red-700">
              <span className="flex items-center gap-1.5"><CalendarClock className="w-3.5 h-3.5" /> Pending &gt;48 hours</span>
              <span className="font-bold">{escalated}</span>
            </button>
          )}
          {deviating > 0 && (
            <button onClick={onGoPending} className="w-full flex items-center justify-between text-left text-xs font-semibold px-3 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg text-amber-700">
              <span className="flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Deviate &gt;30% from average</span>
              <span className="font-bold">{deviating}</span>
            </button>
          )}
          {stale > 0 && (
            <button onClick={onGoApproved} className="w-full flex items-center justify-between text-left text-xs font-semibold px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700">
              <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> No pricing update in 6+ months</span>
              <span className="font-bold">{stale}</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}
