"use client";

import { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon, MessageSquare, Ticket, Filter,
  Search, ShieldAlert, CheckCircle, User,
  MapPin, Camera, X, Loader2, RefreshCw, RotateCcw
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';
import {
  listIncidents,
  assignIncident,
  appendIncidentNote,
  escalateIncident,
  resolveIncident,
  reopenIncident,
  Incident,
  IncidentStatus,
  IncidentType,
} from '@/lib/incidents';

const TYPE_LABELS: Record<IncidentType, string> = {
  RESERVED_SPACE_UNAVAILABLE: 'Reserved space unavailable',
  LOCATION_CLOSED: 'Parking location closed',
  INCORRECT_CHARGE: 'Incorrect charge',
  PAYMENT_COMPLETED_BOOKING_NOT_CONFIRMED: 'Payment completed, booking not confirmed',
  VEHICLE_DAMAGE: 'Vehicle damage',
  OVERSTAY_DISAGREEMENT: 'Overstay disagreement',
  STAFF_BEHAVIOR: 'Staff behavior',
  WRONG_LOCATION_INFO: 'Wrong location information',
  SECURITY_CONCERN: 'Security concern',
  GENERAL_DISPUTE: 'General dispute',
};

export default function DisputeManagement() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | ''>('');
  const [typeFilter, setTypeFilter] = useState<IncidentType | ''>('');
  const [selected, setSelected] = useState<Incident | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listIncidents({
        status: statusFilter || undefined,
        type: typeFilter || undefined,
        pageSize: 100,
      });
      setIncidents(res.incidents);
    } catch (err: any) {
      setError(err instanceof ApiError ? err.message : 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter, typeFilter]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return incidents;
    return incidents.filter(
      (i) =>
        i.id.toLowerCase().includes(q) ||
        i.reporter?.name.toLowerCase().includes(q) ||
        i.facility?.name.toLowerCase().includes(q) ||
        TYPE_LABELS[i.type].toLowerCase().includes(q),
    );
  }, [incidents, searchTerm]);

  const openCount = incidents.filter((i) => i.status === 'OPEN').length;
  const unassignedCount = incidents.filter((i) => !i.assignedToUserId).length;
  const escalatedCount = incidents.filter((i) => i.status === 'ESCALATED').length;
  const resolvedCount = incidents.filter((i) => i.status === 'RESOLVED').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Support & Disputes</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage customer complaints, incident reports, and operator disputes.</p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">{error}</div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Open" value={String(openCount)} icon={Ticket} color="text-amber-500" bg="bg-amber-50" />
        <KpiCard title="Unassigned" value={String(unassignedCount)} icon={User} color="text-rose-500" bg="bg-rose-50" />
        <KpiCard title="Escalated" value={String(escalatedCount)} icon={ShieldAlert} color="text-indigo-500" bg="bg-indigo-50" />
        <KpiCard title="Resolved" value={String(resolvedCount)} icon={CheckCircle} color="text-emerald-500" bg="bg-emerald-50" />
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by ID, reporter, or facility..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as IncidentType | '')}
              className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium"
            >
              <option value="">All Categories</option>
              {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as IncidentStatus | '')}
              className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium"
            >
              <option value="">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="ESCALATED">Escalated</option>
              <option value="RESOLVED">Resolved</option>
              <option value="REOPENED">Reopened</option>
            </select>
            <div className="flex items-center justify-center w-10 h-10 border border-slate-200 text-slate-600 rounded-lg">
              <Filter className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content: Tickets Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 uppercase tracking-wider font-bold">
              <tr>
                <th className="px-6 py-4">Incident</th>
                <th className="px-6 py-4">Category & Facility</th>
                <th className="px-6 py-4">Assignee</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="text-center py-12 text-slate-400 text-sm">Loading incidents...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-slate-500 text-sm">No incidents found.</td></tr>
              ) : (
                filtered.map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{ticket.id.slice(0, 8)}...</div>
                      <div className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        {ticket.reporter?.name ?? 'Unknown'} ({ticket.reporterRole})
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{new Date(ticket.createdAt).toLocaleString()}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-700">{TYPE_LABELS[ticket.type]}</div>
                      <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 inline-flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" /> {ticket.facility?.name ?? '—'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className={`text-xs font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 ${!ticket.assignedToUserId ? 'bg-rose-50 text-rose-700 border border-rose-100' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                        <User className="w-3 h-3" />
                        {ticket.assignedToUser?.name ?? 'Unassigned'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setSelected(ticket)}
                        className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs rounded-lg transition-colors"
                      >
                        View / Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <IncidentModal
          incident={selected}
          currentUserId={user?.id}
          onClose={() => setSelected(null)}
          onChanged={async (updated) => {
            setSelected(updated);
            await load();
          }}
        />
      )}
    </div>
  );
}

