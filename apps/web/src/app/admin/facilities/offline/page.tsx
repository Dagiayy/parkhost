"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle, Wrench, UserX, ShieldAlert, CalendarClock, RefreshCw, MapPin,
  Phone, Mail, Eye, Power, BellRing, X, Loader2, ChevronDown, HelpCircle,
} from 'lucide-react';
import { ApiError } from '@/lib/api';
import {
  Facility, listAdminFacilities, updateOperationalStatus, notifyAffectedCustomers,
  getFacilityActivityLog, FacilityAuditLogEntry,
} from '@/lib/facilities';
import { Company, listCompanies, getCompany } from '@/lib/companies';
import { listFacilityBookings, Booking } from '@/lib/bookings';
import { listMaintenanceLogs, MaintenanceLog } from '@/lib/maintenanceLogs';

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

const GRACE_PERIOD_ALERT_MS = 30 * 60 * 1000;

// Every operational_status_update actor who isn't an Admin Dashboard role is the
// facility's own company staff closing their own place - a real distinction pulled from
// AuditLog.actorRole, not a fabricated category (see facilities.service.ts::updateFacilityStatus).
const ADMIN_DASHBOARD_ROLES = ['SUPER_ADMIN', 'OPS_ADMIN', 'FINANCE_ADMIN', 'SUPPORT_AGENT', 'ONBOARDING_OFFICER', 'REPORTING_ONLY'];

interface StatusChange {
  actorName: string;
  actorRole: string;
  createdAt: string;
  closedByAdmin: boolean;
}

interface OfflineRow {
  facility: Facility;
  company: Company | null;
  impactedBookings: Booking[];
  statusChange: StatusChange | null;
  statusChangeError: string | null;
  reason: string | null;
}

