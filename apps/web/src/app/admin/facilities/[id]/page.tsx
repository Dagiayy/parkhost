"use client";

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import {
  ArrowLeft, MapPin, Clock, Car, ShieldCheck, Camera, Moon, Accessibility, Umbrella,
  DollarSign, Users, Calendar, AlertTriangle, Star, Wrench, Image as ImageIcon,
  Video, Phone, RefreshCw, ChevronRight, LayoutGrid, Mail, Building2, Power, BellRing,
  RefreshCcw, ShieldAlert, UserX, Loader2, X, Settings2, Map as MapIcon,
  ExternalLink, Search, Download, TrendingUp, Layers, Wifi, CalendarClock, Sparkles,
  CheckCircle2, Ban, PauseCircle, Grid3x3,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  Facility, getFacility, getFacilityCapacity, updateFacility, updateOperationalStatus,
  notifyAffectedCustomers, getFacilityActivityLog, FacilityAuditLogEntry, OperationalStatus,
} from '@/lib/facilities';
import { FacilityPricing, getFacilityPricing, upsertFacilityPricing, createPriceChangeRequest, listFacilityPriceChangeRequests, PriceChangeRequest, PricingInput } from '@/lib/pricing';
import {
  getBookingsRevenueReport, getCashDigitalSplitReport, getOccupancyReport, getRatesReport, downloadReportCsv,
  BookingsRevenueRow, CashDigitalSplitRow, RatesRow,
} from '@/lib/reports';
import { getFacilityAttendants, getFacilitySettlement, getFacilityUpcomingArrivals, getFacilityBusyPeriods, FacilityAttendant, FacilitySettlement, UpcomingArrival, FacilityBusyPeriods } from '@/lib/adminFacilities';
import { listFacilityShifts, FacilityShifts } from '@/lib/shifts';
import { listMaintenanceLogs, createMaintenanceLog, resolveMaintenanceLog, MaintenanceLog } from '@/lib/maintenanceLogs';
import { listFacilityBookings, cancelBooking, Booking } from '@/lib/bookings';
import { listIncidents, fileIncident, Incident } from '@/lib/incidents';
import { listFacilityReviews, Review, ListFacilityReviewsResult } from '@/lib/reviews';
import { listParkingSpaces, ParkingSpace } from '@/lib/parkingSpaces';
import { listFacilitySessions, ParkingSession } from '@/lib/sessions';
import { Company, getCompany } from '@/lib/companies';
import { createRefundRequest } from '@/lib/payments';
import { ApiError } from '@/lib/api';
import {
  DayKey, DayConfig, defaultOperatingHours, buildOperatingHoursPayload, isValidLatLng,
  FieldLabel, inputClass, OperatingHoursEditor, VehicleTypeCheckboxes,
} from '@/components/FacilityFormFields';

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

/** Same idea as useLoadable, but only fetches once `enabled` first turns true - each tab's
 * data used to fetch eagerly on page mount regardless of which tab was visible. */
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

const TABS = [
  { key: 'overview', label: 'Overview & Occupancy', icon: TrendingUp },
  { key: 'details', label: 'Details & Configuration', icon: MapPin },
  { key: 'staff', label: 'Staff & Management', icon: Users },
  { key: 'pricing', label: 'Pricing & Capacity Rules', icon: DollarSign },
  { key: 'bookings', label: 'Bookings & Sessions', icon: Calendar },
  { key: 'financials', label: 'Financials & Analytics', icon: TrendingUp },
  { key: 'incidents', label: 'Incidents & Disputes', icon: AlertTriangle },
  { key: 'phase2', label: 'Phase 2 Features', icon: Sparkles },
] as const;
type TabKey = (typeof TABS)[number]['key'];

const ARRIVAL_ALERT_MS = 15 * 60 * 1000;
const GRACE_PERIOD_ALERT_MS = 30 * 60 * 1000;
const ADMIN_DASHBOARD_ROLES = ['SUPER_ADMIN', 'OPS_ADMIN', 'FINANCE_ADMIN', 'SUPPORT_AGENT', 'ONBOARDING_OFFICER', 'REPORTING_ONLY'];

export default function FacilityDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { user } = useAuth();
  const canEditFacility = user?.role === 'SUPER_ADMIN' || user?.role === 'COMPANY_ADMIN';
  const canChangePrices = user?.role === 'SUPER_ADMIN' || user?.role === 'FINANCE_ADMIN';

  const [tab, setTab] = useState<TabKey>('overview');
  const [visitedTabs, setVisitedTabs] = useState<Set<TabKey>>(new Set(['overview']));
  function selectTab(t: TabKey) {
    setTab(t);
    setVisitedTabs((prev) => (prev.has(t) ? prev : new Set(prev).add(t)));
  }
  const [editing, setEditing] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);

  // Eager: needed by the sticky header, alert banners, or the offline-actions panel,
  // none of which are gated behind a specific tab.
  const facility = useLoadable(() => getFacility(id).then((r) => r.facility), [id]);
  const capacity = useLoadable(() => getFacilityCapacity(id).then((r) => r.capacity), [id]);
  const arrivals = useLoadable(() => getFacilityUpcomingArrivals(id).then((r) => r.arrivals), [id]);
  const incidents = useLoadable(() => listIncidents({ facilityId: id, status: undefined }), [id]);
  const activityLog = useLoadable(() => getFacilityActivityLog(id).then((r) => r.logs), [id]);
  const maintenanceLogs = useLoadable(() => listMaintenanceLogs(id).then((r) => r.logs), [id]);
  const bookings = useLoadable(() => listFacilityBookings(id), [id]);
  const sessions = useLoadable(() => listFacilitySessions(id).then((r) => r.sessions), [id]);
  const spaces = useLoadable(() => listParkingSpaces(id).then((r) => r.spaces), [id]);
  const companyId = facility.data?.companyId ?? null;
  const company = useLoadable(() => (companyId ? getCompany(companyId).then((r) => r.company) : Promise.resolve(null)), [companyId]);

  // Lazy: only fetched once their tab (or a tab needing the same data) is opened.
  const needsPricingTab = visitedTabs.has('pricing');
  const needsFinancialsTab = visitedTabs.has('financials');
  const needsStaffTab = visitedTabs.has('staff');
  const needsIncidentsTab = visitedTabs.has('incidents');
  const needsPhase2Tab = visitedTabs.has('phase2');

  const pricing = useLazyLoadable(() => getFacilityPricing(id).then((r) => r.pricing), [id], needsPricingTab);
  const priceChangeRequests = useLazyLoadable(() => listFacilityPriceChangeRequests(id).then((r) => r.requests), [id], needsPricingTab && !canChangePrices);
  const revenue30 = useLazyLoadable(
    () => getBookingsRevenueReport({ facilityId: id, startDate: new Date(Date.now() - 30 * 86_400_000).toISOString(), endDate: new Date().toISOString() }),
    [id],
    needsFinancialsTab,
  );
  const cashDigital = useLazyLoadable(() => getCashDigitalSplitReport({ facilityId: id }), [id], needsFinancialsTab);
  const settlement = useLazyLoadable(() => getFacilitySettlement(id), [id], needsFinancialsTab);
  const busyPeriods = useLazyLoadable(() => getFacilityBusyPeriods(id), [id], needsFinancialsTab);
  const ratesReport = useLazyLoadable(() => getRatesReport({ facilityId: id }), [id], needsFinancialsTab);
  const attendants = useLazyLoadable(() => getFacilityAttendants(id).then((r) => r.attendants), [id], needsStaffTab);
  const shifts = useLazyLoadable(() => listFacilityShifts(id), [id], needsStaffTab);
  const reviews = useLazyLoadable(() => listFacilityReviews(id), [id], needsIncidentsTab);
  const spacesPhase2 = spaces; // already eager; alias for clarity in the Phase 2 tab

  // 7-day daily occupancy trend (Tab 1) - the occupancy report only ever aggregates
  // across a whole queried range into one row per facility (no per-day breakdown), so a
  // trend needs one call per day. Hourly/24h granularity genuinely isn't tracked anywhere
  // (no intraday occupancy sampling exists), so this is a 7-day daily trend, not 24h.
  const [occupancyTrend, setOccupancyTrend] = useState<Loadable<{ date: string; occupancyRate: number }[]>>({ data: null, error: null, loading: true });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const days = Array.from({ length: 7 }, (_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - (6 - i));
          d.setHours(0, 0, 0, 0);
          return d;
        });
        const results = await Promise.all(
          days.map((day) => {
            const end = new Date(day.getTime() + 86_400_000);
            return getOccupancyReport({ facilityId: id, startDate: day.toISOString(), endDate: end.toISOString() }).catch(() => []);
          }),
        );
        if (cancelled) return;
        setOccupancyTrend({
          loading: false, error: null,
          data: days.map((day, i) => ({ date: day.toISOString().slice(5, 10), occupancyRate: (results[i][0]?.occupancyRate ?? 0) * 100 })),
        });
      } catch (err) {
        if (!cancelled) setOccupancyTrend({ loading: false, error: err instanceof ApiError ? err.message : 'Failed to load occupancy trend', data: null });
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  if (facility.loading) {
    return <div className="max-w-5xl mx-auto py-24 text-center text-slate-400 text-sm font-medium">Loading facility…</div>;
  }
  if (facility.error || !facility.data) {
    return (
      <div className="max-w-5xl mx-auto py-24 text-center">
        <p className="text-rose-600 text-sm font-medium mb-4">{facility.error ?? 'Facility not found'}</p>
        <button onClick={() => router.back()} className="text-slate-500 hover:text-slate-700 text-sm">← Go back</button>
      </div>
    );
  }

  const f = facility.data;
  const openIncidents = (incidents.data?.incidents ?? []).filter((i) => i.status !== 'RESOLVED');
  const now = Date.now();
  const urgentArrivals = (arrivals.data ?? []).filter((a) => new Date(a.startTime).getTime() - now <= ARRIVAL_ALERT_MS && new Date(a.startTime).getTime() >= now);

  return (
    <div className="max-w-6xl mx-auto space-y-4 animate-in fade-in duration-500 pb-16">
      <button onClick={() => router.push('/admin/facilities')} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Facilities
      </button>

      <StickyHeader
        facility={f}
        company={company}
        canEditFacility={canEditFacility}
        onEdit={() => setEditing(true)}
        onChangeStatus={() => setStatusModalOpen(true)}
        onViewMap={() => setMapExpanded(true)}
      />

      {(openIncidents.length > 0 || urgentArrivals.length > 0) && (
        <AlertBanner openIncidents={openIncidents} urgentArrivals={urgentArrivals} onGoIncidents={() => selectTab('incidents')} onGoOverview={() => selectTab('overview')} />
      )}

      {(f.operationalStatus === 'CLOSED' || f.operationalStatus === 'MAINTENANCE') && (
        <OfflineActionsSection
          facility={f}
          activityLog={activityLog}
          maintenanceLogs={maintenanceLogs}
          bookings={bookings}
          sessions={sessions}
          company={company}
          onStatusChanged={() => { facility.reload(); activityLog.reload(); }}
        />
      )}

      <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => selectTab(t.key)}
            className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 ${tab === t.key ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <OverviewTab capacity={capacity} arrivals={arrivals} occupancyTrend={occupancyTrend} bookings={bookings} spaces={spaces} facility={f} />
      )}
      {tab === 'details' && <DetailsTab facility={f} />}
      {tab === 'staff' && <StaffingSection attendants={attendants} shifts={shifts} facility={f} />}
      {tab === 'pricing' && (
        <PricingCapacityTab
          facility={f}
          pricing={pricing}
          priceChangeRequests={priceChangeRequests}
          canChangePrices={canChangePrices}
          canEditFacility={canEditFacility}
          maintenanceLogs={maintenanceLogs}
          onFacilityChanged={() => { facility.reload(); activityLog.reload(); maintenanceLogs.reload(); }}
          onCapacityChanged={() => capacity.reload()}
        />
      )}
      {tab === 'bookings' && <BookingsSessionsTab bookings={bookings} sessions={sessions} />}
      {tab === 'financials' && (
        <FinancialsAnalyticsTab
          facilityId={id}
          revenue={revenue30}
          cashDigital={cashDigital}
          settlement={settlement}
          busyPeriods={busyPeriods}
          rates={ratesReport}
          sessions={sessions}
        />
      )}
      {tab === 'incidents' && <IncidentsDisputesSection incidents={incidents} reviews={reviews} />}
      {tab === 'phase2' && <Phase2Tab facilityId={id} spaces={spacesPhase2} onManageSpaces={() => router.push(`/admin/facilities/${id}/spaces`)} />}

      {editing && (
        <EditFacilityModal
          facility={f}
          onClose={() => setEditing(false)}
          onSaved={async () => { setEditing(false); await facility.reload(); }}
        />
      )}
      {statusModalOpen && (
        <ChangeStatusModal
          facility={f}
          onClose={() => setStatusModalOpen(false)}
          onChanged={async () => { setStatusModalOpen(false); await facility.reload(); await activityLog.reload(); await maintenanceLogs.reload(); }}
        />
      )}
      {mapExpanded && <MapModal facility={f} onClose={() => setMapExpanded(false)} />}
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

