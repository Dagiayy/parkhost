"use client";

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Mail, Car, Calendar, Clock, Hash,
  CheckCircle2, Ban, LogOut, Download, ShieldCheck, ShieldAlert,
  CalendarCheck, CreditCard, AlertTriangle, Star, FileClock, StickyNote,
  Smartphone as PhoneIcon, Monitor, Laptop, Send,
} from 'lucide-react';
import {
  AdminUserProfile, AdminUserPayment, AdminUserReview, AdminUserSession, AdminUserNote, AdminAuditLogEntry,
  getUserProfile, getUserBookings, getUserPayments, getUserReviews, getUserSessions, getUserNotes, getUserActivityLog,
  activateUser, deactivateUser, revokeUserSessions, addUserNote,
} from '@/lib/adminUsers';
import { Booking } from '@/lib/bookings';
import { listIncidents, Incident } from '@/lib/incidents';
import { ApiError } from '@/lib/api';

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
 * Same as useLoadable, but only fetches once `enabled` first turns true, then stays
 * cached - every tab used to fetch eagerly on mount regardless of which one was visible
 * (profile plus 6 more requests up front), which is what made the page feel slow to
 * load. Now only the profile fetches eagerly; each other tab's data loads the first time
 * that tab is opened.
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

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'bookings', label: 'Bookings' },
  { key: 'payments', label: 'Payments' },
  { key: 'security', label: 'Security' },
  { key: 'disputes', label: 'Disputes & Support' },
  { key: 'activity', label: 'Activity Log' },
  { key: 'notes', label: 'Admin Notes' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [tab, setTab] = useState<TabKey>('overview');
  const [actionBusy, setActionBusy] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [visitedTabs, setVisitedTabs] = useState<Set<TabKey>>(new Set(['overview']));
  function selectTab(t: TabKey) {
    setTab(t);
    setVisitedTabs((prev) => (prev.has(t) ? prev : new Set(prev).add(t)));
  }

  const profile = useLoadable(() => getUserProfile(id), [id]);
  const bookings = useLazyLoadable(() => getUserBookings(id).then((r) => r.bookings), [id], visitedTabs.has('bookings'));
  const payments = useLazyLoadable(() => getUserPayments(id).then((r) => r.payments), [id], visitedTabs.has('payments'));
  const reviews = useLazyLoadable(() => getUserReviews(id).then((r) => r.reviews), [id], visitedTabs.has('overview'));
  const sessions = useLazyLoadable(() => getUserSessions(id).then((r) => r.sessions), [id], visitedTabs.has('security'));
  const incidents = useLazyLoadable(() => listIncidents({ reporterId: id, pageSize: 100 }).then((r) => r.incidents), [id], visitedTabs.has('disputes'));
  const notes = useLazyLoadable(() => getUserNotes(id).then((r) => r.notes), [id], visitedTabs.has('notes'));
  const activity = useLazyLoadable(() => getUserActivityLog(id).then((r) => r.logs), [id], visitedTabs.has('activity'));

  async function handleActivate() {
    setActionBusy(true);
    setActionError(null);
    try {
      await activateUser(id);
      await profile.reload();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to activate account');
    } finally {
      setActionBusy(false);
    }
  }

  async function handleSuspend() {
    if (!confirm('Suspend this driver account? This also signs them out everywhere.')) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await deactivateUser(id);
      await profile.reload();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to suspend account');
    } finally {
      setActionBusy(false);
    }
  }

  async function handleResetAccess() {
    if (!confirm('Force this driver to re-authenticate on every device?')) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await revokeUserSessions(id);
      await sessions.reload();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to reset access');
    } finally {
      setActionBusy(false);
    }
  }

  // Fetches fresh, independent of whatever tabs have been visited/cached so far - export
  // is a deliberate, occasional action, not part of the page-load path the lazy tabs are
  // optimizing, so it's fine for this to do its own round trips.
  async function handleExport() {
    if (!profile.data) return;
    setExportBusy(true);
    try {
      const [bookingsData, paymentsData, reviewsData, incidentsData] = await Promise.all([
        getUserBookings(id).then((r) => r.bookings).catch(() => []),
        getUserPayments(id).then((r) => r.payments).catch(() => []),
        getUserReviews(id).then((r) => r.reviews).catch(() => []),
        listIncidents({ reporterId: id, pageSize: 100 }).then((r) => r.incidents).catch(() => []),
      ]);
      const payload = { profile: profile.data, bookings: bookingsData, payments: paymentsData, reviews: reviewsData, incidents: incidentsData };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `driver-${id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportBusy(false);
    }
  }

  if (profile.loading) {
    return <div className="max-w-5xl mx-auto py-24 text-center text-slate-400 text-sm font-medium">Loading profile…</div>;
  }
  if (profile.error || !profile.data) {
    return (
      <div className="max-w-5xl mx-auto py-24 text-center">
        <p className="text-rose-600 text-sm font-medium mb-4">{profile.error ?? 'User not found'}</p>
        <button onClick={() => router.back()} className="text-slate-500 hover:text-slate-700 text-sm">← Go back</button>
      </div>
    );
  }

  const p = profile.data;

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 pb-16">
      <button onClick={() => router.push('/admin/users')} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Drivers
      </button>

      <ProfileHeader
        profile={p}
        busy={actionBusy}
        exportBusy={exportBusy}
        onActivate={handleActivate}
        onSuspend={handleSuspend}
        onResetAccess={handleResetAccess}
        onExport={handleExport}
      />

      {actionError && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3">
          <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" /> <span>{actionError}</span>
        </div>
      )}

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

      {tab === 'overview' && <OverviewTab profile={p} reviews={reviews} />}
      {tab === 'bookings' && <BookingsTab bookings={bookings} />}
      {tab === 'payments' && <PaymentsTab payments={payments} />}
      {tab === 'security' && <SecurityTab profile={p} sessions={sessions} />}
      {tab === 'disputes' && <DisputesTab incidents={incidents} />}
      {tab === 'activity' && <ActivityTab activity={activity} />}
      {tab === 'notes' && <NotesTab notes={notes} userId={id} onAdded={notes.reload} />}
    </div>
  );
}

function ProfileHeader({
  profile, busy, exportBusy, onActivate, onSuspend, onResetAccess, onExport,
}: {
  profile: AdminUserProfile;
  busy: boolean;
  exportBusy: boolean;
  onActivate: () => void;
  onSuspend: () => void;
  onResetAccess: () => void;
  onExport: () => void;
}) {
  const u = profile.user;
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row justify-between gap-4">
      <div className="flex items-start gap-4">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-2xl shadow-sm border border-emerald-200 shrink-0">
          {u.name.charAt(0)}
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-slate-900">{u.name}</h1>
            {u.isActive ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border bg-emerald-50 text-emerald-700 border-emerald-200">
                <CheckCircle2 className="w-3 h-3" /> Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border bg-rose-50 text-rose-700 border-rose-200">
                <Ban className="w-3 h-3" /> Suspended
              </span>
            )}
            {u.phoneVerifiedAt ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border bg-sky-50 text-sky-700 border-sky-200">
                <ShieldCheck className="w-3 h-3" /> Phone Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border bg-slate-50 text-slate-500 border-slate-200">
                <ShieldAlert className="w-3 h-3" /> Phone Unverified
              </span>
            )}
          </div>
          <p className="text-xs font-mono text-slate-400 mt-1 flex items-center gap-1"><Hash className="w-3 h-3" /> {u.id}</p>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-3">
            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Registered {new Date(u.createdAt).toLocaleDateString()}</span>
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Updated {new Date(u.updatedAt).toLocaleDateString()}</span>
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-start gap-2">
        {u.isActive ? (
          <button disabled={busy} onClick={onSuspend} className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold disabled:opacity-50">
            <Ban className="w-3.5 h-3.5" /> Suspend
          </button>
        ) : (
          <button disabled={busy} onClick={onActivate} className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold disabled:opacity-50">
            <CheckCircle2 className="w-3.5 h-3.5" /> Activate
          </button>
        )}
        <button disabled={busy} onClick={onResetAccess} className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold disabled:opacity-50">
          <LogOut className="w-3.5 h-3.5" /> Reset Access
        </button>
        <button disabled={exportBusy} onClick={onExport} className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold disabled:opacity-50">
          <Download className="w-3.5 h-3.5" /> {exportBusy ? 'Exporting…' : 'Export Data'}
        </button>
      </div>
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

function OverviewTab({ profile, reviews }: { profile: AdminUserProfile; reviews: Loadable<AdminUserReview[]> }) {
  const u = profile.user;
  const b = profile.bookingStats;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <SectionCard title="Personal Information" icon={Mail}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Email" value={<span className="flex items-center gap-1">{u.email} {u.emailVerifiedAt && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}</span>} />
          <Field label="Phone" value={u.phone ? <span className="flex items-center gap-1">{u.phone} {u.phoneVerifiedAt && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}</span> : 'Not provided'} />
          <Field label="Preferred Language" value={u.preferredLanguage === 'AM' ? 'Amharic' : 'English'} />
          <Field label="Emergency Contact" value={u.emergencyContactName ? `${u.emergencyContactName} (${u.emergencyContactPhone ?? 'no phone'})` : 'Not provided'} />
        </div>
      </SectionCard>

      <SectionCard title="Vehicles" icon={Car}>
        {u.vehicles.length === 0 ? (
          <EmptyState text="No vehicles registered." />
        ) : (
          <div className="space-y-2">
            {u.vehicles.map((v) => (
              <div key={v.id} className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-sm">
                <span className="font-semibold text-slate-800">{v.plateNumber}</span>
                <span className="text-slate-500 text-xs">{v.vehicleType}</span>
                {v.isDefault && <span className="text-[10px] font-bold uppercase text-emerald-600">Default</span>}
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Booking Statistics" icon={CalendarCheck}>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <Field label="Total Bookings" value={b.total} />
          <Field label="Completed" value={b.completed} />
          <Field label="Cancelled" value={b.cancelled} />
          <Field label="No-Shows" value={b.noShow} />
          <Field label="Success Rate" value={b.successRate !== null ? `${Math.round(b.successRate * 100)}%` : 'N/A'} />
          <Field label="Avg. Booking Value" value={b.averageBookingValue !== null ? `${b.averageBookingValue.toFixed(2)} ETB` : 'N/A'} />
        </div>
        <Field label="Most Used Facility" value={b.mostUsedFacility?.name ?? 'N/A'} />
      </SectionCard>

      <SectionCard title="Payments & Reviews" icon={CreditCard}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Total Spent" value={`${profile.paymentStats.totalSpent.toFixed(2)} ETB`} />
          <Field label="Refunds" value={`${profile.paymentStats.refundCount} (${profile.paymentStats.refundedAmount.toFixed(2)} ETB)`} />
          <Field label="Reviews Written" value={profile.reviewStats.count} />
          <Field label="Avg. Rating Given" value={profile.reviewStats.averageRatingGiven?.toFixed(1) ?? 'N/A'} />
        </div>
        {reviews.loading ? (
          <LoadingState />
        ) : reviews.error ? (
          <ErrorState text={reviews.error} />
        ) : !reviews.data || reviews.data.length === 0 ? (
          <EmptyState text="No reviews written yet." />
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {reviews.data.map((r) => (
              <div key={r.id} className="bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">{r.facility.name}</span>
                  <span className="flex items-center gap-0.5 text-amber-500 font-bold"><Star className="w-3 h-3 fill-amber-500" /> {r.rating}</span>
                </div>
                {r.comment && <p className="text-slate-500 mt-1">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function BookingsTab({ bookings }: { bookings: Loadable<Booking[]> }) {
  if (bookings.loading) return <SectionCard title="Booking History" icon={CalendarCheck}><LoadingState /></SectionCard>;
  if (bookings.error) return <SectionCard title="Booking History" icon={CalendarCheck}><ErrorState text={bookings.error} /></SectionCard>;
  const data = bookings.data ?? [];
  return (
    <SectionCard title="Booking History" icon={CalendarCheck}>
      {data.length === 0 ? (
        <EmptyState text="No bookings found for this driver." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
              <tr>
                <th className="py-2 pr-4">Booking</th>
                <th className="py-2 pr-4">Facility</th>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Duration</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2 pr-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((b) => (
                <tr key={b.id}>
                  <td className="py-2 pr-4 font-mono text-slate-600">{b.bookingNumber}</td>
                  <td className="py-2 pr-4 font-semibold text-slate-800">{b.facility?.name ?? '—'}</td>
                  <td className="py-2 pr-4 text-slate-500">{new Date(b.startTime).toLocaleString()}</td>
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
  );
}

function PaymentsTab({ payments }: { payments: Loadable<AdminUserPayment[]> }) {
  if (payments.loading) return <SectionCard title="Payment Transactions" icon={CreditCard}><LoadingState /></SectionCard>;
  if (payments.error) return <SectionCard title="Payment Transactions" icon={CreditCard}><ErrorState text={payments.error} /></SectionCard>;
  const data = payments.data ?? [];
  return (
    <SectionCard title="Payment Transactions" icon={CreditCard}>
      {data.length === 0 ? (
        <EmptyState text="No payment transactions found." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 uppercase font-bold border-b border-slate-100">
              <tr>
                <th className="py-2 pr-4">Transaction</th>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2 pr-4">Method</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Related Booking</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((tx) => (
                <tr key={tx.id}>
                  <td className="py-2 pr-4 font-mono text-slate-600">{tx.id.slice(0, 8)}</td>
                  <td className="py-2 pr-4 text-slate-500">{new Date(tx.createdAt).toLocaleString()}</td>
                  <td className="py-2 pr-4 font-semibold text-slate-800">{tx.amount} {tx.currency}</td>
                  <td className="py-2 pr-4 text-slate-600">{tx.method}</td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                      tx.status === 'SUCCESSFUL' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : tx.status === 'FAILED' ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>{tx.status}</span>
                  </td>
                  <td className="py-2 pr-4 font-mono text-slate-500">{tx.booking?.bookingNumber ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

const DEVICE_ICONS: Record<string, React.ElementType> = { IOS: PhoneIcon, ANDROID: PhoneIcon, WEB: Laptop };

function SecurityTab({ profile, sessions }: { profile: AdminUserProfile; sessions: Loadable<AdminUserSession[]> }) {
  const u = profile.user;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <SectionCard title="Verification & Account Security" icon={ShieldCheck}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Phone Verification" value={u.phoneVerifiedAt ? `Verified ${new Date(u.phoneVerifiedAt).toLocaleDateString()}` : 'Not verified'} />
          <Field label="Email Verification" value={u.emailVerifiedAt ? `Verified ${new Date(u.emailVerifiedAt).toLocaleDateString()}` : 'Not verified'} />
          <Field label="Failed Login Attempts" value={u.failedLoginCount} />
          <Field label="Account Locked" value={u.lockedUntil && new Date(u.lockedUntil) > new Date() ? `Until ${new Date(u.lockedUntil).toLocaleString()}` : 'No'} />
        </div>
      </SectionCard>

      <SectionCard title="Active Sessions / Login History" icon={Monitor}>
        {sessions.loading ? (
          <LoadingState />
        ) : sessions.error ? (
          <ErrorState text={sessions.error} />
        ) : !sessions.data || sessions.data.length === 0 ? (
          <EmptyState text="No device sessions recorded." />
        ) : (
          <div className="space-y-2">
            {sessions.data.map((s) => {
              const Icon = DEVICE_ICONS[s.deviceType] ?? Monitor;
              return (
                <div key={s.id} className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="font-semibold text-slate-800">{s.deviceType}{s.ip ? ` · ${s.ip}` : ''}</p>
                      <p className="text-slate-400">Last login {new Date(s.lastLoginAt).toLocaleString()}</p>
                    </div>
                  </div>
                  {s.isRevoked ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-rose-50 text-rose-700 border border-rose-200">Revoked</span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">Active</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <p className="text-[11px] text-slate-400 pt-1">Geolocation lookup from IP is not available - only device type and IP address are recorded.</p>
      </SectionCard>
    </div>
  );
}

function DisputesTab({ incidents }: { incidents: Loadable<Incident[]> }) {
  if (incidents.loading) return <SectionCard title="Disputes & Incident Reports" icon={AlertTriangle}><LoadingState /></SectionCard>;
  if (incidents.error) return <SectionCard title="Disputes & Incident Reports" icon={AlertTriangle}><ErrorState text={incidents.error} /></SectionCard>;
  const data = incidents.data ?? [];
  return (
    <SectionCard title="Disputes & Incident Reports" icon={AlertTriangle}>
      <p className="text-[11px] text-slate-400 -mt-2">Filed by this driver - there is no separate support-ticket system, this is the same Incident record used platform-wide.</p>
      {data.length === 0 ? (
        <EmptyState text="No disputes or incidents filed by this driver." />
      ) : (
        <div className="space-y-2">
          {data.map((inc) => (
            <div key={inc.id} className="bg-slate-50 border border-slate-100 rounded-lg px-3 py-2.5 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">{inc.type.replace(/_/g, ' ')}</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                  inc.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>{inc.status}</span>
              </div>
              <p className="text-slate-500">{inc.notes}</p>
              <p className="text-slate-400">{new Date(inc.createdAt).toLocaleString()}</p>
              {inc.resolutionNotes && <p className="text-emerald-700">Resolution: {inc.resolutionNotes}</p>}
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function ActivityTab({ activity }: { activity: Loadable<AdminAuditLogEntry[]> }) {
  if (activity.loading) return <SectionCard title="Activity Timeline" icon={FileClock}><LoadingState /></SectionCard>;
  if (activity.error) {
    return (
      <SectionCard title="Activity Timeline" icon={FileClock}>
        <ErrorState text={activity.error.includes('403') || activity.error.toLowerCase().includes('permission') ? "Your role doesn't have access to the platform audit log." : activity.error} />
      </SectionCard>
    );
  }
  const data = activity.data ?? [];
  return (
    <SectionCard title="Activity Timeline" icon={FileClock}>
      {data.length === 0 ? (
        <EmptyState text="No recorded actions by this user yet." />
      ) : (
        <div className="space-y-2">
          {data.map((log) => (
            <div key={log.id} className="flex items-start justify-between bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-xs">
              <div>
                <p className="font-semibold text-slate-800">{log.action}</p>
                <p className="text-slate-400">{new Date(log.createdAt).toLocaleString()} · {log.entityType}</p>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                log.success ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}>{log.success ? 'Success' : 'Failed'}</span>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function NotesTab({ notes, userId, onAdded }: { notes: Loadable<AdminUserNote[]>; userId: string; onAdded: () => void }) {
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await addUserNote(userId, text.trim());
      setText('');
      onAdded();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add note');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SectionCard title="Internal Notes" icon={StickyNote}>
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
      {error && <ErrorState text={error} />}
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
  );
}
