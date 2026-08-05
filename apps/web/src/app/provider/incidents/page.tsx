"use client";

import { useEffect, useState } from 'react';
import {
  ShieldAlert, Send, CheckCircle2, Clock, AlertTriangle, X, Loader2,
  User, MapPin, MessageSquare, AlertOctagon, RotateCcw
} from 'lucide-react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { ApiError } from '@/lib/api';
import {
  fileIncident,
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
import { useAuth } from '@/context/AuthContext';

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

export default function IncidentsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'new' | 'tracking'>('new');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Incident | null>(null);

  // Report form state
  const [facilityId, setFacilityId] = useState('');
  const [incidentType, setIncidentType] = useState<IncidentType>('VEHICLE_DAMAGE');
  const [linkedBookingId, setLinkedBookingId] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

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

  const loadIncidents = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listIncidents({ pageSize: 100 });
      setIncidents(res.incidents);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'tracking') loadIncidents();
  }, [activeTab]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitMsg(null);
    if (!facilityId || notes.trim().length < 5) {
      setSubmitMsg({ type: 'err', text: 'Select a facility and enter at least 5 characters of notes.' });
      return;
    }
    setSubmitting(true);
    try {
      const fullNotes = plateNumber.trim() ? `[Plate: ${plateNumber.trim()}] ${notes.trim()}` : notes.trim();
      await fileIncident({
        facilityId,
        type: incidentType,
        notes: fullNotes,
        linkedBookingId: linkedBookingId.trim() || undefined,
      });
      setSubmitMsg({ type: 'ok', text: 'Incident reported. Admin/Ops will review it.' });
      setNotes('');
      setPlateNumber('');
      setLinkedBookingId('');
    } catch (err) {
      setSubmitMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Failed to submit report' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-red-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <ShieldAlert className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Incident Management</h1>
          <p className="text-red-100/80 text-lg leading-relaxed">
            Report facility issues, customer disputes, and track ongoing resolutions.
          </p>
        </div>
      </div>

      <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
        {/* Tabs */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex gap-4 items-center">
          <div className="flex bg-slate-200/50 dark:bg-slate-800 p-1 rounded-xl w-full md:w-auto">
            <button
              onClick={() => setActiveTab('new')}
              className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'new' ? 'bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              Report Incident
            </button>
            <button
              onClick={() => setActiveTab('tracking')}
              className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'tracking' ? 'bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              Incident Tracker ({incidents.length})
            </button>
          </div>
        </div>

        {activeTab === 'new' && (
          <form onSubmit={handleSubmit} className="p-8 max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Create New Report</h2>

            {submitMsg && (
              <div className={`mb-6 p-3 rounded-lg text-sm border ${submitMsg.type === 'ok' ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'}`}>
                {submitMsg.text}
              </div>
            )}

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Facility</label>
                <select
                  value={facilityId}
                  onChange={(e) => setFacilityId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-red-500 outline-none text-sm font-semibold"
                >
                  {facilities.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.city})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Type of Incident</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.entries(TYPE_LABELS).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setIncidentType(id as IncidentType)}
                      className={`p-3 text-sm font-bold rounded-xl border-2 transition-all text-left ${
                        incidentType === id
                          ? 'border-red-500 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Related Booking ID (Optional)</label>
                  <input
                    type="text"
                    value={linkedBookingId}
                    onChange={(e) => setLinkedBookingId(e.target.value)}
                    placeholder="Booking UUID, if known"
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-red-500 outline-none font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">License Plate (Optional)</label>
                  <input
                    type="text"
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    placeholder="e.g. AA-12345"
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-red-500 outline-none uppercase font-mono text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Description & Notes</label>
                <textarea
                  required
                  minLength={5}
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Provide a detailed description of what happened..."
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-red-500 outline-none resize-none"
                />
              </div>

              <div className="pt-4 flex justify-end border-t border-slate-100 dark:border-slate-800">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-500/30 transition-all flex items-center disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Send className="w-5 h-5 mr-2" />}
                  {submitting ? 'Submitting…' : 'Submit Report & Notify Admin'}
                </button>
              </div>
            </div>
          </form>
        )}

        {activeTab === 'tracking' && (
          <div className="overflow-x-auto">
            {error && <div className="m-6 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm p-4 rounded-xl">{error}</div>}
            {loading ? (
              <div className="text-center py-12 text-slate-400 text-sm">Loading incidents...</div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="p-4 pl-6">Incident</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Reported By</th>
                    <th className="p-4">Date</th>
                    <th className="p-4 pr-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {incidents.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-12 text-slate-400 text-sm">No incidents reported yet.</td></tr>
                  ) : (
                    incidents.map((inc) => (
                      <tr key={inc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="p-4 pl-6 font-mono font-bold text-slate-900 dark:text-white">{inc.id.slice(0, 8)}...</td>
                        <td className="p-4 font-medium text-slate-700 dark:text-slate-300">{TYPE_LABELS[inc.type]}</td>
                        <td className="p-4"><StatusBadge status={inc.status} /></td>
                        <td className="p-4 text-sm text-slate-600 dark:text-slate-400">{inc.reporter?.name ?? 'Unknown'}</td>
                        <td className="p-4 text-sm text-slate-500 dark:text-slate-400">{new Date(inc.createdAt).toLocaleString()}</td>
                        <td className="p-4 pr-6 text-right">
                          <button onClick={() => setSelected(inc)} className="text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline">View Details</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {selected && (
        <IncidentModal
          incident={selected}
          currentUserId={user?.id}
          onClose={() => setSelected(null)}
          onChanged={async () => {
            setSelected(null);
            await loadIncidents();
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
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function run(action: string, fn: () => Promise<Incident>) {
    setBusy(action);
    setErr(null);
    try {
      await fn();
      onChanged();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : `Failed to ${action}`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white text-lg">{TYPE_LABELS[incident.type]}</h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{incident.id}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          {err && <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs p-3 rounded-lg">{err}</div>}

          <div className="flex items-center gap-2">
            <StatusBadge status={incident.status} />
            <span className="text-xs text-slate-500 dark:text-slate-400">Reported by {incident.reporter?.name ?? 'Unknown'} ({incident.reporterRole}) at {incident.facility?.name ?? '—'}</span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-lg p-3 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
            {incident.notes}
          </div>

          {incident.resolutionNotes && (
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900 rounded-lg p-3 text-sm text-emerald-800 dark:text-emerald-300">
              <span className="font-bold">Resolution:</span> {incident.resolutionNotes}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {!incident.assignedToUserId && currentUserId && (
              <ActionButton icon={User} label="Assign to Me" busy={busy === 'assign'} onClick={() => run('assign', () => assignIncident(incident.id, currentUserId))} />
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
              <ActionButton icon={AlertOctagon} label="Escalate" busy={busy === 'escalate'} onClick={() => run('escalate', () => escalateIncident(incident.id))} variant="rose" />
            )}
            {incident.status !== 'RESOLVED' && (
              <ActionButton
                icon={CheckCircle2}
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
              <ActionButton icon={RotateCcw} label="Reopen" busy={busy === 'reopen'} onClick={() => run('reopen', () => reopenIncident(incident.id))} />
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
      ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 border-rose-200 dark:border-rose-900'
      : variant === 'emerald'
      ? 'bg-emerald-600 text-white hover:bg-emerald-700 border-emerald-600'
      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700';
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

function StatusBadge({ status }: { status: IncidentStatus }) {
  let color = 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  let Icon = Clock;
  if (status === 'OPEN') { color = 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900'; Icon = AlertTriangle; }
  if (status === 'ASSIGNED' || status === 'IN_REVIEW') { color = 'bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900'; Icon = Clock; }
  if (status === 'ESCALATED') { color = 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900 font-extrabold'; Icon = AlertOctagon; }
  if (status === 'RESOLVED') { color = 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'; Icon = CheckCircle2; }
  if (status === 'REOPENED') { color = 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900'; Icon = RotateCcw; }

  return (
    <span className={`px-2.5 py-1 text-xs font-bold rounded-md border inline-flex items-center gap-1 ${color}`}>
      <Icon className="w-3 h-3" />
      {status.replace('_', ' ')}
    </span>
  );
}
