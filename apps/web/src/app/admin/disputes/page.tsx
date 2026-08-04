"use client";

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Ticket, Search, ShieldAlert, CheckCircle, User,
  MapPin, RefreshCw, Phone, Mail, AlertTriangle,
} from 'lucide-react';
import {
  listIncidents, assignIncident,
  Incident, IncidentStatus, IncidentType, IncidentPriority,
} from '@/lib/incidents';
import { listAdminUsers, AdminUserListItem } from '@/lib/adminUsers';
import { ApiError } from '@/lib/api';
import { TYPE_LABELS, StatusBadge, PriorityBadge } from '@/components/DisputeBadges';

const REPORTER_TYPE_OPTIONS = [
  { value: 'DRIVER', label: 'Driver' },
  { value: 'ONFIELD_ATTENDANT', label: 'Attendant' },
  { value: 'COMPANY_ADMIN', label: 'Operator' },
];

export default function DisputeManagement() {
  const router = useRouter();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | ''>('');
  const [typeFilter, setTypeFilter] = useState<IncidentType | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<IncidentPriority | ''>('');
  const [reporterTypeFilter, setReporterTypeFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [assignableUsers, setAssignableUsers] = useState<AdminUserListItem[]>([]);
  const [quickAssignBusyId, setQuickAssignBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listIncidents({
        status: statusFilter || undefined,
        type: typeFilter || undefined,
        priority: priorityFilter || undefined,
        reporterRole: reporterTypeFilter || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo ? `${dateTo}T23:59:59` : undefined,
        pageSize: 100,
      });
      setIncidents(res.incidents);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, typeFilter, priorityFilter, reporterTypeFilter, dateFrom, dateTo]);

  useEffect(() => {
    // Assignable "support employees" for the quick-assign dropdown - merges the three
    // Admin Dashboard roles that can plausibly own a ticket (assign's own route only
    // admits SUPER_ADMIN/COMPANY_ADMIN/OPS_ADMIN as *actors*, but any of those roles plus
    // SUPPORT_AGENT can be *assigned to* - the target and the actor are different checks).
    Promise.all([
      listAdminUsers({ role: 'SUPER_ADMIN', pageSize: 20 }).catch(() => ({ users: [] as AdminUserListItem[] })),
      listAdminUsers({ role: 'OPS_ADMIN', pageSize: 20 }).catch(() => ({ users: [] as AdminUserListItem[] })),
      listAdminUsers({ role: 'SUPPORT_AGENT', pageSize: 20 }).catch(() => ({ users: [] as AdminUserListItem[] })),
    ]).then(([a, b, c]) => setAssignableUsers([...a.users, ...b.users, ...c.users]));
  }, []);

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

  async function handleQuickAssign(incidentId: string, assignedToUserId: string) {
    if (!assignedToUserId) return;
    setQuickAssignBusyId(incidentId);
    try {
      await assignIncident(incidentId, assignedToUserId);
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to assign');
    } finally {
      setQuickAssignBusyId(null);
    }
  }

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
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by ID, reporter, or facility..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as IncidentType | '')} className="border border-slate-200 text-slate-700 text-xs rounded-lg px-2 py-2 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
            <option value="">All Categories</option>
            {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as IncidentStatus | '')} className="border border-slate-200 text-slate-700 text-xs rounded-lg px-2 py-2 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="ESCALATED">Escalated</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REOPENED">Reopened</option>
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as IncidentPriority | '')} className="border border-slate-200 text-slate-700 text-xs rounded-lg px-2 py-2 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
            <option value="">All Priorities</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select value={reporterTypeFilter} onChange={(e) => setReporterTypeFilter(e.target.value)} className="border border-slate-200 text-slate-700 text-xs rounded-lg px-2 py-2 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
            <option value="">All Reporter Types</option>
            {REPORTER_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="border border-slate-200 text-slate-700 text-xs rounded-lg px-2 py-2 outline-none focus:border-emerald-500 bg-slate-50 font-medium" title="From date" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="border border-slate-200 text-slate-700 text-xs rounded-lg px-2 py-2 outline-none focus:border-emerald-500 bg-slate-50 font-medium" title="To date" />
        </div>
      </div>

      {/* Main Content: Tickets Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 uppercase tracking-wider font-bold">
              <tr>
                <th className="px-4 py-4">Incident</th>
                <th className="px-4 py-4">Priority</th>
                <th className="px-4 py-4">Category & Facility</th>
                <th className="px-4 py-4">Related Booking</th>
                <th className="px-4 py-4">Reporter Contact</th>
                <th className="px-4 py-4">Assignee</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-4 py-4">Last Updated</th>
                <th className="px-4 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={9} className="text-center py-12 text-slate-400 text-sm">Loading incidents...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-12 text-slate-500 text-sm">No incidents found.</td></tr>
              ) : (
                filtered.map((ticket) => {
                  const hoursSinceUpdate = (Date.now() - new Date(ticket.updatedAt).getTime()) / 3_600_000;
                  const stale = ticket.status !== 'RESOLVED' && hoursSinceUpdate > 72;
                  return (
                    <tr key={ticket.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-4 py-4">
                        <div className="font-bold text-slate-900">{ticket.id.slice(0, 8)}...</div>
                        <div className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {ticket.reporter?.name ?? 'Unknown'} ({ticket.reporterRole})
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{new Date(ticket.createdAt).toLocaleString()}</div>
                      </td>
                      <td className="px-4 py-4"><PriorityBadge priority={ticket.priority} /></td>
                      <td className="px-4 py-4">
                        <div className="font-bold text-slate-700">{TYPE_LABELS[ticket.type]}</div>
                        <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 inline-flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3" /> {ticket.facility?.name ?? '—'}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        {ticket.linkedBooking ? (
                          <span className="font-mono text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">#{ticket.linkedBooking.bookingNumber}</span>
                        ) : <span className="text-slate-400 text-xs">—</span>}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600 space-y-0.5">
                        {ticket.reporter?.phone && <div className="flex items-center gap-1"><Phone className="w-3 h-3 text-slate-400" /> {ticket.reporter.phone}</div>}
                        {ticket.reporter?.email && <div className="flex items-center gap-1"><Mail className="w-3 h-3 text-slate-400" /> {ticket.reporter.email}</div>}
                        {!ticket.reporter?.phone && !ticket.reporter?.email && '—'}
                      </td>
                      <td className="px-4 py-4">
                        <select
                          value={ticket.assignedToUserId ?? ''}
                          disabled={quickAssignBusyId === ticket.id}
                          onChange={(e) => handleQuickAssign(ticket.id, e.target.value)}
                          className={`text-xs font-bold px-2 py-1 rounded-full border ${!ticket.assignedToUserId ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-slate-100 text-slate-700 border-slate-200'}`}
                        >
                          <option value="">Unassigned</option>
                          {assignableUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={ticket.status} />
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500">
                        {new Date(ticket.updatedAt).toLocaleDateString()}
                        {stale && <div className="text-rose-600 font-bold flex items-center gap-1 mt-0.5"><AlertTriangle className="w-3 h-3" /> Stale</div>}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <button
                          onClick={() => router.push(`/admin/disputes/${ticket.id}`)}
                          className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs rounded-lg transition-colors"
                        >
                          View / Manage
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
    </div>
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

