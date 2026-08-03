"use client";

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, MapPin, Clock, Car, ShieldCheck, Camera, Moon, Accessibility, Umbrella,
  DollarSign, Users, Calendar, AlertTriangle, Star, Wrench, Image as ImageIcon,
  Video, Phone, RefreshCw, ChevronRight, LayoutGrid, Mail, Building2, Power, BellRing,
  RefreshCcw, ShieldAlert, UserX, Loader2, X,
} from 'lucide-react';
import { Facility, getFacility, getFacilityCapacity, updateOperationalStatus, notifyAffectedCustomers, getFacilityActivityLog, FacilityAuditLogEntry } from '@/lib/facilities';
import { FacilityPricing, getFacilityPricing } from '@/lib/pricing';
import { getBookingsRevenueReport, getCashDigitalSplitReport, BookingsRevenueRow, CashDigitalSplitRow } from '@/lib/reports';
import { getFacilityAttendants, getFacilitySettlement, getFacilityUpcomingArrivals, getFacilityBusyPeriods, FacilityAttendant, FacilitySettlement, UpcomingArrival, FacilityBusyPeriods } from '@/lib/adminFacilities';
import { listFacilityShifts, FacilityShifts } from '@/lib/shifts';
import { listMaintenanceLogs, createMaintenanceLog, resolveMaintenanceLog, MaintenanceLog } from '@/lib/maintenanceLogs';
import { listFacilityBookings, cancelBooking, Booking } from '@/lib/bookings';
import { listIncidents, fileIncident, Incident } from '@/lib/incidents';
import { listFacilityReviews, Review } from '@/lib/reviews';
import { listParkingSpaces, ParkingSpace } from '@/lib/parkingSpaces';
import { listFacilitySessions, ParkingSession } from '@/lib/sessions';
import { Company, getCompany } from '@/lib/companies';
import { createRefundRequest } from '@/lib/payments';
import { ApiError } from '@/lib/api';

type Loadable<T> = { data: T | null; error: string | null; loading: boolean };