// ---------------------------------------------------------------------------
// Sticky header + alert banner
// ---------------------------------------------------------------------------
function StickyHeader({ facility, company, canEditFacility, onEdit, onChangeStatus, onViewMap }: {
  facility: Facility; company: Loadable<Company | null>; canEditFacility: boolean;
  onEdit: () => void; onChangeStatus: () => void; onViewMap: () => void;
}) {
  const owner = company.data?.owner;
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sticky top-16 z-20">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-slate-900">{facility.name}</h1>
            <StatusBadge status={facility.operationalStatus} approvalStatus={facility.status} />
          </div>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-1 flex-wrap">
            <MapPin className="w-3.5 h-3.5" /> {facility.address}, {facility.city}
            <span className="font-mono text-xs text-slate-400 ml-1">({facility.latitude.toFixed(4)}, {facility.longitude.toFixed(4)})</span>
            {company.data && <span className="text-slate-400">· Operator: <span className="font-semibold text-slate-600">{company.data.name}</span></span>}
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          {canEditFacility && (
            <button onClick={onEdit} className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold"><Settings2 className="w-3.5 h-3.5" /> Edit Details</button>
          )}
          {canEditFacility && (
            <button onClick={onChangeStatus} className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold"><Power className="w-3.5 h-3.5" /> Change Status</button>
          )}
          <button onClick={onViewMap} className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold"><MapIcon className="w-3.5 h-3.5" /> View on Map</button>
          {owner?.phone ? (
            <a href={`tel:${owner.phone}`} className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold"><Phone className="w-3.5 h-3.5" /> Contact Manager</a>
          ) : owner?.email ? (
            <a href={`mailto:${owner.email}`} className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold"><Mail className="w-3.5 h-3.5" /> Contact Manager</a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status, approvalStatus }: { status: string; approvalStatus?: string }) {
  const color =
    status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : status === 'FULL' ? 'bg-sky-50 text-sky-700 border-sky-200'
    : status === 'MAINTENANCE' ? 'bg-orange-50 text-orange-700 border-orange-200'
    : 'bg-red-50 text-red-700 border-red-200';
  return (
    <span className="flex items-center gap-1.5">
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${color}`}>{status === 'MAINTENANCE' ? 'Under Maintenance' : status}</span>
      {approvalStatus && approvalStatus !== 'APPROVED' && (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border bg-amber-50 text-amber-700 border-amber-200">{approvalStatus === 'PENDING' ? 'Pending Approval' : approvalStatus}</span>
      )}
    </span>
  );
}

function AlertBanner({ openIncidents, urgentArrivals, onGoIncidents, onGoOverview }: {
  openIncidents: Incident[]; urgentArrivals: UpcomingArrival[]; onGoIncidents: () => void; onGoOverview: () => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {openIncidents.length > 0 && (
        <button onClick={onGoIncidents} className="flex items-center justify-between text-left bg-rose-50 border border-rose-200 text-rose-800 text-sm px-4 py-3 rounded-xl hover:bg-rose-100">
          <span className="flex items-center gap-2 font-semibold"><AlertTriangle className="w-4 h-4" /> {openIncidents.length} open incident{openIncidents.length === 1 ? '' : 's'} at this facility</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
      {urgentArrivals.length > 0 && (
        <button onClick={onGoOverview} className="flex items-center justify-between text-left bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3 rounded-xl hover:bg-red-100">
          <span className="flex items-center gap-2 font-semibold"><CalendarClock className="w-4 h-4" /> {urgentArrivals.length} arrival{urgentArrivals.length === 1 ? '' : 's'} within 15 minutes</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Offline status/actions (unchanged from before, still shown above the tabs)
// ---------------------------------------------------------------------------
function findLatestStatusChange(logs: FacilityAuditLogEntry[], currentStatus: string) {
  const matches = logs
    .filter((l) => l.action === 'facility.operational_status_update' || l.action === 'facility.suspend')
    .filter((l) => (l.afterState as { operationalStatus?: string } | null)?.operationalStatus === currentStatus)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const latest = matches[0];
  if (!latest) return null;
  return {
    actorName: latest.actor?.name ?? 'Unknown',
    actorRole: latest.actorRole,
    createdAt: latest.createdAt,
    closedByAdmin: ADMIN_DASHBOARD_ROLES.includes(latest.actorRole),
  };
}

function OfflineActionsSection({ facility, activityLog, maintenanceLogs, bookings, sessions, company, onStatusChanged }: {
  facility: Facility;
  activityLog: Loadable<FacilityAuditLogEntry[]>;
  maintenanceLogs: Loadable<MaintenanceLog[]>;
  bookings: Loadable<{ bookings: Booking[] }> & { reload: () => void };
  sessions: Loadable<ParkingSession[]>;
  company: Loadable<Company | null>;
  onStatusChanged: () => void;
}) {
  const [forceBusy, setForceBusy] = useState(false);
  const [notifyBusy, setNotifyBusy] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const statusChange = activityLog.data ? findLatestStatusChange(activityLog.data, facility.operationalStatus) : null;
  const openMaintenance = (maintenanceLogs.data ?? []).find((l) => l.status !== 'RESOLVED');
  const reason = facility.operationalStatus === 'MAINTENANCE' && openMaintenance
    ? (openMaintenance.description ? `${openMaintenance.title} - ${openMaintenance.description}` : openMaintenance.title)
    : null;

  const now = Date.now();
  const affectedBookings = (bookings.data?.bookings ?? []).filter((b) => b.status === 'CONFIRMED' && new Date(b.startTime).getTime() >= now);
  const activeSessions = (sessions.data ?? []).filter((s) => s.status === 'ACTIVE');

  async function handleForceOnline() {
    if (!confirm('Force this facility back to Active? Only do this if you have confirmed it is physically open.')) return;
    setForceBusy(true);
    setActionError(null);
    try {
      await updateOperationalStatus(facility.id, 'ACTIVE');
      onStatusChanged();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to force facility online');
    } finally {
      setForceBusy(false);
    }
  }

  async function handleNotify() {
    setNotifyBusy(true);
    setActionError(null);
    try {
      const result = await notifyAffectedCustomers(facility.id);
      setNotice(`Notified ${result.notifiedCount} affected driver${result.notifiedCount === 1 ? '' : 's'}.`);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to notify affected customers');
    } finally {
      setNotifyBusy(false);
    }
  }

  async function handleCancelAndRefundAll() {
    if (affectedBookings.length === 0) return;
    if (!confirm(`Cancel and refund ${affectedBookings.length} affected booking(s)? This cannot be undone.`)) return;
    const reasonText = window.prompt(
      'Reason to record for these cancellations:',
      `${facility.name} is currently ${facility.operationalStatus === 'MAINTENANCE' ? 'under maintenance' : 'closed'}`,
    );
    if (!reasonText) return;
    setBulkBusy(true);
    setActionError(null);
    let cancelled = 0;
    let refunded = 0;
    for (const b of affectedBookings) {
      try {
        await cancelBooking(b.id, reasonText);
        cancelled++;
        const payment = b.payments?.find((p) => p.status === 'SUCCESSFUL');
        if (payment) {
          await createRefundRequest(payment.id, parseFloat(payment.amount), reasonText);
          refunded++;
        }
      } catch (err) {
        setActionError((prev) => prev ?? (err instanceof ApiError ? err.message : 'Some bookings could not be cancelled/refunded'));
      }
    }
    setBulkBusy(false);
    setNotice(`Cancelled ${cancelled}/${affectedBookings.length} booking(s); submitted ${refunded} refund request(s). Refunds above the auto-approve threshold still need Finance approval (Rule #9).`);
    bookings.reload();
  }

  async function handleLogIncident() {
    const notes = window.prompt(
      'Describe the incident (goes into the platform incident queue):',
      reason ?? `${facility.name} is offline: ${facility.operationalStatus}`,
    );
    if (!notes) return;
    try {
      await fileIncident({ facilityId: facility.id, type: 'LOCATION_CLOSED', notes });
      setNotice('Incident logged.');
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to log incident');
    }
  }

  return (
    <SectionCard
      title="Offline Status & Administrative Actions"
      icon={facility.operationalStatus === 'MAINTENANCE' ? Wrench : statusChange?.closedByAdmin ? ShieldAlert : UserX}
    >
      <div className={`rounded-lg border p-3 text-xs ${
        facility.operationalStatus === 'MAINTENANCE' ? 'bg-orange-50 border-orange-200 text-orange-800'
        : statusChange?.closedByAdmin ? 'bg-red-50 border-red-200 text-red-800'
        : 'bg-yellow-50 border-yellow-200 text-yellow-800'
      }`}>
        <p className="font-bold uppercase tracking-wide">{facility.operationalStatus === 'MAINTENANCE' ? 'Under Maintenance' : statusChange?.closedByAdmin ? 'Force-Closed by Admin' : statusChange ? 'Closed by Operator' : 'Closed'}</p>
        {statusChange ? (
          <p className="mt-1">Changed by {statusChange.actorName} ({statusChange.actorRole}) on {new Date(statusChange.createdAt).toLocaleString()}.</p>
        ) : activityLog.error ? (
          <p className="mt-1 italic">Who/when changed this isn&apos;t available to your role (audit log access required).</p>
        ) : (
          <p className="mt-1 italic">No matching status-change entry found in the audit log yet.</p>
        )}
        <p className="mt-1">Reason: {reason ?? <span className="italic">Not recorded - this system doesn&apos;t capture a free-text reason for Closed status, and no open maintenance log is linked.</span>}</p>
      </div>

      {actionError && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-2 rounded-lg">{actionError}</div>}
      {notice && (
        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-2 rounded-lg">
          {notice} <button onClick={() => setNotice(null)}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button disabled={forceBusy} onClick={handleForceOnline} className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold">
          {forceBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Power className="w-3.5 h-3.5" />} Override Status (Force Online)
        </button>
        <button disabled={notifyBusy || affectedBookings.length === 0} onClick={handleNotify} className="flex items-center gap-1.5 px-3 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white rounded-lg text-xs font-semibold">
          {notifyBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BellRing className="w-3.5 h-3.5" />} Notify Affected Customers
        </button>
        <button disabled={bulkBusy || affectedBookings.length === 0} onClick={handleCancelAndRefundAll} className="flex items-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white rounded-lg text-xs font-semibold">
          {bulkBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCcw className="w-3.5 h-3.5" />} Cancel & Refund Affected Bookings
        </button>
        {company.data?.owner?.phone && (
          <a href={`tel:${company.data.owner.phone}`} className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"><Phone className="w-3.5 h-3.5" /> Contact Operator</a>
        )}
        <button onClick={handleLogIncident} className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold"><AlertTriangle className="w-3.5 h-3.5" /> Log an Incident</button>
      </div>

      <div className="pt-2 border-t border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Affected Upcoming Reservations ({affectedBookings.length})</p>
        {bookings.loading ? <EmptyState text="Loading…" /> : affectedBookings.length === 0 ? (
          <EmptyState text="No confirmed upcoming reservations at this facility." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr><th className="py-2 pr-4">Driver</th><th className="py-2 pr-4">Phone</th><th className="py-2 pr-4">Booking Time</th><th className="py-2 pr-4">Vehicle Plate</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {affectedBookings.map((b) => {
                  const urgent = new Date(b.startTime).getTime() - now <= GRACE_PERIOD_ALERT_MS;
                  return (
                    <tr key={b.id} className={urgent ? 'bg-red-50' : ''}>
                      <td className="py-2 pr-4 font-semibold text-slate-800">{b.driver?.name ?? '—'}</td>
                      <td className="py-2 pr-4 text-slate-600">{b.driver?.phone ?? '—'}</td>
                      <td className="py-2 pr-4 text-slate-600">{new Date(b.startTime).toLocaleString()} {urgent && <span className="ml-1 px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-bold uppercase">Within grace period</span>}</td>
                      <td className="py-2 pr-4 font-mono text-slate-600">{b.vehicle?.plateNumber ?? '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Active Sessions ({activeSessions.length})</p>
        {sessions.loading ? <EmptyState text="Loading…" /> : activeSessions.length === 0 ? (
          <EmptyState text="No vehicles are currently checked in at this facility." />
        ) : (
          <div className="space-y-1.5">
            {activeSessions.map((s) => (
              <div key={s.id} className="flex justify-between items-center text-xs bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                <span className="font-semibold text-red-800">{s.plateNumber}</span>
                <span className="text-red-600">Checked in {new Date(s.entryTime).toLocaleString()} - cannot check out normally while offline</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Tab 1: Overview & Real-Time Occupancy
// ---------------------------------------------------------------------------
function OverviewTab({ capacity, arrivals, occupancyTrend, bookings, spaces, facility }: {
  capacity: Loadable<any>; arrivals: Loadable<UpcomingArrival[]>;
  occupancyTrend: Loadable<{ date: string; occupancyRate: number }[]>;
  bookings: Loadable<{ bookings: Booking[] }>; spaces: Loadable<ParkingSpace[]>; facility: Facility;
}) {
  const c = capacity.data;
  const now = Date.now();
  const reservedUpcoming = (bookings.data?.bookings ?? []).filter((b) => b.status === 'CONFIRMED' && new Date(b.startTime).getTime() >= now).length;
  const unavailableSpaces = (spaces.data ?? []).filter((s) => s.status === 'UNAVAILABLE' || !s.isActive).length;

  return (
    <div className="space-y-6">
      <SectionCard title="Live Occupancy Dashboard" icon={Users}>
        {capacity.loading ? <LoadingState /> : capacity.error ? <ErrorState text={capacity.error} /> : c && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
            <StatTile value={String(c.totalCapacity)} label="Total Spaces" />
            <StatTile value={String(c.reservableOccupied + c.walkinOccupied)} label="Currently Occupied" />
            <StatTile value={String(c.reservableAvailable + c.walkinAvailable)} label="Available" />
            <StatTile value={String(reservedUpcoming)} label="Reserved (Upcoming)" />
            <StatTile value={spaces.data && spaces.data.length > 0 ? String(unavailableSpaces) : 'N/A'} label="Temp. Unavailable" hint={!spaces.data?.length ? 'No individual spaces configured for this facility yet' : undefined} />
          </div>
        )}
        <div className="pt-2 border-t border-slate-100">
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Capacity Split (Reservable vs Walk-in)</p>
          {capacity.loading ? <LoadingState /> : c && (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
                <p className="text-lg font-extrabold text-slate-900">{c.reservableOccupied}/{c.reservableCapacity}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Reservable Occupancy <span className="normal-case font-normal">- protected for app bookings</span></p>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
                <p className="text-lg font-extrabold text-slate-900">{c.walkinOccupied}/{c.walkinCapacity}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Walk-in Occupancy <span className="normal-case font-normal">- drive-up customers</span></p>
              </div>
            </div>
          )}
        </div>
      </SectionCard>

      <SectionCard title="Occupancy Trend (Last 7 Days)" icon={TrendingUp}>
        <p className="text-[11px] text-slate-400 -mt-2">Hourly/24-hour occupancy sampling isn&apos;t tracked anywhere in this system (no intraday capacity snapshots exist) - this is a daily trend over the last 7 days instead.</p>
        {occupancyTrend.loading ? <LoadingState /> : occupancyTrend.error ? <ErrorState text={occupancyTrend.error} /> : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={occupancyTrend.data ?? []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
                <Line type="monotone" dataKey="occupancyRate" stroke="#2a78d6" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </SectionCard>

      <SectionCard title="Upcoming Arrivals (Next 3 Hours)" icon={CalendarClock}>
        {arrivals.loading ? <LoadingState /> : arrivals.error ? <ErrorState text={arrivals.error} /> : !arrivals.data?.length ? (
          <EmptyState text="No confirmed reservations starting in the next 3 hours." />
        ) : (
          <div className="space-y-2">
            {arrivals.data.map((a) => {
              const urgent = new Date(a.startTime).getTime() - now <= ARRIVAL_ALERT_MS;
              return (
                <div key={a.id} className={`flex justify-between items-center border rounded-lg px-3 py-2 text-xs ${urgent ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-100'}`}>
                  <span className="font-semibold text-slate-800">{a.driver.name} · {a.vehicle.plateNumber}</span>
                  <span className={urgent ? 'text-red-700 font-bold' : 'text-slate-500'}>{new Date(a.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function StatTile({ value, label, hint }: { value: string; label: string; hint?: string }) {
  return (
    <div className="bg-slate-50 border border-slate-100 rounded-lg p-3" title={hint}>
      <p className="text-lg font-extrabold text-slate-900">{value}</p>
      <p className="text-[10px] font-bold text-slate-400 uppercase">{label}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 2: Facility Details & Configuration
// ---------------------------------------------------------------------------
function DetailsTab({ facility }: { facility: Facility }) {
  const amenities = [
    { label: 'Covered', active: facility.isCovered, icon: Umbrella },
    { label: 'Security Guard', active: facility.hasSecurityGuard, icon: ShieldCheck },
    { label: 'CCTV', active: facility.hasCctv, icon: Camera },
    { label: 'Overnight', active: facility.allowsOvernight, icon: Moon },
    { label: 'Accessible', active: facility.isAccessible, icon: Accessibility },
  ];
  return (
    <div className="space-y-6">
      <SectionCard title="Basic Information" icon={MapPin}>
        {facility.description && <p className="text-sm text-slate-600">{facility.description}</p>}
        {facility.rejectionReason && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-lg">
            <span className="font-bold">Rejection reason:</span> {facility.rejectionReason}
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Field label="Full Address" value={`${facility.address}, ${facility.city}`} />
          <Field label="GPS Coordinates" value={`${facility.latitude.toFixed(5)}, ${facility.longitude.toFixed(5)}`} />
          <Field label="Grace Period" value={`${facility.gracePeriodMinutes} min`} />
          <Field label="Support Contact" value={facility.supportContact} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Field label="Rules" value={facility.rules ?? 'None specified'} />
          <Field label="Cancellation Policy" value={facility.cancellationPolicy ?? 'None specified'} />
        </div>
        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Amenities & Security</p>
          <div className="flex flex-wrap gap-2">
            {amenities.map((a) => (
              <span key={a.label} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${a.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-400 border-slate-200'}`}>
                <a.icon className="w-3.5 h-3.5" /> {a.label}
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5"><Car className="w-3.5 h-3.5" /> Accepted Vehicle Types</p>
          <div className="flex flex-wrap gap-2">
            {facility.acceptedVehicleTypes.map((v) => (
              <span key={v} className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">{v.replace('_', ' ')}</span>
            ))}
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Entrances, Exits & Navigation" icon={ImageIcon}>
        {facility.landmarks && <Field label="Landmarks / Written Directions" value={facility.landmarks} />}
        {facility.entrancePhotos.length > 0 ? (
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Entrance Photos</p>
            <div className="flex gap-2 overflow-x-auto">
              {facility.entrancePhotos.map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={url} alt={`Entrance ${i + 1}`} className="w-32 h-24 object-cover rounded-lg border border-slate-200 flex-shrink-0" />
              ))}
            </div>
          </div>
        ) : (
          <EmptyState text="No entrance photos uploaded yet." />
        )}
        {facility.photos.length > 0 ? (
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Spot / Media Gallery Photos</p>
            <div className="flex gap-2 overflow-x-auto">
              {facility.photos.map((url, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={url} alt={`Spot ${i + 1}`} className="w-32 h-24 object-cover rounded-lg border border-slate-200 flex-shrink-0" />
              ))}
            </div>
          </div>
        ) : (
          <EmptyState text="No spot photos uploaded yet - these help drivers visually identify the location." />
        )}
        {facility.videoEntranceUrl ? (
          <a href={facility.videoEntranceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:underline">
            <Video className="w-4 h-4" /> Watch entrance instructions video
          </a>
        ) : (
          <EmptyState text="No video entrance instructions uploaded yet." />
        )}
        {facility.entranceLocations && Object.keys(facility.entranceLocations).length > 0 ? (
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Entrance/Exit GPS Points</p>
            <pre className="text-xs bg-slate-50 border border-slate-100 rounded-lg p-3 overflow-x-auto">{JSON.stringify(facility.entranceLocations, null, 2)}</pre>
          </div>
        ) : (
          <EmptyState text="No separate entrance/exit GPS points configured - the facility's own coordinates are used for navigation." />
        )}
        {facility.operatingHours && Object.keys(facility.operatingHours).length > 0 ? (
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Operating Hours</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {Object.entries(facility.operatingHours).map(([day, hours]) => (
                <div key={day} className="bg-slate-50 border border-slate-100 rounded-lg p-2">
                  <span className="font-semibold capitalize text-slate-700">{day}</span>
                  <p className="text-slate-500">{hours === '24h' ? 'Open 24h' : hours === 'closed' ? 'Closed' : `${(hours as any).open}–${(hours as any).close}`}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <EmptyState text="No operating hours configured." />
        )}
      </SectionCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 3: Staff & Management (read-only from the Admin Dashboard - see note below)
// ---------------------------------------------------------------------------
function StaffingSection({ attendants, shifts, facility }: { attendants: Loadable<FacilityAttendant[]>; shifts: Loadable<FacilityShifts>; facility: Facility }) {
  return (
    <SectionCard title="Staff & Management" icon={Users}>
      <p className="text-[11px] text-slate-400 -mt-2">
        Assigning new staff, editing roles, and resetting attendant PINs are Parking Manager (Provider app) actions - attendants are linked to the operator&apos;s company, not to an individual facility, and the Admin Dashboard currently has read-only access to this roster.
      </p>
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Assigned Staff <span className="normal-case font-normal text-slate-400">(operator&apos;s full attendant roster)</span></p>
        {attendants.loading ? <LoadingState /> : attendants.error ? <ErrorState text={attendants.error} /> : !attendants.data?.length ? (
          <EmptyState text="No attendants registered for this operator yet." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {attendants.data.map((a) => (
              <div key={a.id} className="flex justify-between items-center bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-xs">
                <span className="font-semibold text-slate-800">{a.name}</span>
                <span className="text-slate-500">{a.phone ?? a.email}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Current Shifts <span className="normal-case font-normal text-slate-400">(who is on duty right now)</span></p>
        {shifts.loading ? <LoadingState /> : shifts.error ? <ErrorState text={shifts.error} /> : !shifts.data?.active.length ? (
          <EmptyState text="No one is currently clocked in at this facility." />
        ) : (
          <div className="space-y-1.5">
            {shifts.data.active.map((s) => (
              <div key={s.id} className="flex justify-between items-center text-xs bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">
                <span className="font-semibold text-emerald-800">{s.attendant?.name}</span>
                <span className="text-emerald-600">Since {new Date(s.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · Opened with {s.openingCashBalance} ETB</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Recent Closed Shifts</p>
        {shifts.loading ? null : !shifts.data?.recent.length ? (
          <EmptyState text="No completed shifts recorded yet." />
        ) : (
          <div className="space-y-1.5">
            {shifts.data.recent.slice(0, 5).map((s) => (
              <div key={s.id} className="flex justify-between items-center text-xs bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                <span className="font-semibold text-slate-700">{s.attendant?.name}</span>
                <span className="text-slate-500">{s.endedAt ? new Date(s.endedAt).toLocaleDateString() : '—'} · Closed with {s.closingCashBalance ?? '—'} ETB</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-100">
        <Field label="Facility Contact Info" value={facility.supportContact ?? 'Not set'} />
      </div>
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Tab 4: Pricing & Capacity Rules
// ---------------------------------------------------------------------------
function PricingCapacityTab({ facility, pricing, priceChangeRequests, canChangePrices, canEditFacility, maintenanceLogs, onFacilityChanged, onCapacityChanged }: {
  facility: Facility;
  pricing: Loadable<FacilityPricing> & { reload: () => void };
  priceChangeRequests: Loadable<PriceChangeRequest[]> & { reload: () => void };
  canChangePrices: boolean;
  canEditFacility: boolean;
  maintenanceLogs: Loadable<MaintenanceLog[]> & { reload: () => void };
  onFacilityChanged: () => void;
  onCapacityChanged: () => void;
}) {
  return (
    <div className="space-y-6">
      <PricingEditor facility={facility} pricing={pricing} priceChangeRequests={priceChangeRequests} canChangePrices={canChangePrices} />
      <CapacityEditor facility={facility} canEdit={canEditFacility} onChanged={() => { onFacilityChanged(); onCapacityChanged(); }} />
      <OverrideControls facility={facility} canEdit={canEditFacility} onChanged={onFacilityChanged} />
      <MaintenanceLogSection facility={facility} maintenanceLogs={maintenanceLogs} />
    </div>
  );
}

function PricingEditor({ facility, pricing, priceChangeRequests, canChangePrices }: {
  facility: Facility; pricing: Loadable<FacilityPricing> & { reload: () => void };
  priceChangeRequests: Loadable<PriceChangeRequest[]> & { reload: () => void }; canChangePrices: boolean;
}) {
  const p = pricing.data;
  const [editing, setEditing] = useState(false);
  const [hourlyRate, setHourlyRate] = useState('');
  const [dailyRate, setDailyRate] = useState('');
  const [overnightRate, setOvernightRate] = useState('');
  const [cancellationFee, setCancellationFee] = useState('');
  const [overstayChargePerHour, setOverstayChargePerHour] = useState('');
  const [minBookingMinutes, setMinBookingMinutes] = useState('');
  const [maxBookingMinutes, setMaxBookingMinutes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function startEdit() {
    setHourlyRate(p?.hourlyRate ?? '');
    setDailyRate(p?.dailyRate ?? '');
    setOvernightRate(p?.overnightRate ?? '');
    setCancellationFee(p?.cancellationFee ?? '0');
    setOverstayChargePerHour(p?.overstayChargePerHour ?? '0');
    setMinBookingMinutes(p ? String(p.minBookingMinutes) : '');
    setMaxBookingMinutes(p ? String(p.maxBookingMinutes) : '');
    setError(null);
    setEditing(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const input: PricingInput = {
      hourlyRate: Number(hourlyRate),
      overstayChargePerHour: Number(overstayChargePerHour || 0),
      dailyRate: dailyRate.trim() ? Number(dailyRate) : undefined,
      overnightRate: overnightRate.trim() ? Number(overnightRate) : undefined,
      cancellationFee: cancellationFee.trim() ? Number(cancellationFee) : undefined,
      minBookingMinutes: minBookingMinutes.trim() ? Number(minBookingMinutes) : undefined,
      maxBookingMinutes: maxBookingMinutes.trim() ? Number(maxBookingMinutes) : undefined,
    };
    if (!Number.isFinite(input.hourlyRate) || input.hourlyRate <= 0) { setError('Hourly rate must be a positive number.'); return; }
    setSubmitting(true);
    try {
      if (canChangePrices) {
        await upsertFacilityPricing(facility.id, input);
        setNotice('Pricing updated.');
      } else {
        await createPriceChangeRequest(facility.id, input, 'Submitted from facility detail page');
        setNotice('Price change request submitted for admin approval (Rule #4).');
        priceChangeRequests.reload();
      }
      setEditing(false);
      pricing.reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save pricing');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SectionCard
      title="Approved Pricing"
      icon={DollarSign}
      action={!editing && <button onClick={startEdit} className="text-xs font-bold text-indigo-600 hover:underline">{canChangePrices ? 'Edit Pricing' : 'Request Price Change'}</button>}
    >
      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-2 rounded-lg">{notice}</div>}
      {!canChangePrices && (
        <p className="text-[11px] text-slate-400 -mt-2">Per CLAUDE.md Rule #4, only SUPER_ADMIN/FINANCE_ADMIN can change approved prices directly - your changes are submitted as a request for admin approval instead.</p>
      )}
      {editing ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-2 rounded-lg">{error}</div>}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div><FieldLabel required>Hourly Rate (ETB)</FieldLabel><input required type="number" step="0.01" min="0" className={inputClass} value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} /></div>
            <div><FieldLabel>Daily Rate (ETB)</FieldLabel><input type="number" step="0.01" min="0" className={inputClass} value={dailyRate} onChange={(e) => setDailyRate(e.target.value)} placeholder="Falls back to hourly" /></div>
            <div><FieldLabel>Overnight Rate (ETB)</FieldLabel><input type="number" step="0.01" min="0" className={inputClass} value={overnightRate} onChange={(e) => setOvernightRate(e.target.value)} placeholder="Falls back to hourly" /></div>
            <div><FieldLabel>Overstay (ETB/hr)</FieldLabel><input type="number" step="0.01" min="0" className={inputClass} value={overstayChargePerHour} onChange={(e) => setOverstayChargePerHour(e.target.value)} /></div>
            <div><FieldLabel>Cancellation Fee (ETB)</FieldLabel><input type="number" step="0.01" min="0" className={inputClass} value={cancellationFee} onChange={(e) => setCancellationFee(e.target.value)} /></div>
            <div><FieldLabel>Min Booking (min)</FieldLabel><input type="number" min="1" step="1" className={inputClass} value={minBookingMinutes} onChange={(e) => setMinBookingMinutes(e.target.value)} /></div>
            <div><FieldLabel>Max Booking (min)</FieldLabel><input type="number" min="1" step="1" className={inputClass} value={maxBookingMinutes} onChange={(e) => setMaxBookingMinutes(e.target.value)} /></div>
          </div>
          <div className="flex gap-2">
            <button disabled={submitting} className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold">{submitting ? 'Saving…' : canChangePrices ? 'Save Pricing' : 'Submit Request'}</button>
            <button type="button" onClick={() => setEditing(false)} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold">Cancel</button>
          </div>
        </form>
      ) : pricing.loading ? <LoadingState /> : pricing.error ? <ErrorState text={pricing.error} /> : p ? (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
          <Field label="Hourly Rate" value={`${p.hourlyRate} ETB`} />
          <Field label="Daily Rate" value={p.dailyRate ? `${p.dailyRate} ETB` : 'Falls back to hourly'} />
          <Field label="Overnight Rate" value={p.overnightRate ? `${p.overnightRate} ETB` : 'Falls back to hourly'} />
          <Field label="Booking Duration" value={`${p.minBookingMinutes}–${p.maxBookingMinutes} min`} />
          <Field label="Overstay Charge" value={`${p.overstayChargePerHour} ETB/hr`} />
          <Field label="Cancellation Fee" value={`${p.cancellationFee} ETB`} />
          <Field label="Platform Commission" value={`${(Number(p.platformCommissionRate) * 100).toFixed(1)}%`} />
        </div>
      ) : <EmptyState text="No pricing configured for this facility yet." />}

      {!canChangePrices && (
        <div className="pt-2 border-t border-slate-100">
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Price Change Request History</p>
          {priceChangeRequests.loading ? <LoadingState /> : !priceChangeRequests.data?.length ? <EmptyState text="No price change requests submitted yet." /> : (
            <div className="space-y-1.5">
              {priceChangeRequests.data.map((r) => (
                <div key={r.id} className="flex justify-between items-center text-xs bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                  <span className="text-slate-600">{new Date(r.createdAt).toLocaleDateString()} · Hourly {r.requestedChanges.hourlyRate} ETB</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${r.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : r.status === 'REJECTED' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>{r.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </SectionCard>
  );
}

function CapacityEditor({ facility, canEdit, onChanged }: { facility: Facility; canEdit: boolean; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [total, setTotal] = useState(String(facility.totalCapacity));
  const [reservable, setReservable] = useState(String(facility.reservableCapacity));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const totalNum = Number(total);
    const reservableNum = Number(reservable);
    if (!Number.isInteger(totalNum) || totalNum <= 0) { setError('Total capacity must be a positive whole number.'); return; }
    if (!Number.isInteger(reservableNum) || reservableNum < 0 || reservableNum > totalNum) { setError('Reservable capacity must be between 0 and total capacity.'); return; }
    setSubmitting(true);
    try {
      await updateFacility(facility.id, { totalCapacity: totalNum, reservableCapacity: reservableNum, walkinCapacity: totalNum - reservableNum });
      setEditing(false);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update capacity');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SectionCard title="Capacity Settings" icon={Layers} action={canEdit && !editing && <button onClick={() => { setTotal(String(facility.totalCapacity)); setReservable(String(facility.reservableCapacity)); setEditing(true); }} className="text-xs font-bold text-indigo-600 hover:underline">Adjust Capacity</button>}>
      {editing ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-2 rounded-lg">{error}</div>}
          <div className="grid grid-cols-3 gap-3">
            <div><FieldLabel required>Total Capacity</FieldLabel><input required type="number" min="1" step="1" className={inputClass} value={total} onChange={(e) => setTotal(e.target.value)} /></div>
            <div><FieldLabel required>Reservable</FieldLabel><input required type="number" min="0" step="1" className={inputClass} value={reservable} onChange={(e) => setReservable(e.target.value)} /></div>
            <div><FieldLabel>Walk-in</FieldLabel><input readOnly className={`${inputClass} bg-slate-100 text-slate-500`} value={Number.isFinite(Number(total)) && Number.isFinite(Number(reservable)) ? String(Number(total) - Number(reservable)) : '—'} /></div>
          </div>
          <div className="flex gap-2">
            <button disabled={submitting} className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold">{submitting ? 'Saving…' : 'Save Capacity'}</button>
            <button type="button" onClick={() => setEditing(false)} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold">Cancel</button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-3 gap-3 text-center">
          <StatTile value={String(facility.totalCapacity)} label="Total Capacity" />
          <StatTile value={String(facility.reservableCapacity)} label="Reservable Capacity" />
          <StatTile value={String(facility.walkinCapacity)} label="Walk-in Capacity" />
        </div>
      )}
    </SectionCard>
  );
}

function OverrideControls({ facility, canEdit, onChanged }: { facility: Facility; canEdit: boolean; onChanged: () => void }) {
  const [busy, setBusy] = useState<OperationalStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSet(status: OperationalStatus) {
    if (status === facility.operationalStatus) return;
    if (!confirm(`Set this facility's status to ${status}?`)) return;
    setBusy(status);
    setError(null);
    try {
      await updateOperationalStatus(facility.id, status);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update status');
    } finally {
      setBusy(null);
    }
  }

  const options: { status: OperationalStatus; label: string; icon: React.ElementType; color: string }[] = [
    { status: 'ACTIVE', label: 'Mark Active', icon: CheckCircle2, color: 'bg-emerald-600 hover:bg-emerald-700' },
    { status: 'FULL', label: 'Mark as Full', icon: PauseCircle, color: 'bg-sky-600 hover:bg-sky-700' },
    { status: 'CLOSED', label: 'Close Facility', icon: Ban, color: 'bg-rose-600 hover:bg-rose-700' },
    { status: 'MAINTENANCE', label: 'Set to Maintenance', icon: Wrench, color: 'bg-orange-600 hover:bg-orange-700' },
  ];

  if (!canEdit) return null;

  return (
    <SectionCard title="Override Controls" icon={Power}>
      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-2 rounded-lg">{error}</div>}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.status}
            disabled={busy !== null || o.status === facility.operationalStatus}
            onClick={() => handleSet(o.status)}
            className={`flex items-center gap-1.5 px-3 py-2 text-white rounded-lg text-xs font-semibold disabled:opacity-40 ${o.color}`}
          >
            {busy === o.status ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <o.icon className="w-3.5 h-3.5" />} {o.label}
          </button>
        ))}
      </div>
    </SectionCard>
  );
}

function MaintenanceLogSection({ facility, maintenanceLogs }: { facility: Facility; maintenanceLogs: Loadable<MaintenanceLog[]> & { reload: () => void } }) {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createMaintenanceLog(facility.id, title, description || undefined);
      setTitle('');
      setDescription('');
      setShowAdd(false);
      maintenanceLogs.reload();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to log issue');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async (logId: string) => {
    const notes = prompt('Resolution notes:');
    if (!notes) return;
    try {
      await resolveMaintenanceLog(logId, notes);
      maintenanceLogs.reload();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to resolve');
    }
  };

  return (
    <SectionCard title="Maintenance Logs" icon={Wrench} action={<button onClick={() => setShowAdd((v) => !v)} className="text-xs font-semibold text-indigo-600 hover:underline">+ Report Issue</button>}>
      {showAdd && (
        <form onSubmit={handleAdd} className="space-y-2 bg-slate-50 border border-slate-100 rounded-lg p-3">
          <input required placeholder="Issue title (e.g. Generator failure)" className="w-full border rounded-lg p-2 text-xs" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea placeholder="Description (optional)" className="w-full border rounded-lg p-2 text-xs" value={description} onChange={(e) => setDescription(e.target.value)} />
          <button disabled={submitting} type="submit" className="bg-slate-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">{submitting ? 'Saving…' : 'Save'}</button>
        </form>
      )}
      {maintenanceLogs.loading ? <LoadingState /> : maintenanceLogs.error ? <ErrorState text={maintenanceLogs.error} /> : !maintenanceLogs.data?.length ? (
        <EmptyState text="No maintenance issues reported for this facility." />
      ) : (
        <div className="space-y-1.5">
          {maintenanceLogs.data.map((log) => (
            <div key={log.id} className="flex justify-between items-center text-xs bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
              <div>
                <span className="font-semibold text-slate-800">{log.title}</span>
                <span className="text-slate-400 ml-2">{new Date(log.createdAt).toLocaleDateString()}</span>
              </div>
              {log.status === 'RESOLVED' ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700">Resolved</span>
              ) : (
                <button onClick={() => handleResolve(log.id)} className="text-[10px] font-bold uppercase text-amber-700 hover:underline">{log.status} · Resolve</button>
              )}
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Tab 5: Bookings & Sessions
// ---------------------------------------------------------------------------
function BookingsSessionsTab({ bookings, sessions }: { bookings: Loadable<{ bookings: Booking[] }>; sessions: Loadable<ParkingSession[]> }) {
  const [search, setSearch] = useState('');
  const list = bookings.data?.bookings ?? [];
  const todayStr = new Date().toDateString();
  const todaysBookings = list.filter((b) => new Date(b.startTime).toDateString() === todayStr);
  const activeSessions = (sessions.data ?? []).filter((s) => s.status === 'ACTIVE');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((b) => b.bookingNumber.toLowerCase().includes(q) || b.driver?.name?.toLowerCase().includes(q) || b.vehicle?.plateNumber?.toLowerCase().includes(q));
  }, [list, search]);

  return (
    <div className="space-y-6">
      <SectionCard title={`Today's Bookings (${todaysBookings.length})`} icon={Calendar}>
        {bookings.loading ? <LoadingState /> : bookings.error ? <ErrorState text={bookings.error} /> : todaysBookings.length === 0 ? (
          <EmptyState text="No bookings scheduled for today at this facility." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr><th className="py-2 pr-4">Booking</th><th className="py-2 pr-4">Driver</th><th className="py-2 pr-4">Time</th><th className="py-2 pr-4">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {todaysBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2 pr-4 font-mono text-slate-600">{b.bookingNumber}</td>
                    <td className="py-2 pr-4 text-slate-700">{b.driver?.name ?? '—'}</td>
                    <td className="py-2 pr-4 text-slate-500">{new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="py-2 pr-4"><BookingStatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard title={`Active Sessions (${activeSessions.length})`} icon={Car}>
        {sessions.loading ? <LoadingState /> : activeSessions.length === 0 ? (
          <EmptyState text="No vehicles currently parked inside this facility." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr><th className="py-2 pr-4">Plate</th><th className="py-2 pr-4">Entry Time</th><th className="py-2 pr-4">Expected Departure</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeSessions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 pr-4 font-mono text-slate-700">{s.plateNumber}</td>
                    <td className="py-2 pr-4 text-slate-600">{new Date(s.entryTime).toLocaleString()}</td>
                    <td className="py-2 pr-4 text-slate-500">{s.booking ? 'Per booking end time' : 'Walk-in - no fixed departure'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard title={`Booking History (${filtered.length})`} icon={Search}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by booking number, driver name, or plate…"
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
        />
        {bookings.loading ? <LoadingState /> : bookings.error ? <ErrorState text={bookings.error} /> : filtered.length === 0 ? (
          <EmptyState text="No bookings match." />
        ) : (
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr><th className="py-2 pr-4">Booking</th><th className="py-2 pr-4">Driver</th><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Duration</th><th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.slice(0, 100).map((b) => (
                  <tr key={b.id}>
                    <td className="py-2 pr-4 font-mono text-slate-600">{b.bookingNumber}</td>
                    <td className="py-2 pr-4 text-slate-700">{b.driver?.name ?? '—'}</td>
                    <td className="py-2 pr-4 text-slate-500">{new Date(b.startTime).toLocaleDateString()}</td>
                    <td className="py-2 pr-4 text-slate-500">{Math.round(b.durationMinutes / 60)}h {b.durationMinutes % 60}m</td>
                    <td className="py-2 pr-4 font-semibold text-slate-800">{b.total} ETB</td>
                    <td className="py-2 pr-4"><BookingStatusBadge status={b.status} /></td>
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

function BookingStatusBadge({ status }: { status: string }) {
  const color =
    status === 'COMPLETED' || status === 'CHECKED_IN' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : status === 'CONFIRMED' ? 'bg-blue-50 text-blue-700 border-blue-200'
    : status === 'CANCELLED' || status === 'NO_SHOW' ? 'bg-rose-50 text-rose-700 border-rose-200'
    : 'bg-slate-100 text-slate-600 border-slate-200';
  return <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${color}`}>{status.replace('_', ' ')}</span>;
}

// ---------------------------------------------------------------------------
// Tab 6: Financials & Analytics
// ---------------------------------------------------------------------------
function FinancialsAnalyticsTab({ facilityId, revenue, cashDigital, settlement, busyPeriods, rates, sessions }: {
  facilityId: string;
  revenue: Loadable<BookingsRevenueRow[]>;
  cashDigital: Loadable<CashDigitalSplitRow[]>;
  settlement: Loadable<FacilitySettlement>;
  busyPeriods: Loadable<FacilityBusyPeriods>;
  rates: Loadable<RatesRow[]>;
  sessions: Loadable<ParkingSession[]>;
}) {
  const rows = revenue.data ?? [];
  const todayStr = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);

  const todayRevenue = rows.filter((r) => r.date === todayStr).reduce((s, r) => s + r.revenueGross, 0);
  const weekRevenue = rows.filter((r) => new Date(r.date) >= weekAgo).reduce((s, r) => s + r.revenueGross, 0);
  const monthRevenue = rows.filter((r) => new Date(r.date) >= monthStart).reduce((s, r) => s + r.revenueGross, 0);
  const cash = rows.reduce((s, r) => s + r.revenueCash, 0);
  const digital = rows.reduce((s, r) => s + r.revenueDigital, 0);

  const closedSessions = (sessions.data ?? []).filter((s) => s.status === 'CLOSED' && s.exitTime);
  const avgDurationMin = closedSessions.length > 0
    ? closedSessions.reduce((sum, s) => sum + (new Date(s.exitTime!).getTime() - new Date(s.entryTime).getTime()) / 60000, 0) / closedSessions.length
    : null;
  const r = rates.data?.[0];

  return (
    <div className="space-y-6">
      <SectionCard
        title="Revenue (Last 30 Days)"
        icon={DollarSign}
        action={<button onClick={() => downloadReportCsv('bookings-revenue', { facilityId })} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700"><Download className="w-3.5 h-3.5" /> Export CSV</button>}
      >
        <p className="text-[11px] text-slate-400 -mt-2">Revenue figures read from the nightly facility-stats snapshot, which reflects data through yesterday by default - today&apos;s figure may read 0 until that job (or a manual backfill) has run for today.</p>
        {revenue.loading ? <LoadingState /> : revenue.error ? <ErrorState text={revenue.error} /> : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatTile value={`${todayRevenue.toFixed(0)} ETB`} label="Today" />
              <StatTile value={`${weekRevenue.toFixed(0)} ETB`} label="This Week" />
              <StatTile value={`${monthRevenue.toFixed(0)} ETB`} label="This Month" />
              <StatTile value={`${rows.reduce((s, x) => s + x.revenueGross, 0).toFixed(0)} ETB`} label="Last 30 Days" />
            </div>
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3">
              <StatTile value={`${cash.toFixed(0)} ETB`} label="Cash" />
              <StatTile value={`${digital.toFixed(0)} ETB`} label="Digital" />
            </div>
          </>
        )}
      </SectionCard>

      <SectionCard title="Operator Earnings (This Period, Unsettled)" icon={Building2}>
        {settlement.loading ? <LoadingState /> : settlement.error ? <ErrorState text={settlement.error} /> : settlement.data?.currentPeriodEarnings?.[0] ? (
          <div className="grid grid-cols-3 gap-3">
            <StatTile value={`${settlement.data.currentPeriodEarnings[0].grossAmount.toLocaleString()} ETB`} label="Gross Revenue" />
            <StatTile value={`${settlement.data.currentPeriodEarnings[0].commissionAmount.toLocaleString()} ETB`} label="Platform Commission" />
            <StatTile value={`${settlement.data.currentPeriodEarnings[0].netPayable.toLocaleString()} ETB`} label="Operator Net" />
          </div>
        ) : <EmptyState text="No earnings recorded yet this period." />}
        <div className="pt-2 border-t border-slate-100">
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Settlement History <span className="normal-case font-normal text-slate-400">(company-wide, not facility-specific)</span></p>
          {settlement.loading ? <LoadingState /> : !settlement.data?.settlements.length ? (
            <EmptyState text="No settlements recorded yet for this operator." />
          ) : (
            <div className="space-y-1.5">
              {settlement.data.settlements.map((s) => (
                <div key={s.id} className="flex justify-between items-center text-xs bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                  <span className="text-slate-600">{new Date(s.periodStart).toLocaleDateString()} – {new Date(s.periodEnd).toLocaleDateString()}</span>
                  <span className="font-semibold text-slate-800">{s.netPayable} ETB</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${s.status === 'SETTLED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{s.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionCard>

      <SectionCard title="Key Metrics" icon={TrendingUp}>
        {rates.loading ? <LoadingState /> : rates.error ? <ErrorState text={rates.error} /> : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatTile value={r ? `${(r.cancellationRate * 100).toFixed(1)}%` : '—'} label="Cancellation Rate" />
            <StatTile value={r ? `${(r.noShowRate * 100).toFixed(1)}%` : '—'} label="No-Show Rate" />
            <StatTile value={r ? `${(r.refundRate * 100).toFixed(1)}%` : '—'} label="Refund Rate" />
            <StatTile value={avgDurationMin != null ? `${Math.round(avgDurationMin)} min` : 'No data yet'} label="Avg Parking Duration" hint="Computed from actual check-in/check-out times, not booked duration" />
          </div>
        )}
      </SectionCard>

      <SectionCard title="Historical Busy Periods" icon={Clock}>
        <p className="text-[11px] text-slate-400 -mt-2">90-day pattern by hour-of-day - a historical heuristic, not a forecast.</p>
        {busyPeriods.loading ? <LoadingState /> : busyPeriods.error ? <ErrorState text={busyPeriods.error} /> : !busyPeriods.data?.byHour.length ? (
          <EmptyState text="Not enough booking history yet to show a pattern." />
        ) : (
          <div className="flex items-end gap-1 h-16">
            {busyPeriods.data.byHour.map((h) => (
              <div key={h.hour} className="flex-1 flex flex-col items-center gap-0.5" title={`${h.hour}:00 - ${h.avgBookingsPerDay} avg bookings/day`}>
                <div className="w-full bg-indigo-400 rounded-t" style={{ height: `${Math.max(4, Math.min(100, h.avgBookingsPerDay * 20))}%` }} />
                <span className="text-[8px] text-slate-400">{h.hour}</span>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 7: Incidents & Disputes
// ---------------------------------------------------------------------------
function IncidentsDisputesSection({ incidents, reviews }: { incidents: Loadable<{ incidents: Incident[] }>; reviews: Loadable<ListFacilityReviewsResult> }) {
  const list = incidents.data?.incidents ?? [];
  const open = list.filter((i) => i.status !== 'RESOLVED');
  const resolved = list.filter((i) => i.status === 'RESOLVED');

  return (
    <div className="space-y-6">
      <SectionCard title={`Open Incidents (${open.length})`} icon={AlertTriangle}>
        {incidents.loading ? <LoadingState /> : incidents.error ? <ErrorState text={incidents.error} /> : open.length === 0 ? (
          <EmptyState text="No open incidents at this facility." />
        ) : (
          <div className="space-y-1.5">
            {open.map((i) => (
              <div key={i.id} className="flex justify-between items-center text-xs bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">
                <div>
                  <span className="font-semibold text-rose-800">{i.type.replace(/_/g, ' ')}</span>
                  <p className="text-rose-600 mt-0.5">{i.notes}</p>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase border bg-rose-100 text-rose-700 border-rose-200 whitespace-nowrap ml-2">{i.status}</span>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title={`Incident History (${resolved.length})`} icon={CheckCircle2}>
        {incidents.loading ? <LoadingState /> : resolved.length === 0 ? (
          <EmptyState text="No resolved incidents on record for this facility." />
        ) : (
          <div className="space-y-1.5">
            {resolved.map((i) => (
              <div key={i.id} className="flex justify-between items-center text-xs bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                <div>
                  <span className="font-semibold text-slate-700">{i.type.replace(/_/g, ' ')}</span>
                  {i.resolutionNotes && <p className="text-slate-500 mt-0.5">{i.resolutionNotes}</p>}
                </div>
                <span className="text-slate-400 whitespace-nowrap ml-2">{i.resolvedAt ? new Date(i.resolvedAt).toLocaleDateString() : '—'}</span>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Customer Feedback" icon={Star}>
        {reviews.loading ? <LoadingState /> : reviews.error ? <ErrorState text={reviews.error} /> : !reviews.data?.reviews.length ? (
          <EmptyState text="No reviews yet." />
        ) : (
          <>
            <p className="text-sm font-semibold text-slate-800 mb-2">Average: {reviews.data.averageRating?.toFixed(1) ?? '—'} / 5 ({reviews.data.total} reviews)</p>
            <div className="space-y-1.5">
              {reviews.data.reviews.slice(0, 5).map((r) => (
                <div key={r.id} className="text-xs bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                  <span className="font-semibold text-slate-800">{r.rating}★</span> {r.comment && <span className="text-slate-600">— {r.comment}</span>}
                </div>
              ))}
            </div>
          </>
        )}
      </SectionCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 8: Phase 2 Features
// ---------------------------------------------------------------------------
function Phase2Tab({ facilityId, spaces, onManageSpaces }: { facilityId: string; spaces: Loadable<ParkingSpace[]>; onManageSpaces: () => void }) {
  const byZone = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of spaces.data ?? []) {
      const key = [s.zone, s.floor].filter(Boolean).join(' · ') || 'Unassigned';
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return [...map.entries()];
  }, [spaces.data]);
  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of spaces.data ?? []) map.set(s.category, (map.get(s.category) ?? 0) + 1);
    return [...map.entries()];
  }, [spaces.data]);

  return (
    <div className="space-y-6">
      <div className="bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs p-3 rounded-xl">
        These are Phase 2 / Advanced features per CLAUDE.md's build-priority list - shown here for visibility, not all are fully built yet.
      </div>

      <SectionCard title="Zones & Floors" icon={Grid3x3} action={<button onClick={onManageSpaces} className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1">Manage Spaces <ChevronRight className="w-3 h-3" /></button>}>
        {spaces.loading ? <LoadingState /> : !spaces.data?.length ? (
          <EmptyState text="No individual parking spaces configured for this facility yet - zones/floors are derived from configured spaces." />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {byZone.map(([zone, count]) => (
              <div key={zone} className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-center">
                <p className="text-lg font-extrabold text-slate-900">{count}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase">{zone}</p>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Individual Space Management" icon={LayoutGrid} action={<button onClick={onManageSpaces} className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1">Open Grid View <ChevronRight className="w-3 h-3" /></button>}>
        {spaces.loading ? <LoadingState /> : !spaces.data?.length ? (
          <EmptyState text="No individual parking bays configured yet." />
        ) : (
          <div className="flex flex-wrap gap-2">
            {byCategory.map(([cat, count]) => (
              <span key={cat} className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">{cat.replace('_', ' ')}: {count}</span>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Sensor / Camera Integration" icon={Wifi}>
        <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 text-slate-600 text-xs px-3 py-2 rounded-lg w-fit">
          <Wifi className="w-3.5 h-3.5" /> NOT_CONNECTED
        </div>
        <p className="text-[11px] text-slate-400">No IoT occupancy sensors or ANPR (automatic plate recognition) cameras are integrated with this platform yet - explicitly deferred past MVP per CLAUDE.md. Individual space status is updated manually today.</p>
      </SectionCard>

      <SectionCard title="Temporary Closures (Scheduled)" icon={CalendarClock}>
        <EmptyState text="Scheduling a future closure window (e.g. for a private event) isn't available yet - Maintenance Logs and the Change Status action only support marking a facility offline immediately, not for a future date range." />
      </SectionCard>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Map modal - a lightweight OpenStreetMap embed (no API key / new npm dependency
// needed) rather than a fully interactive map library.
// ---------------------------------------------------------------------------
function MapModal({ facility, onClose }: { facility: Facility; onClose: () => void }) {
  const { latitude, longitude } = facility;
  const delta = 0.004;
  const bbox = `${longitude - delta},${latitude - delta},${longitude + delta},${latitude + delta}`;
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;
  const externalUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between p-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2"><MapIcon className="w-4 h-4 text-emerald-600" /> {facility.name}</h2>
          <div className="flex items-center gap-2">
            <a href={externalUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"><ExternalLink className="w-3.5 h-3.5" /> Open in Google Maps</a>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="flex-1 min-h-[400px]">
          <iframe title={`Map of ${facility.name}`} src={embedUrl} className="w-full h-full border-0" style={{ minHeight: 400 }} />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Edit Details modal
// ---------------------------------------------------------------------------
function parseOperatingHours(raw: Record<string, unknown> | null): Record<DayKey, DayConfig> {
  const result = defaultOperatingHours();
  if (!raw) return result;
  for (const day of Object.keys(result) as DayKey[]) {
    const v = raw[day];
    if (v === '24h') result[day] = { mode: '24h', open: '08:00', close: '20:00' };
    else if (v === 'closed') result[day] = { mode: 'closed', open: '08:00', close: '20:00' };
    else if (v && typeof v === 'object') result[day] = { mode: 'custom', open: (v as any).open ?? '08:00', close: (v as any).close ?? '20:00' };
  }
  return result;
}

function EditFacilityModal({ facility, onClose, onSaved }: { facility: Facility; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(facility.name);
  const [description, setDescription] = useState(facility.description ?? '');
  const [address, setAddress] = useState(facility.address);
  const [city, setCity] = useState(facility.city);
  const [latitude, setLatitude] = useState(String(facility.latitude));
  const [longitude, setLongitude] = useState(String(facility.longitude));
  const [landmarks, setLandmarks] = useState(facility.landmarks ?? '');
  const [rules, setRules] = useState(facility.rules ?? '');
  const [cancellationPolicy, setCancellationPolicy] = useState(facility.cancellationPolicy ?? '');
  const [supportContact, setSupportContact] = useState(facility.supportContact ?? '');
  const [videoEntranceUrl, setVideoEntranceUrl] = useState(facility.videoEntranceUrl ?? '');
  const [gracePeriodMinutes, setGracePeriodMinutes] = useState(String(facility.gracePeriodMinutes));
  const [vehicleTypes, setVehicleTypes] = useState<string[]>(facility.acceptedVehicleTypes);
  const [isCovered, setIsCovered] = useState(facility.isCovered);
  const [hasSecurityGuard, setHasSecurityGuard] = useState(facility.hasSecurityGuard);
  const [hasCctv, setHasCctv] = useState(facility.hasCctv);
  const [allowsOvernight, setAllowsOvernight] = useState(facility.allowsOvernight);
  const [isAccessible, setIsAccessible] = useState(facility.isAccessible);
  const [operatingHours, setOperatingHours] = useState<Record<DayKey, DayConfig>>(() => parseOperatingHours(facility.operatingHours));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function updateDay(day: DayKey, patch: Partial<DayConfig>) {
    setOperatingHours((prev) => ({ ...prev, [day]: { ...prev[day], ...patch } }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !address.trim() || !city.trim()) { setError('Name, address, and city are required.'); return; }
    if (!isValidLatLng(latitude, longitude)) { setError('Latitude and longitude must be valid coordinates.'); return; }
    const grace = Number(gracePeriodMinutes);
    if (!Number.isInteger(grace) || grace < 15 || grace > 30) { setError('Grace period must be a whole number between 15 and 30 minutes (Rule #5).'); return; }

    setSubmitting(true);
    try {
      await updateFacility(facility.id, {
        name: name.trim(),
        description: description.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        latitude: Number(latitude),
        longitude: Number(longitude),
        landmarks: landmarks.trim() || undefined,
        rules: rules.trim() || undefined,
        cancellationPolicy: cancellationPolicy.trim() || undefined,
        supportContact: supportContact.trim() || undefined,
        videoEntranceUrl: videoEntranceUrl.trim() || undefined,
        acceptedVehicleTypes: vehicleTypes,
        isCovered,
        hasSecurityGuard,
        hasCctv,
        allowsOvernight,
        isAccessible,
        operatingHours: buildOperatingHoursPayload(operatingHours),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save facility details');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <h2 className="text-xl font-bold text-slate-900">Edit Facility Details</h2>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-6 text-sm">
          {error && <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3"><AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" /><span>{error}</span></div>}

          <div className="space-y-4">
            <div><FieldLabel required>Facility Name</FieldLabel><input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div><FieldLabel required>Address</FieldLabel><input required className={inputClass} value={address} onChange={(e) => setAddress(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><FieldLabel required>City</FieldLabel><input required className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} /></div>
              <div><FieldLabel required>Grace Period (min)</FieldLabel><input required type="number" min="15" max="30" className={inputClass} value={gracePeriodMinutes} onChange={(e) => setGracePeriodMinutes(e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><FieldLabel required>Latitude</FieldLabel><input required type="number" step="any" className={inputClass} value={latitude} onChange={(e) => setLatitude(e.target.value)} /></div>
              <div><FieldLabel required>Longitude</FieldLabel><input required type="number" step="any" className={inputClass} value={longitude} onChange={(e) => setLongitude(e.target.value)} /></div>
            </div>
            <div><FieldLabel>Description</FieldLabel><textarea rows={2} className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><Clock className="w-4 h-4" /> Operating Hours</h3>
            <OperatingHoursEditor value={operatingHours} onChange={updateDay} />
          </div>

          <div>
            <FieldLabel>Accepted Vehicle Types</FieldLabel>
            <VehicleTypeCheckboxes value={vehicleTypes} onChange={setVehicleTypes} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Rules & Security</h3>
            <div className="flex flex-wrap gap-3 mb-4">
              {[
                { label: 'Covered', v: isCovered, set: setIsCovered },
                { label: 'Security guard', v: hasSecurityGuard, set: setHasSecurityGuard },
                { label: 'CCTV surveillance', v: hasCctv, set: setHasCctv },
                { label: 'Allows overnight', v: allowsOvernight, set: setAllowsOvernight },
                { label: 'Accessible', v: isAccessible, set: setIsAccessible },
              ].map((opt) => (
                <label key={opt.label} className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-slate-100">
                  <input type="checkbox" checked={opt.v} onChange={(e) => opt.set(e.target.checked)} className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                  {opt.label}
                </label>
              ))}
            </div>
            <div className="space-y-4">
              <div><FieldLabel>Nearby Landmarks / Written Directions</FieldLabel><textarea rows={2} className={inputClass} value={landmarks} onChange={(e) => setLandmarks(e.target.value)} /></div>
              <div><FieldLabel>Facility Rules</FieldLabel><textarea rows={2} className={inputClass} value={rules} onChange={(e) => setRules(e.target.value)} placeholder="Restrictions, height limits, overnight policy, other rules" /></div>
              <div><FieldLabel>Cancellation Policy</FieldLabel><textarea rows={2} className={inputClass} value={cancellationPolicy} onChange={(e) => setCancellationPolicy(e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><FieldLabel>Support Contact</FieldLabel><input className={inputClass} value={supportContact} onChange={(e) => setSupportContact(e.target.value)} /></div>
                <div><FieldLabel>Video Entrance URL</FieldLabel><input className={inputClass} value={videoEntranceUrl} onChange={(e) => setVideoEntranceUrl(e.target.value)} /></div>
              </div>
            </div>
          </div>
        </form>
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 shrink-0">
          <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold">Cancel</button>
          <button disabled={submitting} onClick={handleSubmit} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold">{submitting ? 'Saving…' : 'Save Changes'}</button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Change Status modal
// ---------------------------------------------------------------------------
function ChangeStatusModal({ facility, onClose, onChanged }: { facility: Facility; onClose: () => void; onChanged: () => void }) {
  const [status, setStatus] = useState<OperationalStatus>(facility.operationalStatus);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const options: { value: OperationalStatus; label: string }[] = [
    { value: 'ACTIVE', label: 'Active - accepting bookings and walk-ins normally' },
    { value: 'FULL', label: 'Full - temporarily at capacity' },
    { value: 'CLOSED', label: 'Closed - not accepting any traffic' },
    { value: 'MAINTENANCE', label: 'Under Maintenance' },
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await updateOperationalStatus(facility.id, status);
      if (status === 'MAINTENANCE' && reason.trim()) {
        await createMaintenanceLog(facility.id, reason.trim());
      }
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to change status');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-lg">Change Facility Status</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-2 rounded-lg">{error}</div>}
          <div className="space-y-2">
            {options.map((o) => (
              <label key={o.value} className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer text-sm ${status === o.value ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200'}`}>
                <input type="radio" name="status" checked={status === o.value} onChange={() => setStatus(o.value)} />
                {o.label}
              </label>
            ))}
          </div>
          {status === 'MAINTENANCE' && (
            <div>
              <FieldLabel>Reason (recorded as a maintenance log)</FieldLabel>
              <textarea rows={2} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Generator failure, Flooding" />
            </div>
          )}
          <div className="flex gap-2 pt-2">
            <button disabled={submitting} className="flex-1 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold">{submitting ? 'Saving…' : 'Confirm'}</button>
            <button type="button" onClick={onClose} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
