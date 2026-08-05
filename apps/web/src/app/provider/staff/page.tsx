"use client";

import { useEffect, useState } from 'react';
import {
  Users, UserPlus, Activity, Power, LogOut,
  Search, Loader2, X, Copy, Check, AlertTriangle, MapPin, Car, Clock, Mail, Phone, Calendar,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { listMyFacilities } from '@/lib/facilities';
import { listFacilitySessions, ParkingSession } from '@/lib/sessions';

interface Attendant {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
}

function elapsed(entryTime: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(entryTime).getTime()) / 60000));
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function StaffManagementPage() {
  const [activeTab, setActiveTab] = useState<'roster' | 'shifts'>('roster');
  const [staff, setStaff] = useState<Attendant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingOn, setActingOn] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selected, setSelected] = useState<Attendant | null>(null);

  const [activeSessions, setActiveSessions] = useState<ParkingSession[]>([]);
  const [shiftsLoading, setShiftsLoading] = useState(false);
  const [shiftsLoaded, setShiftsLoaded] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ attendants: Attendant[] }>('/provider/attendants');
      setStaff(data.attendants);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load staff');
    } finally {
      setLoading(false);
    }
  }

  async function loadActiveShifts() {
    setShiftsLoading(true);
    try {
      const facRes = await listMyFacilities();
      const sessionLists = await Promise.all(
        facRes.facilities.map((f) => listFacilitySessions(f.id).catch(() => ({ sessions: [] }))),
      );
      setActiveSessions(sessionLists.flatMap((r) => r.sessions).filter((s) => s.status === 'ACTIVE'));
    } catch (err) {
      console.error('Failed loading active sessions', err);
    } finally {
      setShiftsLoading(false);
      setShiftsLoaded(true);
    }
  }

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, []);

  useEffect(() => {
    if (activeTab === 'shifts' && !shiftsLoaded) {
      loadActiveShifts();
    }
  }, [activeTab, shiftsLoaded]);

  async function deactivate(id: string) {
    if (!confirm('Deactivate this attendant? They will be signed out everywhere.')) return;
    setActingOn(id);
    try {
      await apiFetch(`/provider/attendants/${id}/deactivate`, { method: 'PATCH' });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to deactivate attendant');
    } finally {
      setActingOn(null);
    }
  }

  async function forceRelogin(id: string) {
    if (!confirm('Force this attendant to re-authenticate on every device?')) return;
    setActingOn(id);
    try {
      await apiFetch(`/provider/attendants/${id}/revoke-sessions`, { method: 'POST' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to revoke sessions');
    } finally {
      setActingOn(null);
    }
  }

  const filtered = staff.filter((s) =>
    [s.name, s.email].some((f) => f.toLowerCase().includes(searchTerm.toLowerCase())),
  );

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Users className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Staff Management</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Manage your attendant roster and monitor active shifts.
          </p>
        </div>
        <div className="relative z-10 mt-6 md:mt-0">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg transition-colors border border-emerald-400"
          >
            <UserPlus className="w-5 h-5 mr-2" />
            Add Employee
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm font-semibold px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">

        {/* Tabs */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div className="flex bg-slate-200/50 dark:bg-slate-800 p-1 rounded-xl w-full md:w-auto">
            <button
              onClick={() => setActiveTab('roster')}
              className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'roster' ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              Staff Roster
            </button>
            <button
              onClick={() => setActiveTab('shifts')}
              className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'shifts' ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              Active Shifts
            </button>
          </div>
          {activeTab === 'roster' && (
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search staff..."
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-emerald-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          )}
        </div>

        {activeTab === 'roster' && (
          loading ? (
            <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
              <Loader2 className="w-5 h-5 animate-spin" /> Loading staff…
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="p-4 pl-6">Employee</th>
                    <th className="p-4">Contact</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Joined</th>
                    <th className="p-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                  {filtered.map((employee) => (
                    <tr key={employee.id} onClick={() => setSelected(employee)} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer">
                      <td className="p-4 pl-6">
                        <div className="font-bold text-slate-900 dark:text-white">{employee.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">{employee.id}</div>
                      </td>
                      <td className="p-4">
                        <div className="text-sm text-slate-700 dark:text-slate-300">{employee.email}</div>
                        {employee.phone && <div className="text-xs text-slate-500 dark:text-slate-400">{employee.phone}</div>}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-md border ${
                          employee.isActive
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                        }`}>
                          {employee.isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-slate-500 dark:text-slate-400">{new Date(employee.createdAt).toLocaleDateString()}</td>
                      <td className="p-4 pr-6 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            disabled={actingOn === employee.id}
                            onClick={(e) => { e.stopPropagation(); forceRelogin(employee.id); }}
                            title="Force re-login on all devices"
                            className="p-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg disabled:opacity-50"
                          >
                            <LogOut className="w-4 h-4" />
                          </button>
                          {employee.isActive && (
                            <button
                              disabled={actingOn === employee.id}
                              onClick={(e) => { e.stopPropagation(); deactivate(employee.id); }}
                              title="Deactivate"
                              className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-600 dark:text-red-400 disabled:opacity-50"
                            >
                              <Power className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-slate-400 text-sm">No attendants yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )
        )}

        {activeTab === 'shifts' && (
          <div className="p-8">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6 flex items-center justify-between">
              <span className="flex items-center"><Activity className="w-5 h-5 mr-2 text-emerald-600 dark:text-emerald-400" /> Currently On Duty</span>
              <button onClick={loadActiveShifts} className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1">
                <Loader2 className={`w-3.5 h-3.5 ${shiftsLoading ? 'animate-spin' : 'hidden'}`} /> Refresh
              </button>
            </h3>
            {shiftsLoading ? (
              <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
                <Loader2 className="w-5 h-5 animate-spin" /> Loading active sessions…
              </div>
            ) : activeSessions.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-12">No attendant currently has a vehicle checked in. Sessions opened via Vehicle Entry will show here in real time.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeSessions.map((session) => (
                  <div key={session.id} className="card-3d border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white text-lg">{session.attendant?.name ?? 'Attendant'}</h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1"><Car className="w-3.5 h-3.5" /> {session.plateNumber}</p>
                      </div>
                      <span className="bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider animate-pulse">Live</span>
                    </div>
                    <div className="space-y-2 mb-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> Facility</span>
                        <span className="font-medium text-slate-900 dark:text-white">{session.facility?.name ?? '—'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Entered</span>
                        <span className="font-medium text-slate-900 dark:text-white">{new Date(session.entryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({elapsed(session.entryTime)} ago)</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500 dark:text-slate-400">Type</span>
                        <span className="font-medium text-slate-900 dark:text-white">{session.bookingId ? 'Reservation' : 'Walk-in'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showAddModal && (
        <AddEmployeeModal
          onClose={() => setShowAddModal(false)}
          onCreated={() => {
            setShowAddModal(false);
            load();
          }}
        />
      )}

      {selected && (
        <EmployeeDetailModal
          employee={selected}
          activeSessionCount={activeSessions.filter((s) => s.attendant?.id === selected.id).length}
          actingOn={actingOn}
          onClose={() => setSelected(null)}
          onForceRelogin={() => forceRelogin(selected.id)}
          onDeactivate={() => { setSelected(null); deactivate(selected.id); }}
        />
      )}
    </div>
  );
}

function EmployeeDetailModal({
  employee,
  activeSessionCount,
  actingOn,
  onClose,
  onForceRelogin,
  onDeactivate,
}: {
  employee: Attendant;
  activeSessionCount: number;
  actingOn: string | null;
  onClose: () => void;
  onForceRelogin: () => void;
  onDeactivate: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white text-lg">{employee.name}</h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{employee.id}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-1 text-xs font-bold rounded-md border ${employee.isActive ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'}`}>
              {employee.isActive ? 'Active' : 'Deactivated'}
            </span>
            {activeSessionCount > 0 && (
              <span className="px-2.5 py-1 text-xs font-bold rounded-md border bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900 flex items-center gap-1">
                <Activity className="w-3 h-3" /> {activeSessionCount} active session{activeSessionCount > 1 ? 's' : ''}
              </span>
            )}
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-lg p-3 text-sm space-y-2">
            <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300"><Mail className="w-3.5 h-3.5 text-slate-400" /> {employee.email}</p>
            {employee.phone && <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300"><Phone className="w-3.5 h-3.5 text-slate-400" /> {employee.phone}</p>}
            <p className="flex items-center gap-2 text-slate-700 dark:text-slate-300"><Calendar className="w-3.5 h-3.5 text-slate-400" /> Joined {new Date(employee.createdAt).toLocaleDateString()}</p>
          </div>

          <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              disabled={actingOn === employee.id}
              onClick={onForceRelogin}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" /> Force Re-login
            </button>
            {employee.isActive && (
              <button
                disabled={actingOn === employee.id}
                onClick={onDeactivate}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-700 dark:text-red-400 font-bold text-xs rounded-lg border border-red-200 dark:border-red-900 disabled:opacity-50"
              >
                <Power className="w-3.5 h-3.5" /> Deactivate
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AddEmployeeModal({ onClose, onCreated }: { onClose: () => void, onCreated: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<{ loginCode: string; pin: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const data = await apiFetch<{ loginCode: string; pin: string }>('/provider/attendants', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone: phone || undefined }),
      });
      setCredentials({ loginCode: data.loginCode, pin: data.pin });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create attendant');
    } finally {
      setSubmitting(false);
    }
  }

  function copy(value: string, key: string) {
    navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{credentials ? 'Attendant Created' : 'Add Employee'}</h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {credentials ? (
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800 dark:text-amber-300 font-semibold">
                These credentials are shown once and cannot be retrieved again. Relay them to the attendant now.
              </p>
            </div>
            <CredentialRow label="Login Code" value={credentials.loginCode} onCopy={() => copy(credentials.loginCode, 'code')} copied={copied === 'code'} />
            <CredentialRow label="Shift-Start PIN" value={credentials.pin} onCopy={() => copy(credentials.pin, 'pin')} copied={copied === 'pin'} />
            <button
              onClick={onCreated}
              className="w-full py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 space-y-4">
            {error && <p className="text-rose-600 dark:text-rose-400 text-xs font-semibold">{error}</p>}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Phone (optional)</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-colors disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Attendant
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function CredentialRow({ label, value, onCopy, copied }: { label: string, value: string, onCopy: () => void, copied: boolean }) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">{label}</label>
      <div className="flex items-center gap-2">
        <span className="flex-1 font-mono text-lg font-bold bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-lg text-slate-800 dark:text-white tracking-wider">{value}</span>
        <button onClick={onCopy} className="p-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
          {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
