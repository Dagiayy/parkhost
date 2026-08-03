"use client";

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import {
  ArrowLeft, Building2, Mail, Phone, Hash, Calendar, CheckCircle2, Ban,
  Download, Settings2, ShieldCheck, ShieldAlert, FileText, DollarSign, MapPin,
  Users, CalendarCheck, FileClock, AlertOctagon, StickyNote, Send, ExternalLink,
  Banknote, Globe, ChevronRight, UploadCloud, XCircle, ClipboardCheck, Link2,
} from 'lucide-react';
import {
  Company, CompanyMember, CompanyDocument, CompanyDocumentType, getCompany, updateCompanyStatus,
  updateCompanyVerification, uploadCompanyDocument, uploadCompanyLogo, getCompanyActivityLog, CompanyAuditLogEntry,
} from '@/lib/companies';
import { Facility, listAdminFacilities, updateFacility } from '@/lib/facilities';
import { Booking, listFacilityBookings } from '@/lib/bookings';
import { getOperatorEarningsReport, getBookingsRevenueReport, getOccupancyReport, OperatorEarningsRow, BookingsRevenueRow, downloadReportCsv } from '@/lib/reports';
import { Settlement, listSettlements } from '@/lib/payments';
import { listIncidents, Incident } from '@/lib/incidents';
import { getUserNotes, addUserNote, AdminUserNote } from '@/lib/adminUsers';
import { ApiError } from '@/lib/api';
import { ManageOperatorModal } from '@/components/ManageOperatorModal';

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

/**
 * Same as useLoadable, but only actually fetches once `enabled` first turns true - each
 * tab's data used to fetch eagerly on page mount regardless of which tab was visible
 * (9+ parallel requests, plus two dependent chains), which is what made the page feel
 * slow to load. Now only the two tiles the header always needs (company, facilities)
 * fetch eagerly; everything else fetches the first time its tab is opened, then stays
 * cached (switching tabs back and forth doesn't re-fetch).
 */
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
    if (enabled && !started) {
      setStarted(true);
      run();
    }
  }, [enabled, started, run]);
  return { ...state, reload: run };
}

const ROLE_LABELS: Record<string, string> = { COMPANY_ADMIN: 'Manager (Owner)', ONFIELD_ATTENDANT: 'Attendant' };