function IncidentModal({
  incident,
  currentUserId,
  onClose,
  onChanged,
}: {
  incident: Incident;
  currentUserId?: string;
  onClose: () => void;
  onChanged: (updated: Incident) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function run(action: string, fn: () => Promise<Incident>) {
    setBusy(action);
    setErr(null);
    try {
      const updated = await fn();
      onChanged({ ...updated, facility: incident.facility, reporter: incident.reporter, assignedToUser: updated.assignedToUserId === currentUserId ? { id: currentUserId!, name: 'You' } : incident.assignedToUser });
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : `Failed to ${action}`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-slate-900 text-lg">{TYPE_LABELS[incident.type]}</h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{incident.id}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          {err && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-lg">{err}</div>}

          <div className="flex items-center gap-2">
            <StatusBadge status={incident.status} />
            <span className="text-xs text-slate-500">Reported by {incident.reporter?.name ?? 'Unknown'} ({incident.reporterRole}) at {incident.facility?.name ?? '—'}</span>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-sm text-slate-700 whitespace-pre-wrap">
            {incident.notes}
          </div>

          {incident.photoUrls.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-slate-500 uppercase mb-2 flex items-center gap-1"><Camera className="w-3.5 h-3.5" /> Evidence</h4>
              <div className="flex gap-2 flex-wrap">
                {incident.photoUrls.map((url) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer" className="text-xs text-emerald-700 underline break-all">{url}</a>
                ))}
              </div>
            </div>
          )}

          {incident.resolutionNotes && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 text-sm text-emerald-800">
              <span className="font-bold">Resolution:</span> {incident.resolutionNotes}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            {!incident.assignedToUserId && currentUserId && (
              <ActionButton
                icon={User}
                label="Assign to Me"
                busy={busy === 'assign'}
                onClick={() => run('assign', () => assignIncident(incident.id, currentUserId))}
              />
            )}
            <ActionButton
              icon={MessageSquare}
              label="Add Note"
              busy={busy === 'note'}
              onClick={() => {
                const note = window.prompt('Note (min 2 characters):');
                if (note && note.trim().length >= 2) run('note', () => appendIncidentNote(incident.id, note.trim()));
              }}
            />
            {incident.status !== 'ESCALATED' && incident.status !== 'RESOLVED' && (
              <ActionButton
                icon={AlertOctagon}
                label="Escalate"
                busy={busy === 'escalate'}
                onClick={() => run('escalate', () => escalateIncident(incident.id))}
                variant="rose"
              />
            )}
            {incident.status !== 'RESOLVED' && (
              <ActionButton
                icon={CheckCircle}
                label="Resolve"
                busy={busy === 'resolve'}
                onClick={() => {
                  const notes = window.prompt('Resolution notes (min 5 characters):');
                  if (notes && notes.trim().length >= 5) run('resolve', () => resolveIncident(incident.id, notes.trim()));
                }}
                variant="emerald"
              />
            )}
            {incident.status === 'RESOLVED' && (
              <ActionButton
                icon={RotateCcw}
                label="Reopen"
                busy={busy === 'reopen'}
                onClick={() => run('reopen', () => reopenIncident(incident.id))}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionButton({
  icon: Icon,
  label,
  onClick,
  busy,
  variant = 'default',
}: {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
  busy?: boolean;
  variant?: 'default' | 'rose' | 'emerald';
}) {
  const colors =
    variant === 'rose'
      ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200'
      : variant === 'emerald'
      ? 'bg-emerald-600 text-white hover:bg-emerald-700 border-emerald-600'
      : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200';
  return (
    <button
      onClick={onClick}
      disabled={busy}
      className={`flex items-center gap-1.5 px-3 py-1.5 border font-bold text-xs rounded-lg transition-colors disabled:opacity-50 ${colors}`}
    >
      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Icon className="w-3.5 h-3.5" />}
      {label}
    </button>
  );
}

function KpiCard({ title, value, icon: Icon, color, bg }: { title: string, value: string, icon: React.ElementType, color: string, bg: string }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 flex items-center gap-4 hover:border-slate-300 transition-colors cursor-default">
      <div className={`p-3 rounded-xl ${bg} ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-2xl font-extrabold text-slate-900 tracking-tight">{value}</p>
        <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider">{title}</h3>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: IncidentStatus }) {
  let color = 'bg-slate-100 text-slate-600 border-slate-200';
  if (status === 'OPEN') color = 'bg-rose-50 text-rose-700 border-rose-200';
  if (status === 'ASSIGNED' || status === 'IN_REVIEW') color = 'bg-blue-50 text-blue-700 border-blue-200';
  if (status === 'ESCALATED') color = 'bg-indigo-50 text-indigo-700 border-indigo-200 font-extrabold';
  if (status === 'RESOLVED') color = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'REOPENED') color = 'bg-amber-50 text-amber-700 border-amber-200';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${color}`}>
      {status.replace('_', ' ')}
    </span>
  );
}