function useLoadable<T>(loader: () => Promise<T>, deps: unknown[]): Loadable<T> & { reload: () => void } {
  const [state, setState] = useState<Loadable<T>>({ data: null, error: null, loading: true });
  const run = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    loader()
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((err) => setState({ data: null, error: err.message ?? 'Failed to load', loading: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { run(); }, [run]);
  return { ...state, reload: run };
}

export default function FacilityDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const facility = useLoadable(() => getFacility(id).then((r) => r.facility), [id]);
  const capacity = useLoadable(() => getFacilityCapacity(id).then((r) => r.capacity), [id]);
  const pricing = useLoadable(() => getFacilityPricing(id).then((r) => r.pricing), [id]);
  const revenue = useLoadable(() => getBookingsRevenueReport({ facilityId: id }), [id]);
  const cashDigital = useLoadable(() => getCashDigitalSplitReport({ facilityId: id }), [id]);
  const attendants = useLoadable(() => getFacilityAttendants(id).then((r) => r.attendants), [id]);
  const settlement = useLoadable(() => getFacilitySettlement(id), [id]);
  const arrivals = useLoadable(() => getFacilityUpcomingArrivals(id).then((r) => r.arrivals), [id]);
  const busyPeriods = useLoadable(() => getFacilityBusyPeriods(id), [id]);
  const shifts = useLoadable(() => listFacilityShifts(id), [id]);
  const maintenanceLogs = useLoadable(() => listMaintenanceLogs(id).then((r) => r.logs), [id]);
  const bookings = useLoadable(() => listFacilityBookings(id), [id]);
  const incidents = useLoadable(() => listIncidents({ facilityId: id, status: undefined }), [id]);
  const reviews = useLoadable(() => listFacilityReviews(id), [id]);
  const spaces = useLoadable(() => listParkingSpaces(id).then((r) => r.spaces), [id]);
  const sessions = useLoadable(() => listFacilitySessions(id).then((r) => r.sessions), [id]);
  const activityLog = useLoadable(() => getFacilityActivityLog(id).then((r) => r.logs), [id]);
  const companyId = facility.data?.companyId ?? null;
  const company = useLoadable(() => (companyId ? getCompany(companyId).then((r) => r.company) : Promise.resolve(null)), [companyId]);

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

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 pb-16">
      <button onClick={() => router.push('/admin/facilities')} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Facilities
      </button>

      <FacilityHeader facility={f} onManageSpaces={() => router.push(`/admin/facilities/${id}/spaces`)} />

      <OperatorContactSection company={company} />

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

      <GeneralInfoSection facility={f} />
      <NavigationSection facility={f} />
      <CapacitySection capacity={capacity} arrivals={arrivals} />
      <FinancialsSection pricing={pricing} revenue={revenue} cashDigital={cashDigital} settlement={settlement} busyPeriods={busyPeriods} />
      <StaffingSection attendants={attendants} shifts={shifts} facility={f} />
      <BookingsDisputesSection bookings={bookings} incidents={incidents} reviews={reviews} />
      <SystemSection facility={f} maintenanceLogs={maintenanceLogs} facilityId={id} spacesCount={spaces.data?.length ?? 0} onManageSpaces={() => router.push(`/admin/facilities/${id}/spaces`)} />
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

function EmptyState({ text }: { text: string }) {
  return <p className="text-xs text-slate-400 py-2">{text}</p>;
}

function ErrorState({ text }: { text: string }) {
  return <p className="text-xs text-rose-500 py-2">{text}</p>;
}

function FacilityHeader({ facility, onManageSpaces }: { facility: Facility; onManageSpaces: () => void }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row justify-between gap-4">
      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-xl font-bold text-slate-900">{facility.name}</h1>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
            facility.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
            facility.status === 'PENDING' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}>{facility.status}</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border bg-slate-50 text-slate-700 border-slate-200">{facility.operationalStatus}</span>
        </div>
        <p className="text-slate-500 text-sm mt-1 flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5" /> {facility.address}, {facility.city}
          <span className="font-mono text-xs text-slate-400 ml-2">({facility.latitude.toFixed(4)}, {facility.longitude.toFixed(4)})</span>
        </p>
      </div>
      <button onClick={onManageSpaces} className="flex items-center gap-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm px-4 py-2 rounded-lg h-fit">
        <LayoutGrid className="w-4 h-4" /> Manage Spaces <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// Same actor-role-based derivation the offline-facilities list page uses - a real
// distinction pulled from AuditLog.actorRole (see
// facilities.service.ts::updateFacilityStatus), not a fabricated category.
const ADMIN_DASHBOARD_ROLES = ['SUPER_ADMIN', 'OPS_ADMIN', 'FINANCE_ADMIN', 'SUPPORT_AGENT', 'ONBOARDING_OFFICER', 'REPORTING_ONLY'];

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

function OperatorContactSection({ company }: { company: Loadable<Company | null> }) {
  const c = company.data;
  return (
    <SectionCard title="Assigned Operator" icon={Building2}>
      {company.loading ? <EmptyState text="Loading operator…" /> : company.error ? <ErrorState text={company.error} /> : !c ? (
        <EmptyState text="This facility has no assigned operator company." />
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex gap-6">
            <Field label="Operator" value={c.name} />
            <Field label="Primary Contact" value={c.owner?.name} />
          </div>
          <div className="flex gap-2">
            {c.owner?.phone && (
              <a href={`tel:${c.owner.phone}`} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold"><Phone className="w-3.5 h-3.5" /> Call</a>
            )}
            {c.owner?.email && (
              <a href={`mailto:${c.owner.email}`} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold"><Mail className="w-3.5 h-3.5" /> Email</a>
            )}
          </div>
        </div>
      )}
    </SectionCard>
  );
}

const GRACE_PERIOD_ALERT_MS = 30 * 60 * 1000;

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

function GeneralInfoSection({ facility }: { facility: Facility }) {
  const amenities = [
    { label: 'Covered', active: facility.isCovered, icon: Umbrella },
    { label: 'Security Guard', active: facility.hasSecurityGuard, icon: ShieldCheck },
    { label: 'CCTV', active: facility.hasCctv, icon: Camera },
    { label: 'Overnight', active: facility.allowsOvernight, icon: Moon },
    { label: 'Accessible', active: facility.isAccessible, icon: Accessibility },
  ];
  return (
    <SectionCard title="General Information" icon={MapPin}>
      {facility.description && <p className="text-sm text-slate-600">{facility.description}</p>}
      {facility.rejectionReason && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-lg">
          <span className="font-bold">Rejection reason:</span> {facility.rejectionReason}
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Field label="Grace Period" value={`${facility.gracePeriodMinutes} min`} />
        <Field label="Rules" value={facility.rules ?? 'None specified'} />
        <Field label="Cancellation Policy" value={facility.cancellationPolicy ?? 'None specified'} />
        <Field label="Support Contact" value={facility.supportContact} />
      </div>
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Amenities</p>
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
  );
}

function NavigationSection({ facility }: { facility: Facility }) {
  return (
    <SectionCard title="Navigation & Entrances" icon={ImageIcon}>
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
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Spot Photos</p>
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
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Entrance/Exit Points</p>
          <pre className="text-xs bg-slate-50 border border-slate-100 rounded-lg p-3 overflow-x-auto">{JSON.stringify(facility.entranceLocations, null, 2)}</pre>
        </div>
      ) : null}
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
  );
}

function CapacitySection({ capacity, arrivals }: { capacity: Loadable<any>; arrivals: Loadable<UpcomingArrival[]> }) {
  const c = capacity.data;
  return (
    <SectionCard title="Capacity & Real-Time Occupancy" icon={Users}>
      {capacity.loading ? <EmptyState text="Loading…" /> : capacity.error ? <ErrorState text={capacity.error} /> : c && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
            <p className="text-lg font-extrabold text-slate-900">{c.reservableOccupied + c.walkinOccupied}/{c.totalCapacity}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Occupied</p>
          </div>
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
            <p className="text-lg font-extrabold text-slate-900">{c.reservableAvailable}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Reservable Free</p>
          </div>
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
            <p className="text-lg font-extrabold text-slate-900">{c.walkinAvailable}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Walk-in Free</p>
          </div>
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
            <p className="text-lg font-extrabold text-slate-900">{c.reservableOccupied}/{c.reservableCapacity}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Reservable Used</p>
          </div>
        </div>
      )}
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Upcoming Arrivals (next 3 hours)</p>
        {arrivals.loading ? <EmptyState text="Loading…" /> : arrivals.error ? <ErrorState text={arrivals.error} /> : !arrivals.data?.length ? (
          <EmptyState text="No confirmed reservations starting in the next 3 hours." />
        ) : (
          <div className="space-y-2">
            {arrivals.data.map((a) => (
              <div key={a.id} className="flex justify-between items-center bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-xs">
                <span className="font-semibold text-slate-800">{a.driver.name} · {a.vehicle.plateNumber}</span>
                <span className="text-slate-500">{new Date(a.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </SectionCard>
  );
}

function FinancialsSection({ pricing, revenue, cashDigital, settlement, busyPeriods }: {
  pricing: Loadable<FacilityPricing>;
  revenue: Loadable<BookingsRevenueRow[]>;
  cashDigital: Loadable<CashDigitalSplitRow[]>;
  settlement: Loadable<FacilitySettlement>;
  busyPeriods: Loadable<FacilityBusyPeriods>;
}) {
  const p = pricing.data;
  const revenueTotal = revenue.data?.reduce((sum, r) => sum + r.revenueGross, 0) ?? 0;
  const cd = cashDigital.data?.[0];

  return (
    <SectionCard title="Pricing & Financials" icon={DollarSign}>
      {pricing.loading ? <EmptyState text="Loading pricing…" /> : pricing.error ? <ErrorState text={pricing.error} /> : p && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
          <Field label="Hourly Rate" value={`${p.hourlyRate} ETB`} />
          <Field label="Daily Rate" value={p.dailyRate ? `${p.dailyRate} ETB` : 'Falls back to hourly'} />
          <Field label="Overnight Rate" value={p.overnightRate ? `${p.overnightRate} ETB` : 'Falls back to hourly'} />
          <Field label="Booking Duration" value={`${p.minBookingMinutes}–${p.maxBookingMinutes} min`} />
          <Field label="Overstay Charge" value={`${p.overstayChargePerHour} ETB/hr`} />
          <Field label="Cancellation Fee" value={`${p.cancellationFee} ETB`} />
          <Field label="Platform Commission" value={`${(Number(p.platformCommissionRate) * 100).toFixed(1)}%`} />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Revenue (last 30 days)</p>
          {revenue.loading ? <EmptyState text="Loading…" /> : revenue.error ? <ErrorState text={revenue.error} /> : (
            <p className="text-xl font-extrabold text-emerald-700">{revenueTotal.toLocaleString()} ETB</p>
          )}
        </div>
        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Cash vs Digital</p>
          {cashDigital.loading ? <EmptyState text="Loading…" /> : cashDigital.error ? <ErrorState text={cashDigital.error} /> : cd ? (
            <p className="text-sm font-semibold text-slate-800">{cd.cashSharePct.toFixed(0)}% cash · {cd.digitalSharePct.toFixed(0)}% digital</p>
          ) : <EmptyState text="No payment data yet." />}
        </div>
        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Operator Earnings (this period, unsettled)</p>
          {settlement.loading ? <EmptyState text="Loading…" /> : settlement.error ? <ErrorState text={settlement.error} /> : settlement.data?.currentPeriodEarnings?.[0] ? (
            <p className="text-sm font-semibold text-slate-800">
              Net {settlement.data.currentPeriodEarnings[0].netPayable.toLocaleString()} ETB
              <span className="text-slate-400"> (gross {settlement.data.currentPeriodEarnings[0].grossAmount.toLocaleString()}, commission {settlement.data.currentPeriodEarnings[0].commissionAmount.toLocaleString()})</span>
            </p>
          ) : <EmptyState text="No earnings recorded yet this period." />}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Settlement History <span className="normal-case font-normal text-slate-400">(company-wide, not facility-specific)</span></p>
        {settlement.loading ? <EmptyState text="Loading…" /> : settlement.error ? <ErrorState text={settlement.error} /> : !settlement.data?.settlements.length ? (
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

      <div className="pt-2 border-t border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Historical Busy Periods <span className="normal-case font-normal text-slate-400">(90-day pattern, not a forecast)</span></p>
        {busyPeriods.loading ? <EmptyState text="Loading…" /> : busyPeriods.error ? <ErrorState text={busyPeriods.error} /> : !busyPeriods.data?.byHour.length ? (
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
      </div>
    </SectionCard>
  );
}

function StaffingSection({ attendants, shifts, facility }: { attendants: Loadable<FacilityAttendant[]>; shifts: Loadable<FacilityShifts>; facility: Facility }) {
  return (
    <SectionCard title="Staffing & Management" icon={Users}>
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Assigned Staff <span className="normal-case font-normal text-slate-400">(operator's full attendant roster)</span></p>
        {attendants.loading ? <EmptyState text="Loading…" /> : attendants.error ? <ErrorState text={attendants.error} /> : !attendants.data?.length ? (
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
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Active Shifts</p>
        {shifts.loading ? <EmptyState text="Loading…" /> : shifts.error ? <ErrorState text={shifts.error} /> : !shifts.data?.active.length ? (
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
        <Field label="Contact Info" value={facility.supportContact ?? 'Not set'} />
      </div>
    </SectionCard>
  );
}

function BookingsDisputesSection({ bookings, incidents, reviews }: { bookings: Loadable<{ bookings: Booking[] }>; incidents: Loadable<{ incidents: Incident[] }>; reviews: Loadable<any> }) {
  const bookingList = bookings.data?.bookings ?? [];
  const statusCounts = bookingList.reduce<Record<string, number>>((acc, b) => { acc[b.status] = (acc[b.status] ?? 0) + 1; return acc; }, {});

  return (
    <SectionCard title="Bookings & Disputes" icon={Calendar}>
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Booking Overview</p>
        {bookings.loading ? <EmptyState text="Loading…" /> : bookings.error ? <ErrorState text={bookings.error} /> : bookingList.length === 0 ? (
          <EmptyState text="No bookings recorded for this facility yet." />
        ) : (
          <div className="flex flex-wrap gap-2 text-xs">
            {Object.entries(statusCounts).map(([status, count]) => (
              <span key={status} className="px-2.5 py-1 rounded-full bg-slate-50 border border-slate-100 font-semibold text-slate-700">{status.replace('_', ' ')}: {count}</span>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> Open Incidents</p>
        {incidents.loading ? <EmptyState text="Loading…" /> : incidents.error ? <ErrorState text={incidents.error} /> : !incidents.data?.incidents.length ? (
          <EmptyState text="No incidents reported at this facility." />
        ) : (
          <div className="space-y-1.5">
            {incidents.data.incidents.filter((i) => i.status !== 'RESOLVED').map((i) => (
              <div key={i.id} className="flex justify-between items-center text-xs bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">
                <span className="font-semibold text-rose-800">{i.type.replace(/_/g, ' ')}</span>
                <span className="text-rose-600">{i.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5"><Star className="w-3.5 h-3.5" /> Customer Feedback</p>
        {reviews.loading ? <EmptyState text="Loading…" /> : reviews.error ? <ErrorState text={reviews.error} /> : !reviews.data?.reviews.length ? (
          <EmptyState text="No reviews yet." />
        ) : (
          <>
            <p className="text-sm font-semibold text-slate-800 mb-2">Average: {reviews.data.averageRating?.toFixed(1) ?? '—'} / 5 ({reviews.data.total} reviews)</p>
            <div className="space-y-1.5">
              {reviews.data.reviews.slice(0, 5).map((r: Review) => (
                <div key={r.id} className="text-xs bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                  <span className="font-semibold text-slate-800">{r.rating}★</span> {r.comment && <span className="text-slate-600">— {r.comment}</span>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </SectionCard>
  );
}

function SystemSection({ facility, maintenanceLogs, facilityId, spacesCount, onManageSpaces }: {
  facility: Facility;
  maintenanceLogs: Loadable<MaintenanceLog[]> & { reload: () => void };
  facilityId: string;
  spacesCount: number;
  onManageSpaces: () => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createMaintenanceLog(facilityId, title, description || undefined);
      setTitle('');
      setDescription('');
      setShowAdd(false);
      maintenanceLogs.reload();
    } catch (err: any) {
      alert(err.message ?? 'Failed to log issue');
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
    } catch (err: any) {
      alert(err.message ?? 'Failed to resolve');
    }
  };

  return (
    <SectionCard title="System & Security Settings" icon={Wrench}>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Field label="Grace Period Override" value={`${facility.gracePeriodMinutes} min`} />
        <Field label="Security Guard" value={facility.hasSecurityGuard ? 'Yes' : 'No'} />
        <Field label="CCTV" value={facility.hasCctv ? 'Yes' : 'No'} />
      </div>

      <div className="pt-2 border-t border-slate-100">
        <div className="flex justify-between items-center mb-2">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Individual Parking Spaces</p>
          <button onClick={onManageSpaces} className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1">
            {spacesCount} configured <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100">
        <div className="flex justify-between items-center mb-2">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Maintenance Logs</p>
          <button onClick={() => setShowAdd((v) => !v)} className="text-xs font-semibold text-indigo-600 hover:underline">+ Report Issue</button>
        </div>
        {showAdd && (
          <form onSubmit={handleAdd} className="space-y-2 mb-3 bg-slate-50 border border-slate-100 rounded-lg p-3">
            <input required placeholder="Issue title" className="w-full border rounded-lg p-2 text-xs" value={title} onChange={(e) => setTitle(e.target.value)} />
            <textarea placeholder="Description (optional)" className="w-full border rounded-lg p-2 text-xs" value={description} onChange={(e) => setDescription(e.target.value)} />
            <button disabled={submitting} type="submit" className="bg-slate-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">{submitting ? 'Saving…' : 'Save'}</button>
          </form>
        )}
        {maintenanceLogs.loading ? <EmptyState text="Loading…" /> : maintenanceLogs.error ? <ErrorState text={maintenanceLogs.error} /> : !maintenanceLogs.data?.length ? (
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
      </div>
    </SectionCard>
  );
}