const TABS = [
  { key: 'company', label: 'Company Info' },
  { key: 'documents', label: 'Documents' },
  { key: 'financial', label: 'Financial & Settlement' },
  { key: 'facilities', label: 'Assigned Facilities' },
  { key: 'bookings', label: 'Bookings & Revenue' },
  { key: 'staff', label: 'Staff' },
  { key: 'activity', label: 'Activity Log' },
  { key: 'disputes', label: 'Disputes & Incidents' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

export default function OperatorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [tab, setTab] = useState<TabKey>('company');
  const [editing, setEditing] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [visitedTabs, setVisitedTabs] = useState<Set<TabKey>>(new Set(['company']));
  function selectTab(t: TabKey) {
    setTab(t);
    setVisitedTabs((prev) => (prev.has(t) ? prev : new Set(prev).add(t)));
  }

  // Eager: the header's stat tiles need these no matter which tab is open.
  const company = useLoadable(() => getCompany(id).then((r) => r.company), [id]);
  const allFacilities = useLoadable(() => listAdminFacilities().then((r) => r.facilities), [id]);

  // Lazy: each only fetches once its tab (or a tab that needs the same data) is opened.
  const needsBookingsTab = visitedTabs.has('bookings');
  const needsFinancialTab = visitedTabs.has('financial');
  const earnings = useLazyLoadable(() => getOperatorEarningsReport().catch(() => [] as OperatorEarningsRow[]), [id], needsBookingsTab || needsFinancialTab);
  const revenueRows = useLazyLoadable(() => getBookingsRevenueReport().catch(() => [] as BookingsRevenueRow[]), [id], needsBookingsTab);
  const occupancyRows = useLazyLoadable(() => getOccupancyReport().catch(() => []), [id], needsBookingsTab);
  const settlements = useLazyLoadable(() => listSettlements().catch(() => [] as Settlement[]), [id], needsFinancialTab);
  const incidents = useLazyLoadable(() => listIncidents({ companyId: id, pageSize: 100 }).then((r) => r.incidents), [id], visitedTabs.has('disputes'));
  const activityLog = useLazyLoadable(() => getCompanyActivityLog(id).then((r) => r.logs), [id], visitedTabs.has('activity'));
  const notes = useLazyLoadable(
    () => (company.data ? getUserNotes(company.data.ownerId).then((r) => r.notes) : Promise.resolve([] as AdminUserNote[])),
    [id, company.data?.ownerId],
    visitedTabs.has('company') && !!company.data,
  );

  const facilities = (allFacilities.data ?? []).filter((f) => f.companyId === id);
  const facilityIds = new Set(facilities.map((f) => f.id));

  const [bookings, setBookings] = useState<Loadable<Booking[]>>({ data: null, error: null, loading: false });
  useEffect(() => {
    if (!needsBookingsTab || allFacilities.loading || bookings.data) return;
    setBookings({ data: null, error: null, loading: true });
    Promise.all(facilities.map((f) => listFacilityBookings(f.id).then((r) => r.bookings).catch(() => [])))
      .then((lists) => {
        const merged = lists.flat().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 50);
        setBookings({ data: merged, error: null, loading: false });
      })
      .catch((err) => setBookings({ data: null, error: err instanceof ApiError ? err.message : 'Failed to load bookings', loading: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsBookingsTab, allFacilities.loading, id]);

  async function handleActivate() {
    if (!company.data) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await updateCompanyStatus(id, 'ACTIVE');
      await company.reload();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to activate operator');
    } finally {
      setActionBusy(false);
    }
  }

  async function handleSuspend() {
    if (!confirm('Suspend this operator? Their facilities remain visible but new activity is blocked.')) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await updateCompanyStatus(id, 'SUSPENDED');
      await company.reload();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to suspend operator');
    } finally {
      setActionBusy(false);
    }
  }

  // Fetches fresh, independent of whatever tabs have been visited/cached so far - export
  // is a deliberate, occasional action, not part of the page-load path the lazy tabs are
  // optimizing, so it's fine for this to do its own round trips rather than relying on
  // (possibly never-fetched) tab state.
  async function handleExport() {
    if (!company.data) return;
    setExportBusy(true);
    try {
      const [earningsData, settlementsData, incidentsData, bookingLists] = await Promise.all([
        getOperatorEarningsReport().catch(() => [] as OperatorEarningsRow[]),
        listSettlements().catch(() => [] as Settlement[]),
        listIncidents({ companyId: id, pageSize: 100 }).then((r) => r.incidents).catch(() => [] as Incident[]),
        Promise.all(facilities.map((f) => listFacilityBookings(f.id).then((r) => r.bookings).catch(() => []))),
      ]);
      const payload = {
        company: company.data,
        facilities,
        earnings: earningsData.find((e) => e.companyId === id) ?? null,
        settlements: settlementsData.filter((s) => s.companyId === id),
        incidents: incidentsData,
        bookings: bookingLists.flat().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 50),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `operator-${id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportBusy(false);
    }
  }

  if (company.loading) {
    return <div className="max-w-6xl mx-auto py-24 text-center text-slate-400 text-sm font-medium">Loading operator…</div>;
  }
  if (company.error || !company.data) {
    return (
      <div className="max-w-6xl mx-auto py-24 text-center">
        <p className="text-rose-600 text-sm font-medium mb-4">{company.error ?? 'Operator not found'}</p>
        <button onClick={() => router.back()} className="text-slate-500 hover:text-slate-700 text-sm">← Go back</button>
      </div>
    );
  }

  const c = company.data;
  const thisCompanyEarnings = earnings.data?.find((e) => e.companyId === id) ?? null;
  const openIncidents = (incidents.data ?? []).filter((i) => i.status !== 'RESOLVED').length;

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 pb-16">
      <button onClick={() => router.push('/admin/operators')} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Operators
      </button>

      {/* Profile Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-xl bg-indigo-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <Building2 className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900">{c.name}</h1>
              <StatusBadge status={c.status} />
              <VerificationBadge status={c.verificationStatus} />
            </div>
            <p className="text-xs font-mono text-slate-400 mt-1 flex items-center gap-1"><Hash className="w-3 h-3" /> {c.id}</p>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Registered {new Date(c.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          {c.status !== 'ACTIVE' ? (
            <button disabled={actionBusy} onClick={handleActivate} className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold disabled:opacity-50">
              <CheckCircle2 className="w-3.5 h-3.5" /> Activate
            </button>
          ) : (
            <button disabled={actionBusy} onClick={handleSuspend} className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold disabled:opacity-50">
              <Ban className="w-3.5 h-3.5" /> Suspend
            </button>
          )}
          <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold">
            <Settings2 className="w-3.5 h-3.5" /> Edit Details
          </button>
          <button disabled={exportBusy} onClick={handleExport} className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold disabled:opacity-50">
            <Download className="w-3.5 h-3.5" /> {exportBusy ? 'Exporting…' : 'Export Data'}
          </button>
        </div>
      </div>

      {actionError && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3">
          <AlertOctagon className="h-4 w-4 mt-0.5 flex-shrink-0" /> <span>{actionError}</span>
        </div>
      )}

      {/* Quick Links & Status Overview - in place of a persistent sidebar, this app's
          detail pages use a horizontal card row rather than a two-column shell. */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatTile label="Facilities" value={String(facilities.length)} icon={MapPin} />
        <StatTile label="Team Members" value={String(c._count?.members ?? c.members?.length ?? 0)} icon={Users} />
        <StatTile label="Documents Uploaded" value={String((c.documents?.length ?? 0) + c.licenseDocs.length + c.contractDocs.length)} icon={FileText} />
        <StatTile label="Open Disputes" value={String(openIncidents)} icon={AlertOctagon} tone={openIncidents > 0 ? 'rose' : undefined} />
      </div>
      <div className="flex flex-wrap gap-3 text-xs">
        <a href={`mailto:${c.owner?.email}`} className="flex items-center gap-1.5 text-indigo-600 hover:underline"><Mail className="w-3.5 h-3.5" /> Contact Operator</a>
        {c.owner?.phone && <a href={`tel:${c.owner.phone}`} className="flex items-center gap-1.5 text-indigo-600 hover:underline"><Phone className="w-3.5 h-3.5" /> Call Owner</a>}
        <button onClick={() => router.push('/admin/facilities')} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700"><ExternalLink className="w-3.5 h-3.5" /> View All Facilities</button>
        <button onClick={() => router.push('/admin/bookings')} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700"><ExternalLink className="w-3.5 h-3.5" /> View All Bookings</button>
      </div>

      <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => selectTab(t.key)}
            className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === t.key ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'company' && <CompanyInfoTab company={c} notes={notes} onReload={company.reload} />}
      {tab === 'documents' && <DocumentsTab company={c} onReload={company.reload} />}
      {tab === 'financial' && <FinancialTab company={c} earnings={thisCompanyEarnings} settlements={settlements} companyId={id} />}
      {tab === 'facilities' && (
        <FacilitiesTab
          companyId={id}
          facilities={facilities}
          loading={allFacilities.loading}
          unassignedFacilities={(allFacilities.data ?? []).filter((f) => f.companyId !== id)}
          onReassigned={allFacilities.reload}
        />
      )}
      {tab === 'bookings' && (
        <BookingsRevenueTab
          facilities={facilities}
          revenueRows={revenueRows}
          occupancyRows={occupancyRows}
          earnings={thisCompanyEarnings}
          bookings={bookings}
          facilityIds={facilityIds}
        />
      )}
      {tab === 'staff' && <StaffTab members={c.members ?? []} />}
      {tab === 'activity' && <ActivityTab activityLog={activityLog} />}
      {tab === 'disputes' && <DisputesTab incidents={incidents} />}

      {editing && (
        <ManageOperatorModal
          company={c}
          onClose={() => setEditing(false)}
          onSaved={async () => {
            setEditing(false);
            await company.reload();
          }}
        />
      )}
    </div>
  );
}

function SectionCard({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
      <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2">
        <Icon className="w-4 h-4 text-slate-400" /> {title}
      </h2>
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

function LoadingState() {
  return <p className="text-xs text-slate-400 py-2">Loading…</p>;
}

function StatTile({ label, value, icon: Icon, tone }: { label: string; value: string; icon: React.ElementType; tone?: 'rose' }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-3">
      <div className={`p-2 rounded-lg ${tone === 'rose' ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-500'}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-lg font-extrabold text-slate-900">{value}</p>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{label}</p>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color =
    status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : status === 'SUSPENDED' ? 'bg-rose-50 text-rose-700 border-rose-200'
    : 'bg-amber-50 text-amber-700 border-amber-200';
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${color}`}>{status}</span>;
}

function VerificationBadge({ status }: { status: Company['verificationStatus'] }) {
  const color =
    status === 'VERIFIED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : status === 'REJECTED' ? 'bg-rose-50 text-rose-700 border-rose-200'
    : 'bg-slate-100 text-slate-600 border-slate-200';
  const label = status === 'VERIFIED' ? 'Verified' : status === 'REJECTED' ? 'Verification Rejected' : 'Pending Review';
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${color}`}>{label}</span>;
}

function CompanyInfoTab({ company, notes, onReload }: { company: Company; notes: Loadable<AdminUserNote[]> & { reload: () => void }; onReload: () => void }) {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyErr, setVerifyErr] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoErr, setLogoErr] = useState<string | null>(null);

  async function handleLogoUpload(file: File) {
    setLogoUploading(true);
    setLogoErr(null);
    try {
      await uploadCompanyLogo(company.id, file);
      onReload();
    } catch (error) {
      setLogoErr(error instanceof ApiError ? error.message : 'Failed to upload logo');
    } finally {
      setLogoUploading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !company.ownerId) return;
    setSubmitting(true);
    setErr(null);
    try {
      await addUserNote(company.ownerId, text.trim());
      setText('');
      notes.reload();
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : 'Failed to add note');
    } finally {
      setSubmitting(false);
    }
  }

  async function approveVerification() {
    setVerifyBusy(true);
    setVerifyErr(null);
    try {
      await updateCompanyVerification(company.id, 'VERIFIED');
      onReload();
    } catch (error) {
      setVerifyErr(error instanceof ApiError ? error.message : 'Failed to update verification status');
    } finally {
      setVerifyBusy(false);
    }
  }

  async function rejectVerification() {
    const reason = window.prompt('Reason for rejection:');
    if (!reason || !reason.trim()) return;
    setVerifyBusy(true);
    setVerifyErr(null);
    try {
      await updateCompanyVerification(company.id, 'REJECTED', reason.trim());
      onReload();
    } catch (error) {
      setVerifyErr(error instanceof ApiError ? error.message : 'Failed to update verification status');
    } finally {
      setVerifyBusy(false);
    }
  }

  const address = [company.addressStreet, company.addressKebele, company.addressWoreda, company.addressSubCity, company.addressCity]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <SectionCard title="Basic Details" icon={Building2}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Entity Type" value={company.entityType === 'INDIVIDUAL' ? 'Individual Operator' : 'Company / Corporation'} />
          <Field label="Commission Rate" value={`${(parseFloat(company.commissionRate) * 100).toFixed(0)}%`} />
          <Field label="Trade License Number" value={company.tradeLicenseNumber} />
          <Field label="Tax Identification Number" value={company.tinNumber} />
          <Field label="Date of Establishment" value={company.dateOfEstablishment ? new Date(company.dateOfEstablishment).toLocaleDateString() : undefined} />
          <Field label="Registered" value={new Date(company.createdAt).toLocaleDateString()} />
        </div>
        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase">Headquarters Address</p>
          <p className="text-sm font-semibold text-slate-800">{address || '—'}</p>
        </div>
        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Logo</p>
          <div className="flex items-center gap-3">
            {company.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={company.logoUrl} alt={`${company.name} logo`} className="h-12 rounded-lg border border-slate-200 object-contain bg-white p-1" />
            ) : (
              <span className="text-xs text-slate-400">No logo uploaded</span>
            )}
            <label className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">
              <UploadCloud className="w-3.5 h-3.5" /> {logoUploading ? 'Uploading…' : company.logoUrl ? 'Replace' : 'Upload'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={logoUploading}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleLogoUpload(f); e.target.value = ''; }}
              />
            </label>
          </div>
          {logoErr && <ErrorState text={logoErr} />}
        </div>
      </SectionCard>

      <SectionCard title="Verification Status" icon={ClipboardCheck}>
        <div className="flex items-center gap-2">
          <VerificationBadge status={company.verificationStatus} />
        </div>
        {company.verificationStatus === 'REJECTED' && company.verificationRejectionReason && (
          <p className="text-xs text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">{company.verificationRejectionReason}</p>
        )}
        {verifyErr && <ErrorState text={verifyErr} />}
        <div className="flex gap-2">
          <button
            disabled={verifyBusy || company.verificationStatus === 'VERIFIED'}
            onClick={approveVerification}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Approve Verification
          </button>
          <button
            disabled={verifyBusy || company.verificationStatus === 'REJECTED'}
            onClick={rejectVerification}
            className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold disabled:opacity-50"
          >
            <XCircle className="w-3.5 h-3.5" /> Reject
          </button>
        </div>
        <p className="text-[11px] text-slate-400">
          Verification is independent of Account Status above — an operator can be Active while re-review is pending, or Pending while already Verified.
          Per-document review (approve/reject an individual file) isn&apos;t built yet; this is a company-level decision.
        </p>
      </SectionCard>

      <SectionCard title="Primary Contact" icon={Mail}>
        <div className="space-y-3">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase">Contact Person</p>
            <p className="font-semibold text-slate-800">{company.owner?.name ?? '—'}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase">Phone</p>
            <p className="font-semibold text-slate-800 flex items-center gap-1.5">
              {company.owner?.phone ?? 'Not provided'}
              {company.owner?.phoneVerifiedAt ? <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> : company.owner?.phone && <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase">Email</p>
            <p className="font-semibold text-slate-800 flex items-center gap-1.5">
              {company.owner?.email}
              {company.owner?.emailVerifiedAt ? <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> : <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase">Preferred Language</p>
            <p className="font-semibold text-slate-800 flex items-center gap-1.5"><Globe className="w-3.5 h-3.5 text-slate-400" /> {company.owner?.preferredLanguage === 'AM' ? 'Amharic' : 'English'}</p>
          </div>
        </div>
      </SectionCard>

      <div className="lg:col-span-2">
        <SectionCard title="Internal Notes" icon={StickyNote}>
          <p className="text-[11px] text-slate-400 -mt-2">Notes on this operator&apos;s account, linked via the owner&apos;s user profile.</p>
          <form onSubmit={submit} className="flex gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Add an internal note (visible to admin staff only)…"
              className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            <button disabled={submitting || !text.trim()} className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50">
              <Send className="w-3.5 h-3.5" /> Add
            </button>
          </form>
          {err && <ErrorState text={err} />}
          {notes.loading ? (
            <LoadingState />
          ) : notes.error ? (
            <ErrorState text={notes.error} />
          ) : !notes.data || notes.data.length === 0 ? (
            <EmptyState text="No internal notes yet." />
          ) : (
            <div className="space-y-2">
              {notes.data.map((n) => (
                <div key={n.id} className="bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-xs">
                  <p className="text-slate-700">{n.note}</p>
                  <p className="text-slate-400 mt-1">{n.author.name} · {new Date(n.createdAt).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

const DOCUMENT_TYPE_LABELS: Record<CompanyDocumentType, string> = {
  TRADE_LICENSE: 'Business / Trade License',
  LEGAL_REPRESENTATIVE_ID: 'Legal Representative ID',
  TAX_CLEARANCE: 'Tax Clearance Certificate',
  OPERATING_AGREEMENT: 'Signed Operating Agreement / Contract',
};

function DocumentsTab({ company, onReload }: { company: Company; onReload: () => void }) {
  const [uploadingType, setUploadingType] = useState<CompanyDocumentType | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const documents = company.documents ?? [];
  const latestByType = new Map<CompanyDocumentType, CompanyDocument>();
  for (const doc of documents) {
    if (!latestByType.has(doc.type)) latestByType.set(doc.type, doc); // documents come sorted newest-first
  }

  async function handleUpload(type: CompanyDocumentType, file: File) {
    setUploadingType(type);
    setErr(null);
    try {
      await uploadCompanyDocument(company.id, type, file);
      onReload();
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : 'Failed to upload document');
    } finally {
      setUploadingType(null);
    }
  }

  const isExpired = (doc: CompanyDocument) => doc.expiresAt && new Date(doc.expiresAt).getTime() < Date.now();

  return (
    <div className="space-y-6">
      <SectionCard title="Compliance Documents" icon={FileText}>
        <p className="text-[11px] text-slate-400 -mt-2">
          Per-document approve/reject/request-more-info is not built yet - verification (see the Company Info tab) is a single company-level decision. Re-uploading a document keeps the previous file&apos;s history rather than deleting it.
        </p>
        {err && <ErrorState text={err} />}
        <div className="space-y-2">
          {(Object.keys(DOCUMENT_TYPE_LABELS) as CompanyDocumentType[]).map((type) => {
            const doc = latestByType.get(type);
            return (
              <div key={type} className="flex flex-col sm:flex-row sm:items-center gap-2 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2.5">
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-700">{DOCUMENT_TYPE_LABELS[type]}</p>
                  {doc ? (
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <a href={doc.url} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">View file</a>
                      <span>· Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}</span>
                      {doc.expiresAt && (
                        <span className={isExpired(doc) ? 'text-rose-600 font-semibold' : ''}>
                          · {isExpired(doc) ? 'Expired' : 'Expires'} {new Date(doc.expiresAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400">Not uploaded</p>
                  )}
                </div>
                <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer whitespace-nowrap">
                  <UploadCloud className="w-3.5 h-3.5" /> {uploadingType === type ? 'Uploading…' : doc ? 'Replace' : 'Upload'}
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploadingType !== null}
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(type, f); e.target.value = ''; }}
                  />
                </label>
              </div>
            );
          })}
        </div>
      </SectionCard>

      {(company.licenseDocs.length > 0 || company.contractDocs.length > 0) && (
        <SectionCard title="Legacy Uploaded Documents" icon={FileText}>
          <p className="text-[11px] text-slate-400 -mt-2">Uploaded before per-document types existed - kept for record, not categorized.</p>
          {company.licenseDocs.map((url, i) => (
            <a key={`l${i}`} href={url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs text-indigo-600 hover:underline bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
              <FileText className="w-3.5 h-3.5" /> License document {i + 1}
            </a>
          ))}
          {company.contractDocs.map((url, i) => (
            <a key={`c${i}`} href={url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs text-indigo-600 hover:underline bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
              <FileText className="w-3.5 h-3.5" /> Contract document {i + 1}
            </a>
          ))}
        </SectionCard>
      )}
    </div>
  );
}

function FinancialTab({ company, earnings, settlements, companyId }: { company: Company; earnings: OperatorEarningsRow | null; settlements: Loadable<Settlement[]>; companyId: string }) {
  const bank = (company.settlementBankDetails ?? {}) as Record<string, string>;
  const mobile = (company.settlementMobileMoney ?? {}) as Record<string, string>;
  const companySettlements = (settlements.data ?? []).filter((s) => s.companyId === companyId);

  return (
    <div className="space-y-6">
      <SectionCard title="Commission Configuration" icon={DollarSign}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Platform Commission Rate" value={`${(parseFloat(company.commissionRate) * 100).toFixed(0)}%`} />
          <Field label="Commission Type" value="Percentage of revenue" />
        </div>
        <p className="text-[11px] text-slate-400">Every commission rate change is audited - see the Activity Log tab for the full history.</p>
      </SectionCard>

      <SectionCard title="Last 30 Days Earnings" icon={Banknote}>
        {earnings ? (
          <div className="grid grid-cols-3 gap-4">
            <Field label="Gross Revenue" value={`${earnings.grossAmount.toFixed(0)} ETB`} />
            <Field label="Platform Commission" value={`${earnings.commissionAmount.toFixed(0)} ETB`} />
            <Field label="Net Payable to Operator" value={`${earnings.netPayable.toFixed(0)} ETB`} />
          </div>
        ) : (
          <EmptyState text="No revenue recorded in the last 30 days." />
        )}
      </SectionCard>

      <SectionCard title="Settlement Details" icon={Banknote}>
        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Preferred Settlement Method"
            value={company.preferredSettlementMethod === 'MOBILE_MONEY' ? 'Mobile Money' : company.preferredSettlementMethod === 'BANK_TRANSFER' ? 'Bank Transfer' : undefined}
          />
          <Field
            label="Settlement Cycle"
            value={company.settlementCycle ? company.settlementCycle.charAt(0) + company.settlementCycle.slice(1).toLowerCase() : undefined}
          />
        </div>
        {bank.bankName || mobile.provider ? (
          <div className="grid grid-cols-2 gap-4">
            {bank.bankName && (
              <>
                <Field label="Bank Name" value={bank.bankName} />
                <Field label="Branch Name" value={bank.branchName} />
                <Field label="Account Number" value={bank.accountNumber} />
                <Field label="Account Holder Name" value={bank.accountHolderName} />
              </>
            )}
            {mobile.provider && (
              <>
                <Field label="Mobile Money Provider" value={mobile.provider} />
                <Field label="Phone / Merchant ID" value={mobile.phoneNumber} />
              </>
            )}
          </div>
        ) : (
          <EmptyState text="No settlement method configured yet." />
        )}
        <p className="text-[11px] text-slate-400">Minimum payout threshold is not configurable per-operator in this system yet.</p>
      </SectionCard>

      <SectionCard title="Settlement / Payment History" icon={FileText}>
        {settlements.loading ? (
          <LoadingState />
        ) : settlements.error ? (
          <ErrorState text={settlements.error} />
        ) : companySettlements.length === 0 ? (
          <EmptyState text="No settlements recorded for this operator yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr>
                  <th className="py-2 pr-4">Period</th>
                  <th className="py-2 pr-4">Gross</th>
                  <th className="py-2 pr-4">Commission</th>
                  <th className="py-2 pr-4">Net Payable</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Settled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companySettlements.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 pr-4 text-slate-600">{new Date(s.periodStart).toLocaleDateString()} – {new Date(s.periodEnd).toLocaleDateString()}</td>
                    <td className="py-2 pr-4 font-semibold text-slate-800">{s.grossAmount} ETB</td>
                    <td className="py-2 pr-4 text-slate-600">{s.commissionAmount} ETB</td>
                    <td className="py-2 pr-4 font-semibold text-emerald-700">{s.netPayable} ETB</td>
                    <td className="py-2 pr-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${s.status === 'SETTLED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>{s.status}</span>
                    </td>
                    <td className="py-2 pr-4 text-slate-500">{s.settledAt ? new Date(s.settledAt).toLocaleDateString() : '—'}</td>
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

function FacilitiesTab({
  companyId, facilities, loading, unassignedFacilities, onReassigned,
}: {
  companyId: string; facilities: Facility[]; loading: boolean; unassignedFacilities: Facility[]; onReassigned: () => void;
}) {
  const router = useRouter();
  const [selectedFacilityId, setSelectedFacilityId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const totals = facilities.reduce(
    (acc, f) => ({
      total: acc.total + f.totalCapacity,
      reservable: acc.reservable + f.reservableCapacity,
      walkin: acc.walkin + f.walkinCapacity,
    }),
    { total: 0, reservable: 0, walkin: 0 },
  );

  async function assignFacility() {
    if (!selectedFacilityId) return;
    setAssigning(true);
    setErr(null);
    try {
      await updateFacility(selectedFacilityId, { companyId });
      setSelectedFacilityId('');
      onReassigned();
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : 'Failed to assign facility');
    } finally {
      setAssigning(false);
    }
  }

  return (
    <SectionCard title={`Assigned Facilities (${facilities.length})`} icon={MapPin}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2.5">
        <Link2 className="w-4 h-4 text-slate-400 hidden sm:block" />
        <select
          value={selectedFacilityId}
          onChange={(e) => setSelectedFacilityId(e.target.value)}
          className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-xs bg-white"
        >
          <option value="">Select a facility to assign to this operator…</option>
          {unassignedFacilities.map((f) => (
            <option key={f.id} value={f.id}>{f.name} ({f.city}){f.companyId ? ' · currently assigned elsewhere' : ' · unassigned'}</option>
          ))}
        </select>
        <button
          disabled={!selectedFacilityId || assigning}
          onClick={assignFacility}
          className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg disabled:opacity-50 whitespace-nowrap"
        >
          {assigning ? 'Assigning…' : 'Assign Facility'}
        </button>
      </div>
      {err && <ErrorState text={err} />}
      <div className="grid grid-cols-3 gap-4">
        <Field label="Total Capacity" value={`${totals.total} spaces`} />
        <Field label="Total Reservable" value={`${totals.reservable} spaces`} />
        <Field label="Total Walk-in" value={`${totals.walkin} spaces`} />
      </div>
      {loading ? (
        <LoadingState />
      ) : facilities.length === 0 ? (
        <EmptyState text="No facilities registered under this operator." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
              <tr>
                <th className="py-2 pr-4">Facility</th>
                <th className="py-2 pr-4">Location</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Total</th>
                <th className="py-2 pr-4">Reservable</th>
                <th className="py-2 pr-4">Walk-in</th>
                <th className="py-2 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {facilities.map((f) => (
                <tr key={f.id}>
                  <td className="py-2 pr-4 font-semibold text-slate-800">{f.name}</td>
                  <td className="py-2 pr-4 text-slate-500">{f.city}</td>
                  <td className="py-2 pr-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200">{f.operationalStatus}</span>
                  </td>
                  <td className="py-2 pr-4 text-slate-700">{f.totalCapacity}</td>
                  <td className="py-2 pr-4 text-slate-700">{f.reservableCapacity}</td>
                  <td className="py-2 pr-4 text-slate-700">{f.walkinCapacity}</td>
                  <td className="py-2 pr-4 text-right">
                    <button onClick={() => router.push(`/admin/facilities/${f.id}`)} className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700 font-semibold">
                      View <ChevronRight className="w-3 h-3" />
                    </button>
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

function BookingsRevenueTab({
  facilities, revenueRows, occupancyRows, earnings, bookings, facilityIds,
}: {
  facilities: Facility[];
  revenueRows: Loadable<BookingsRevenueRow[]>;
  occupancyRows: Loadable<{ facilityId: string; occupancyRate: number }[]>;
  earnings: OperatorEarningsRow | null;
  bookings: Loadable<Booking[]>;
  facilityIds: Set<string>;
}) {
  const rows = (revenueRows.data ?? []).filter((r) => facilityIds.has(r.facilityId));
  const totalBookings = rows.reduce((sum, r) => sum + r.bookingsCompleted, 0);
  const totalRevenue = rows.reduce((sum, r) => sum + r.revenueGross, 0);
  const avgBookingValue = totalBookings > 0 ? totalRevenue / totalBookings : 0;
  const occRows = (occupancyRows.data ?? []).filter((r) => facilityIds.has(r.facilityId));
  const avgOccupancy = occRows.length > 0 ? occRows.reduce((sum, r) => sum + r.occupancyRate, 0) / occRows.length : 0;

  const byDate = new Map<string, number>();
  for (const r of rows) byDate.set(r.date, (byDate.get(r.date) ?? 0) + r.revenueGross);
  const chartData = [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, revenue]) => ({ date: date.slice(5), revenue }));

  return (
    <div className="space-y-6">
      <SectionCard title="Revenue & Booking Summary (Last 30 Days)" icon={CalendarCheck}>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <Field label="Total Bookings" value={totalBookings} />
          <Field label="Total Revenue" value={`${totalRevenue.toFixed(0)} ETB`} />
          <Field label="Platform Commission" value={earnings ? `${earnings.commissionAmount.toFixed(0)} ETB` : '—'} />
          <Field label="Operator Net Earnings" value={earnings ? `${earnings.netPayable.toFixed(0)} ETB` : '—'} />
          <Field label="Average Booking Value" value={`${avgBookingValue.toFixed(0)} ETB`} />
          <Field label="Occupancy Rate" value={occRows.length > 0 ? `${(avgOccupancy * 100).toFixed(0)}%` : '—'} />
        </div>
        {facilities.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {facilities.map((f) => (
              <button
                key={f.id}
                onClick={() => downloadReportCsv('bookings-revenue', { facilityId: f.id })}
                className="text-[11px] px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg font-semibold"
              >
                Export {f.name} CSV
              </button>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Revenue Over Time" icon={DollarSign}>
        {chartData.length === 0 ? (
          <EmptyState text="No revenue data for this period." />
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} formatter={(v) => `${Number(v).toFixed(0)} ETB`} />
                <Bar dataKey="revenue" fill="#2a78d6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </SectionCard>

      <SectionCard title="Booking History" icon={CalendarCheck}>
        {bookings.loading ? (
          <LoadingState />
        ) : bookings.error ? (
          <ErrorState text={bookings.error} />
        ) : !bookings.data || bookings.data.length === 0 ? (
          <EmptyState text="No bookings found across this operator's facilities." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
                <tr>
                  <th className="py-2 pr-4">Booking</th>
                  <th className="py-2 pr-4">Facility</th>
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Duration</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.data.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2 pr-4 font-mono text-slate-600">{b.bookingNumber}</td>
                    <td className="py-2 pr-4 text-slate-700">{b.facility?.name ?? '—'}</td>
                    <td className="py-2 pr-4 text-slate-700">{b.driver?.name ?? '—'}</td>
                    <td className="py-2 pr-4 text-slate-500">{new Date(b.startTime).toLocaleDateString()}</td>
                    <td className="py-2 pr-4 text-slate-500">{Math.round(b.durationMinutes / 60)}h {b.durationMinutes % 60}m</td>
                    <td className="py-2 pr-4 font-semibold text-slate-800">{b.total} ETB</td>
                    <td className="py-2 pr-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200">{b.status}</span>
                    </td>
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

function StaffTab({ members }: { members: CompanyMember[] }) {
  const managers = members.filter((m) => m.role === 'COMPANY_ADMIN');
  const attendants = members.filter((m) => m.role === 'ONFIELD_ATTENDANT');
  const active = members.filter((m) => m.isActive);

  return (
    <SectionCard title="Assigned Staff" icon={Users}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Field label="Total Staff" value={members.length} />
        <Field label="Active" value={active.length} />
        <Field label="Managers" value={managers.length} />
        <Field label="Attendants" value={attendants.length} />
      </div>
      {members.length === 0 ? (
        <EmptyState text="No staff members found for this operator." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
              <tr>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Contact</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="py-2 pr-4 font-semibold text-slate-800">{m.name}</td>
                  <td className="py-2 pr-4 text-slate-600">{ROLE_LABELS[m.role] ?? m.role}</td>
                  <td className="py-2 pr-4 text-slate-500">{m.phone ?? m.email}</td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${m.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                      {m.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-2 pr-4 text-slate-500">{new Date(m.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

function ActivityTab({ activityLog }: { activityLog: Loadable<CompanyAuditLogEntry[]> }) {
  if (activityLog.loading) return <SectionCard title="Activity Timeline" icon={FileClock}><LoadingState /></SectionCard>;
  if (activityLog.error) {
    return (
      <SectionCard title="Activity Timeline" icon={FileClock}>
        <ErrorState text={activityLog.error.toLowerCase().includes('permission') || activityLog.error.includes('403') ? "Your role doesn't have access to the platform audit log." : activityLog.error} />
      </SectionCard>
    );
  }
  const logs = activityLog.data ?? [];
  return (
    <SectionCard title="Activity Timeline" icon={FileClock}>
      {logs.length === 0 ? (
        <EmptyState text="No recorded actions for this operator yet." />
      ) : (
        <div className="space-y-2">
          {logs.map((log) => (
            <div key={log.id} className="flex items-start justify-between bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-xs">
              <div>
                <p className="font-semibold text-slate-800">{log.action}</p>
                <p className="text-slate-400">{new Date(log.createdAt).toLocaleString()} · by {log.actor?.name ?? log.actorRole}</p>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${log.success ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                {log.success ? 'Success' : 'Failed'}
              </span>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function DisputesTab({ incidents }: { incidents: Loadable<Incident[]> }) {
  if (incidents.loading) return <SectionCard title="Disputes & Incidents" icon={AlertOctagon}><LoadingState /></SectionCard>;
  if (incidents.error) return <SectionCard title="Disputes & Incidents" icon={AlertOctagon}><ErrorState text={incidents.error} /></SectionCard>;
  const data = incidents.data ?? [];
  const open = data.filter((i) => i.status !== 'RESOLVED').length;
  const resolved = data.filter((i) => i.status === 'RESOLVED').length;

  return (
    <SectionCard title="Disputes & Incidents" icon={AlertOctagon}>
      <div className="grid grid-cols-3 gap-4">
        <Field label="Total Disputes" value={data.length} />
        <Field label="Open" value={open} />
        <Field label="Resolved" value={resolved} />
      </div>
      {data.length === 0 ? (
        <EmptyState text="No disputes or incidents at this operator's facilities." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
              <tr>
                <th className="py-2 pr-4">Facility</th>
                <th className="py-2 pr-4">Customer</th>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((inc) => (
                <tr key={inc.id}>
                  <td className="py-2 pr-4 text-slate-700">{inc.facility?.name ?? '—'}</td>
                  <td className="py-2 pr-4 text-slate-700">{inc.reporter?.name ?? '—'}</td>
                  <td className="py-2 pr-4 text-slate-500">{new Date(inc.createdAt).toLocaleDateString()}</td>
                  <td className="py-2 pr-4 text-slate-600">{inc.type.replace(/_/g, ' ')}</td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${inc.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>{inc.status}</span>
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
