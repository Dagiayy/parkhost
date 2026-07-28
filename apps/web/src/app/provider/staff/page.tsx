"use client";

import { useEffect, useState } from 'react';
import {
  Users, UserPlus, Activity, Power, LogOut,
  Search, Loader2, X, Copy, Check, AlertTriangle
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';

interface Attendant {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
}

const activeShifts = [
  { id: 'SH-992', staff: 'John Davis', location: 'Downtown Garage', startedAt: '08:00 AM', status: 'On Duty' },
  { id: 'SH-993', staff: 'Maria Garcia', location: 'Airport Terminal A', startedAt: '07:30 AM', status: 'On Duty' },
];

export default function StaffManagementPage() {
  const [activeTab, setActiveTab] = useState<'roster' | 'shifts'>('roster');
  const [staff, setStaff] = useState<Attendant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingOn, setActingOn] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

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

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, []);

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
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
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
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">

        {/* Tabs */}
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div className="flex bg-slate-200/50 p-1 rounded-xl w-full md:w-auto">
            <button
              onClick={() => setActiveTab('roster')}
              className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'roster' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Staff Roster
            </button>
            <button
              onClick={() => setActiveTab('shifts')}
              className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'shifts' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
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
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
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
                  <tr className="bg-white border-b border-slate-100 text-sm font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="p-4 pl-6">Employee</th>
                    <th className="p-4">Contact</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Joined</th>
                    <th className="p-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map((employee) => (
                    <tr key={employee.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 pl-6">
                        <div className="font-bold text-slate-900">{employee.name}</div>
                        <div className="text-xs text-slate-500 font-mono mt-0.5">{employee.id}</div>
                      </td>
                      <td className="p-4">
                        <div className="text-sm text-slate-700">{employee.email}</div>
                        {employee.phone && <div className="text-xs text-slate-500">{employee.phone}</div>}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-md border ${
                          employee.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}>
                          {employee.isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-slate-500">{new Date(employee.createdAt).toLocaleDateString()}</td>
                      <td className="p-4 pr-6 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            disabled={actingOn === employee.id}
                            onClick={() => forceRelogin(employee.id)}
                            title="Force re-login on all devices"
                            className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg disabled:opacity-50"
                          >
                            <LogOut className="w-4 h-4" />
                          </button>
                          {employee.isActive && (
                            <button
                              disabled={actingOn === employee.id}
                              onClick={() => deactivate(employee.id)}
                              title="Deactivate"
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 disabled:opacity-50"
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
            <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center">
              <Activity className="w-5 h-5 mr-2 text-emerald-600" /> Currently On Duty
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {activeShifts.map(shift => (
                <div key={shift.id} className="border border-slate-200 rounded-xl p-6 shadow-sm relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="font-bold text-slate-900 text-lg">{shift.staff}</h4>
                      <p className="text-sm text-slate-500 font-mono">{shift.id}</p>
                    </div>
                    <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider animate-pulse">Live</span>
                  </div>
                  <div className="space-y-2 mb-6">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Location</span>
                      <span className="font-medium text-slate-900">{shift.location}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Started At</span>
                      <span className="font-medium text-slate-900">{shift.startedAt}</span>
                    </div>
                  </div>
                  <button className="w-full py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 transition-colors">
                    View Activity Log
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-6 text-center">Preview data - live shift tracking is not built yet.</p>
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
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">{credentials ? 'Attendant Created' : 'Add Employee'}</h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {credentials ? (
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800 font-semibold">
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
            {error && <p className="text-rose-600 text-xs font-semibold">{error}</p>}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone (optional)</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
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
      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">{label}</label>
      <div className="flex items-center gap-2">
        <span className="flex-1 font-mono text-lg font-bold bg-slate-100 px-3 py-2 rounded-lg text-slate-800 tracking-wider">{value}</span>
        <button onClick={onCopy} className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors">
          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
