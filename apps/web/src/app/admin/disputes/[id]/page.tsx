"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, MapPin, Phone, Mail, Clock, Camera, X, Loader2, RotateCcw,
  AlertOctagon, MessageSquare, CheckCircle, User, ChevronRight, DollarSign,
  CreditCard, Car, ZoomIn,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';
import {
  getIncident, assignIncident, appendIncidentNote, escalateIncident, resolveIncident,
  reopenIncident, setIncidentPriority, getIncidentActivityLog,
  IncidentDetail, IncidentPriority, IncidentActivityLogEntry,
} from '@/lib/incidents';
import { listAdminUsers, AdminUserListItem } from '@/lib/adminUsers';
import { createRefundRequest } from '@/lib/payments';
import { TYPE_LABELS, StatusBadge, PriorityBadge } from '@/components/DisputeBadges';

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

// The note-append flow (incidents.service.ts::appendIncidentNote) stores every note as a
// suffix on one flat `notes` string ("\n\n[Note by ROLE at ISO_TIMESTAMP]: text") - this
// parses that back into a real, orderable list instead of re-deriving it from nothing.
const NOTE_PATTERN = /\n\n\[Note by (\S+) at ([^\]]+)\]: /g;
function parseNotes(raw: string): { original: string; notes: { role: string; at: string; text: string }[] } {
  const matches = [...raw.matchAll(NOTE_PATTERN)];
  if (matches.length === 0) return { original: raw, notes: [] };
  const original = raw.slice(0, matches[0].index);
  const notes = matches.map((m, i) => {
    const start = (m.index ?? 0) + m[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : raw.length;
    return { role: m[1], at: m[2], text: raw.slice(start, end) };
  });
  return { original, notes };
}

export default function DisputeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { user } = useAuth();

  const incident = useLoadable(() => getIncident(id), [id]);
  const activityLog = useLoadable(() => getIncidentActivityLog(id).then((r) => r.logs), [id]);
  const [assignableUsers, setAssignableUsers] = useState<AdminUserListItem[]>([]);
  useEffect(() => {
    Promise.all([
      listAdminUsers({ role: 'SUPER_ADMIN', pageSize: 20 }).catch(() => ({ users: [] as AdminUserListItem[] })),
      listAdminUsers({ role: 'OPS_ADMIN', pageSize: 20 }).catch(() => ({ users: [] as AdminUserListItem[] })),
      listAdminUsers({ role: 'SUPPORT_AGENT', pageSize: 20 }).catch(() => ({ users: [] as AdminUserListItem[] })),
    ]).then(([a, b, c]) => setAssignableUsers([...a.users, ...b.users, ...c.users]));
  }, []);

  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [lightbox, setLightbox] = useState<string | null>(null);

  function reloadAll() {
    incident.reload();
    activityLog.reload();
  }

  async function run(action: string, fn: () => Promise<unknown>) {
    setBusy(action);
    setActionError(null);
    try {
      await fn();
      reloadAll();
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : `Failed to ${action}`);
    } finally {
      setBusy(null);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (noteText.trim().length < 2) return;
    await run('note', () => appendIncidentNote(id, noteText.trim()));
    setNoteText('');
  }

  async function handleRefund(paymentId: string, amount: number) {
    const reason = window.prompt('Reason for this refund (shown to Finance during approval):', TYPE_LABELS[incident.data!.type]);
    if (!reason || reason.trim().length < 3) return;
    await run('refund', () => createRefundRequest(paymentId, amount, reason.trim()));
    setNotice('Refund request submitted. Amounts at or above the Rule #9 threshold still need separate Finance approval.');
  }

  if (incident.loading) {
    return <div className="max-w-5xl mx-auto py-24 text-center text-slate-400 text-sm font-medium">Loading incident…</div>;
  }
  if (incident.error || !incident.data) {
    return (
      <div className="max-w-5xl mx-auto py-24 text-center">
        <p className="text-rose-600 text-sm font-medium mb-4">{incident.error ?? 'Incident not found'}</p>
        <button onClick={() => router.back()} className="text-slate-500 hover:text-slate-700 text-sm">← Go back</button>
      </div>
    );
  }

  const inc = incident.data;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-500 pb-16">
      <button onClick={() => router.push('/admin/disputes')} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Support & Disputes
      </button>

      <HeaderSection inc={inc} onViewFacility={() => router.push(`/admin/facilities/${inc.facilityId}`)} />

      {actionError && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3 rounded-xl">{actionError}</div>}
      {notice && (
        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm p-3 rounded-xl">
          {notice} <button onClick={() => setNotice(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      <BookingPaymentSection inc={inc} onViewBooking={(bookingNumber) => router.push(`/admin/bookings?search=${encodeURIComponent(bookingNumber)}`)} onRefund={handleRefund} busy={busy === 'refund'} />

      <IssueEvidenceSection inc={inc} onZoom={setLightbox} />

      <ActionsSection
        inc={inc} busy={busy} assignableUsers={assignableUsers}
        onAssign={(userId) => run('assign', () => assignIncident(id, userId))}
        onPriority={(p) => run('priority', () => setIncidentPriority(id, p))}
        onEscalate={() => run('escalate', () => escalateIncident(id))}
        onResolve={() => {
          const notes = window.prompt('Resolution notes (min 5 characters) - this closes the case:');
          if (notes && notes.trim().length >= 5) run('resolve', () => resolveIncident(id, notes.trim()));
        }}
        onReopen={() => run('reopen', () => reopenIncident(id))}
      />

      <TimelineSection inc={inc} activityLog={activityLog} noteText={noteText} setNoteText={setNoteText} onAddNote={handleAddNote} noteBusy={busy === 'note'} />

      {lightbox && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={() => setLightbox(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt="Evidence" className="max-w-full max-h-full rounded-lg" />
          <button onClick={() => setLightbox(null)} className="absolute top-4 right-4 text-white"><X className="w-8 h-8" /></button>
        </div>
      )}
    </div>
  );
}

function SectionCard({ title, icon: Icon, children, action }: { title: string; icon: React.ElementType; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2"><Icon className="w-4 h-4 text-slate-400" /> {title}</h2>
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

// ---------------------------------------------------------------------------
// A. Header & Context
// ---------------------------------------------------------------------------
function HeaderSection({ inc, onViewFacility }: { inc: IncidentDetail; onViewFacility: () => void }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-slate-900">{TYPE_LABELS[inc.type]}</h1>
            <StatusBadge status={inc.status} />
            <PriorityBadge priority={inc.priority} />
          </div>
          <p className="text-xs text-slate-400 font-mono mt-1">{inc.id}</p>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Reported {new Date(inc.createdAt).toLocaleString()}</p>
        </div>
        <button onClick={onViewFacility} className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold h-fit">
          <MapPin className="w-3.5 h-3.5" /> {inc.facility.name} <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
        <Field label="Reporter" value={inc.reporter.name} />
        <Field label="Role" value={inc.reporter.role} />
        <div className="flex gap-3">
          {inc.reporter.phone && <a href={`tel:${inc.reporter.phone}`} className="flex items-center gap-1 text-xs text-emerald-700 hover:underline"><Phone className="w-3.5 h-3.5" /> {inc.reporter.phone}</a>}
          {inc.reporter.email && <a href={`mailto:${inc.reporter.email}`} className="flex items-center gap-1 text-xs text-indigo-700 hover:underline"><Mail className="w-3.5 h-3.5" /> {inc.reporter.email}</a>}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// B. Related Booking & Payment Information
// ---------------------------------------------------------------------------
function BookingPaymentSection({ inc, onViewBooking, onRefund, busy }: {
  inc: IncidentDetail; onViewBooking: (bookingNumber: string) => void; onRefund: (paymentId: string, amount: number) => void; busy: boolean;
}) {
  const booking = inc.linkedBooking;
  const session = inc.linkedSession;
  if (!booking && !session) {
    return (
      <SectionCard title="Related Booking & Payment" icon={CreditCard}>
        <EmptyState text="No booking or walk-in session is linked to this ticket." />
      </SectionCard>
    );
  }

  const payments = booking?.payments ?? session?.payments ?? [];
  const refundablePayment = payments.find((p) => p.status === 'SUCCESSFUL');

  return (
    <SectionCard title="Related Booking & Payment" icon={CreditCard}>
      {booking && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Field label="Booking ID" value={<button onClick={() => onViewBooking(booking.bookingNumber)} className="text-indigo-600 hover:underline font-mono">#{booking.bookingNumber}</button>} />
          <Field label="Booking Status" value={booking.status.replace(/_/g, ' ')} />
          <Field label="Driver" value={<span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-slate-400" /> {booking.driver.name}</span>} />
          <Field label="Vehicle" value={<span className="flex items-center gap-1"><Car className="w-3.5 h-3.5 text-slate-400" /> {booking.vehicle.plateNumber}</span>} />
        </div>
      )}
      {session && !booking && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <Field label="Type" value="Walk-in session (no registered booking)" />
          <Field label="Vehicle Plate" value={session.plateNumber} />
          <Field label="Entry / Exit" value={`${new Date(session.entryTime).toLocaleString()} → ${session.exitTime ? new Date(session.exitTime).toLocaleString() : 'Still parked'}`} />
        </div>
      )}
      <div className="pt-2 border-t border-slate-100">
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Payment Details</p>
        {payments.length === 0 ? <EmptyState text="No payments recorded against this booking/session." /> : (
          <div className="space-y-1.5">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-xs bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-800">{p.amount} ETB</span>
                  <span className="text-slate-500">{p.method.replace('_', ' ')}</span>
                  <span className="text-slate-400 font-mono">{p.providerReference ?? 'No transaction ID'}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${p.status === 'SUCCESSFUL' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>{p.status}</span>
                </div>
                {p.status === 'SUCCESSFUL' && (
                  <button disabled={busy} onClick={() => onRefund(p.id, parseFloat(p.amount))} className="flex items-center gap-1 text-rose-600 hover:text-rose-700 font-bold disabled:opacity-50">
                    {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <DollarSign className="w-3 h-3" />} Approve Refund
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {!refundablePayment && payments.length > 0 && <p className="text-[11px] text-slate-400 mt-1">No successful payment to refund - only a SUCCESSFUL payment can be refunded.</p>}
      </div>
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// C. Issue Description & Evidence
// ---------------------------------------------------------------------------
function IssueEvidenceSection({ inc, onZoom }: { inc: IncidentDetail; onZoom: (url: string) => void }) {
  const { original } = parseNotes(inc.notes);
  return (
    <SectionCard title="Issue Description & Evidence" icon={AlertOctagon}>
      <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-sm text-slate-700 whitespace-pre-wrap">{original}</div>
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><Camera className="w-3.5 h-3.5" /> Evidence ({inc.photoUrls.length})</p>
        {inc.photoUrls.length === 0 ? <EmptyState text="No photos or documents were uploaded with this report." /> : (
          <div className="flex gap-2 flex-wrap">
            {inc.photoUrls.map((url) => (
              <button key={url} onClick={() => onZoom(url)} className="relative w-28 h-20 rounded-lg border border-slate-200 overflow-hidden group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="Evidence" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
                  <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
      {inc.resolutionNotes && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 text-sm text-emerald-800">
          <span className="font-bold">Resolution:</span> {inc.resolutionNotes}
        </div>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// E. Actions (expanded)
// ---------------------------------------------------------------------------
function ActionsSection({ inc, busy, assignableUsers, onAssign, onPriority, onEscalate, onResolve, onReopen }: {
  inc: IncidentDetail; busy: string | null; assignableUsers: AdminUserListItem[];
  onAssign: (userId: string) => void; onPriority: (p: IncidentPriority) => void;
  onEscalate: () => void; onResolve: () => void; onReopen: () => void;
}) {
  return (
    <SectionCard title="Administrative Actions" icon={CheckCircle}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase">Assign / Reassign</label>
          <select
            value={inc.assignedToUserId ?? ''}
            disabled={busy === 'assign'}
            onChange={(e) => e.target.value && onAssign(e.target.value)}
            className="w-full mt-1 px-2 py-2 border border-slate-200 rounded-lg text-sm bg-white"
          >
            <option value="">Unassigned</option>
            {assignableUsers.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold text-slate-400 uppercase">Priority</label>
          <select
            value={inc.priority}
            disabled={busy === 'priority'}
            onChange={(e) => onPriority(e.target.value as IncidentPriority)}
            className="w-full mt-1 px-2 py-2 border border-slate-200 rounded-lg text-sm bg-white"
          >
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
        {inc.status !== 'ESCALATED' && inc.status !== 'RESOLVED' && (
          <ActionButton icon={AlertOctagon} label="Escalate" busy={busy === 'escalate'} onClick={onEscalate} variant="rose" />
        )}
        {inc.status !== 'RESOLVED' && (
          <ActionButton icon={CheckCircle} label="Close Case (Resolve)" busy={busy === 'resolve'} onClick={onResolve} variant="emerald" />
        )}
        {inc.status === 'RESOLVED' && (
          <ActionButton icon={RotateCcw} label="Reopen Case" busy={busy === 'reopen'} onClick={onReopen} />
        )}
        {inc.reporter.phone && (
          <a href={`tel:${inc.reporter.phone}`} className="flex items-center gap-1.5 px-3 py-1.5 border font-bold text-xs rounded-lg bg-white text-slate-700 hover:bg-slate-50 border-slate-200"><Phone className="w-3.5 h-3.5" /> Contact Reporter</a>
        )}
      </div>
      <p className="text-[11px] text-slate-400">This dispute <span className="italic">is</span> the formal incident report (drivers, attendants, and managers all file into the same ticket system) - there&apos;s no separate report to link out to.</p>
    </SectionCard>
  );
}

function ActionButton({ icon: Icon, label, onClick, busy, variant = 'default' }: {
  icon: React.ElementType; label: string; onClick: () => void; busy?: boolean; variant?: 'default' | 'rose' | 'emerald';
}) {
  const colors = variant === 'rose' ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200'
    : variant === 'emerald' ? 'bg-emerald-600 text-white hover:bg-emerald-700 border-emerald-600'
    : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200';
  return (
    <button onClick={onClick} disabled={busy} className={`flex items-center gap-1.5 px-3 py-1.5 border font-bold text-xs rounded-lg transition-colors disabled:opacity-50 ${colors}`}>
      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" />} {label}
    </button>
  );
}

// ---------------------------------------------------------------------------
// D. Communication & Internal Notes Timeline
// ---------------------------------------------------------------------------
function TimelineSection({ inc, activityLog, noteText, setNoteText, onAddNote, noteBusy }: {
  inc: IncidentDetail; activityLog: Loadable<IncidentActivityLogEntry[]>;
  noteText: string; setNoteText: (v: string) => void; onAddNote: (e: React.FormEvent) => void; noteBusy: boolean;
}) {
  const { notes } = parseNotes(inc.notes);

  const timeline = useMemo(() => {
    const noteEvents = notes.map((n) => ({ at: n.at, kind: 'note' as const, role: n.role, text: n.text }));
    const auditEvents = (activityLog.data ?? [])
      .filter((l) => l.action !== 'incident.note_append') // already covered by noteEvents above, avoid duplicating
      .map((l) => ({ at: l.createdAt, kind: 'audit' as const, role: l.actorRole, action: l.action, actorName: l.actor?.name }));
    return [...noteEvents, ...auditEvents].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  }, [notes, activityLog.data]);

  function describeAudit(action: string): string {
    switch (action) {
      case 'incident.file': return 'filed this report';
      case 'incident.assign': return 'assigned this ticket';
      case 'incident.escalate': return 'escalated this ticket';
      case 'incident.resolve': return 'resolved this ticket';
      case 'incident.reopen': return 'reopened this ticket';
      case 'incident.priority_change': return 'changed the priority';
      default: return action;
    }
  }

  return (
    <SectionCard title="Communication & Internal Notes Timeline" icon={MessageSquare}>
      <p className="text-[11px] text-slate-400 -mt-2">A merged, real timeline: notes added by staff, and every status/assignment/priority change (all individually audited) - there is no separate outbound SMS/Push delivery log surfaced here; resolving a case does notify the reporter, but individual delivery isn&apos;t queryable from this screen.</p>
      {activityLog.loading ? <p className="text-xs text-slate-400">Loading activity…</p> : timeline.length === 0 ? <EmptyState text="No activity yet beyond the original report." /> : (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {timeline.map((event, i) => (
            <div key={i} className="flex gap-3 text-xs bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
              <span className="text-slate-400 whitespace-nowrap">{new Date(event.at).toLocaleString()}</span>
              {event.kind === 'note' ? (
                <span className="text-slate-700"><span className="font-bold">{event.role}:</span> {event.text}</span>
              ) : (
                <span className="text-slate-600"><span className="font-bold">{event.actorName ?? event.role}</span> {describeAudit(event.action)}</span>
              )}
            </div>
          ))}
        </div>
      )}
      <form onSubmit={onAddNote} className="flex gap-2 pt-2 border-t border-slate-100">
        <input value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add an internal note…" className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" />
        <button disabled={noteBusy || noteText.trim().length < 2} className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-lg text-xs font-semibold">
          {noteBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageSquare className="w-3.5 h-3.5" />} Add Note
        </button>
      </form>
    </SectionCard>
  );
}