function findLatestStatusChange(logs: FacilityAuditLogEntry[], currentStatus: string): StatusChange | null {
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

export default function OfflineFacilitiesPage() {
  const router = useRouter();
  const facilitiesAll = useLoadable(() => listAdminFacilities().then((r) => r.facilities), []);
  const companiesAll = useLoadable(() => listCompanies().then((r) => r.companies), []);

  const offlineFacilities = useMemo(
    () => (facilitiesAll.data ?? []).filter((f) => f.operationalStatus === 'CLOSED' || f.operationalStatus === 'MAINTENANCE'),
    [facilitiesAll.data],
  );
  const companyById = useMemo(() => new Map((companiesAll.data ?? []).map((c) => [c.id, c])), [companiesAll.data]);

  const [rows, setRows] = useState<OfflineRow[]>([]);
  const [enriching, setEnriching] = useState(true);
  const [enrichError, setEnrichError] = useState<string | null>(null);

  const enrich = useCallback(async () => {
    if (facilitiesAll.loading || companiesAll.loading) return;
    setEnriching(true);
    setEnrichError(null);
    try {
      const uniqueCompanyIds = [...new Set(offlineFacilities.map((f) => f.companyId).filter((id): id is string => !!id))];
      const companyDetails = new Map<string, Company>();
      await Promise.all(
        uniqueCompanyIds.map((id) =>
          getCompany(id).then((r) => companyDetails.set(id, r.company)).catch(() => undefined),
        ),
      );

      const built = await Promise.all(
        offlineFacilities.map(async (facility) => {
          const now = new Date();
          const [bookingsRes, activityLog, maintenanceLogs] = await Promise.all([
            listFacilityBookings(facility.id, 'CONFIRMED').then((r) => r.bookings).catch(() => [] as Booking[]),
            getFacilityActivityLog(facility.id).then((r) => r.logs).catch(() => null),
            facility.operationalStatus === 'MAINTENANCE'
              ? listMaintenanceLogs(facility.id).then((r) => r.logs).catch(() => [] as MaintenanceLog[])
              : Promise.resolve([] as MaintenanceLog[]),
          ]);
          const impactedBookings = bookingsRes.filter((b) => new Date(b.startTime).getTime() >= now.getTime());
          const openMaintenance = maintenanceLogs.find((l) => l.status !== 'RESOLVED');

          const row: OfflineRow = {
            facility,
            company: facility.companyId ? companyDetails.get(facility.companyId) ?? null : null,
            impactedBookings,
            statusChange: activityLog ? findLatestStatusChange(activityLog, facility.operationalStatus) : null,
            statusChangeError: activityLog ? null : 'Audit log not available for your role',
            reason: openMaintenance ? (openMaintenance.description ? `${openMaintenance.title} - ${openMaintenance.description}` : openMaintenance.title) : null,
          };
          return row;
        }),
      );
      setRows(built);
    } catch (err) {
      setEnrichError(err instanceof ApiError ? err.message : 'Failed to load offline-facility details');
    } finally {
      setEnriching(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facilitiesAll.loading, companiesAll.loading, offlineFacilities.map((f) => f.id).join(',')]);

  useEffect(() => { enrich(); }, [enrich]);

  const maintenanceCount = offlineFacilities.filter((f) => f.operationalStatus === 'MAINTENANCE').length;
  const operatorClosedCount = rows.filter((r) => r.facility.operationalStatus === 'CLOSED' && r.statusChange && !r.statusChange.closedByAdmin).length;
  const adminForcedCount = rows.filter((r) => r.facility.operationalStatus === 'CLOSED' && r.statusChange?.closedByAdmin).length;
  const totalImpactedBookings = rows.reduce((s, r) => s + r.impactedBookings.length, 0);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [contactFor, setContactFor] = useState<OfflineRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleForceOnline(facilityId: string) {
    if (!confirm('Force this facility back to Active? Only do this if you have confirmed it is physically open.')) return;
    setBusyId(facilityId);
    try {
      await updateOperationalStatus(facilityId, 'ACTIVE');
      await facilitiesAll.reload();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to force facility online');
    } finally {
      setBusyId(null);
    }
  }

  async function handleNotify(facilityId: string) {
    setBusyId(facilityId);
    try {
      const result = await notifyAffectedCustomers(facilityId);
      setNotice(`Notified ${result.notifiedCount} affected driver${result.notifiedCount === 1 ? '' : 's'}.`);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to notify affected customers');
    } finally {
      setBusyId(null);
    }
  }

  const loading = facilitiesAll.loading || companiesAll.loading || enriching;

  return (
    <div className="max-w-[1500px] mx-auto space-y-6 animate-in fade-in duration-500 pb-16">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Offline Facilities</h1>
          <p className="text-slate-500 mt-1 text-sm">Facilities not currently accepting normal operations - triage and take action before affected drivers arrive.</p>
        </div>
        <button
          onClick={() => { facilitiesAll.reload(); companiesAll.reload(); }}
          className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm p-3 rounded-xl flex items-center justify-between">
          {notice}
          <button onClick={() => setNotice(null)}><X className="w-4 h-4" /></button>
        </div>
      )}
      {(facilitiesAll.error || companiesAll.error || enrichError) && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">{facilitiesAll.error ?? companiesAll.error ?? enrichError}</div>
      )}

      {/* Top Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <SummaryCard label="Total Offline / Closed" value={String(offlineFacilities.length)} icon={AlertTriangle} color="text-rose-600 bg-rose-50" loading={facilitiesAll.loading} />
        <SummaryCard label="System / Technical Offline" value="Not Tracked" icon={HelpCircle} color="text-slate-500 bg-slate-100" hint="No facility-level connectivity/heartbeat monitoring exists in this system yet - every offline status here is a manual human action, never an automatic outage detection." />
        <SummaryCard label="Under Maintenance" value={String(maintenanceCount)} icon={Wrench} color="text-orange-600 bg-orange-50" loading={loading} />
        <SummaryCard label="Operator Closed" value={String(operatorClosedCount)} icon={UserX} color="text-amber-600 bg-amber-50" loading={loading} hint="Closed by the facility's own company staff, derived from the audit log's recorded actor role." />
        <SummaryCard label="Impacted Upcoming Bookings" value={String(totalImpactedBookings)} icon={CalendarClock} color="text-rose-700 bg-rose-50" loading={loading} critical />
      </div>
      {adminForcedCount > 0 && (
        <p className="text-xs text-slate-400">{adminForcedCount} of the closed facilities above were force-closed by an admin dashboard user rather than the operator - see the Offline Status column.</p>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 uppercase font-bold border-b border-slate-100 bg-slate-50">
              <tr>
                <th className="px-4 py-3">Facility Details</th>
                <th className="px-4 py-3">Assigned Operator</th>
                <th className="px-4 py-3">Offline Status</th>
                <th className="px-4 py-3">Reason for Offline</th>
                <th className="px-4 py-3">Time Gone Offline</th>
                <th className="px-4 py-3">Impacted Bookings</th>
                <th className="px-4 py-3">Last System Sync</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-10 text-slate-400">Loading offline facilities…</td></tr>
              ) : offlineFacilities.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-10 text-slate-400">No facilities are currently closed or under maintenance.</td></tr>
              ) : (
                rows.map((row) => {
                  const soonest = row.impactedBookings.reduce<number | null>((min, b) => {
                    const t = new Date(b.startTime).getTime();
                    return min === null || t < min ? t : min;
                  }, null);
                  const urgent = soonest !== null && soonest - Date.now() <= GRACE_PERIOD_ALERT_MS;
                  return (
                    <tr key={row.facility.id} className={urgent ? 'bg-red-50' : 'hover:bg-slate-50'}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{row.facility.name}</p>
                        <p className="text-slate-500 flex items-center gap-1"><MapPin className="w-3 h-3" /> {row.facility.address}, {row.facility.city}</p>
                        <p className="font-mono text-slate-400">{row.facility.latitude.toFixed(4)}, {row.facility.longitude.toFixed(4)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{row.company?.name ?? '—'}</p>
                        <p className="text-slate-500">{row.company?.owner?.name ?? 'No contact on file'}</p>
                      </td>
                      <td className="px-4 py-3"><OfflineStatusBadge facility={row.facility} statusChange={row.statusChange} /></td>
                      <td className="px-4 py-3 max-w-[220px]">
                        {row.reason ? <span className="text-slate-700">{row.reason}</span> : <span className="text-slate-400 italic">Not recorded</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {row.statusChange ? new Date(row.statusChange.createdAt).toLocaleString() : row.statusChangeError ? <span className="italic text-slate-400">{row.statusChangeError}</span> : <span className="italic text-slate-400">Unknown</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-bold ${urgent ? 'text-red-700' : row.impactedBookings.length > 0 ? 'text-amber-700' : 'text-slate-500'}`}>{row.impactedBookings.length}</span>
                        {urgent && <span className="ml-1.5 px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-bold uppercase">Within grace period</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-400 italic">Not tracked</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button onClick={() => router.push(`/admin/facilities/${row.facility.id}`)} className="text-emerald-600 hover:text-emerald-700 font-semibold inline-flex items-center gap-1"><Eye className="w-3 h-3" /> View</button>
                        <button disabled={busyId === row.facility.id} onClick={() => handleForceOnline(row.facility.id)} className="text-indigo-600 hover:text-indigo-700 font-semibold disabled:opacity-50 inline-flex items-center gap-1"><Power className="w-3 h-3" /> Force Online</button>
                        <button onClick={() => setContactFor(row)} className="text-slate-500 hover:text-slate-700 font-semibold inline-flex items-center gap-1"><Phone className="w-3 h-3" /> Contact</button>
                        <button disabled={busyId === row.facility.id || row.impactedBookings.length === 0} onClick={() => handleNotify(row.facility.id)} className="text-amber-600 hover:text-amber-700 font-semibold disabled:opacity-40 inline-flex items-center gap-1">
                          {busyId === row.facility.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <BellRing className="w-3 h-3" />} Notify
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {contactFor && <ContactOperatorModal row={contactFor} onClose={() => setContactFor(null)} />}
    </div>
  );
}

function SummaryCard({ label, value, icon: Icon, color, loading, hint, critical }: {
  label: string; value: string; icon: React.ElementType; color: string; loading?: boolean; hint?: string; critical?: boolean;
}) {
  return (
    <div className={`bg-white rounded-xl border shadow-sm p-4 flex flex-col gap-2 ${critical ? 'border-rose-300' : 'border-slate-200'}`} title={hint}>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-base font-extrabold text-slate-900 font-mono leading-tight">{loading ? '…' : value}</p>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mt-0.5 flex items-center gap-1">{label}{hint && <HelpCircle className="w-3 h-3 text-slate-300" />}</p>
      </div>
    </div>
  );
}

function OfflineStatusBadge({ facility, statusChange }: { facility: Facility; statusChange: StatusChange | null }) {
  if (facility.operationalStatus === 'MAINTENANCE') {
    return <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold uppercase border bg-orange-50 text-orange-700 border-orange-200"><Wrench className="w-3 h-3" /> Under Maintenance</span>;
  }
  if (statusChange?.closedByAdmin) {
    return <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold uppercase border bg-red-50 text-red-700 border-red-200"><ShieldAlert className="w-3 h-3" /> Force-Closed by Admin</span>;
  }
  if (statusChange) {
    return <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold uppercase border bg-yellow-50 text-yellow-700 border-yellow-200"><UserX className="w-3 h-3" /> Closed by Operator</span>;
  }
  return <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold uppercase border bg-slate-100 text-slate-600 border-slate-200"><ChevronDown className="w-3 h-3" /> Closed (reason unknown)</span>;
}

function ContactOperatorModal({ row, onClose }: { row: OfflineRow; onClose: () => void }) {
  const owner = row.company?.owner;
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-lg">Contact Operator</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <p className="font-bold text-slate-900">{row.company?.name ?? 'Unknown operator'}</p>
          <p className="text-slate-500">{owner?.name ?? 'No contact on file for this operator.'}</p>
          {owner?.phone ? (
            <a href={`tel:${owner.phone}`} className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold"><Phone className="w-4 h-4" /> Call {owner.phone}</a>
          ) : (
            <p className="text-xs text-slate-400 italic">No phone number on file.</p>
          )}
          {owner?.email && (
            <a href={`mailto:${owner.email}`} className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold"><Mail className="w-4 h-4" /> Email {owner.email}</a>
          )}
        </div>
      </div>
    </div>
  );
}
