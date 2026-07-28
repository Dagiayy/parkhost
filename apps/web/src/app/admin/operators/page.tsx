"use client";

import { useEffect, useState } from 'react';
import {
  Briefcase, Search, ShieldCheck,
  Clock, FileText, CheckCircle, XCircle,
  Building2, Banknote, Loader2
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';

type CompanyStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';

interface Company {
  id: string;
  name: string;
  status: CompanyStatus;
  createdAt: string;
  owner: { id: string; name: string; email: string };
}

interface CompaniesResponse {
  companies: Company[];
  total: number;
  page: number;
  pageSize: number;
}

export default function OperatorManagement() {
  const [activeTab, setActiveTab] = useState<'operators' | 'applications'>('operators');
  const [searchTerm, setSearchTerm] = useState('');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingOn, setActingOn] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<CompaniesResponse>('/admin/companies?pageSize=100');
      setCompanies(data.companies);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load operators');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, []);

  async function updateStatus(id: string, status: CompanyStatus) {
    setActingOn(id);
    try {
      await apiFetch(`/admin/companies/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update operator status');
    } finally {
      setActingOn(null);
    }
  }

  const filtered = companies.filter((c) => c.name.toLowerCase().includes(searchTerm.toLowerCase()));
  const pending = filtered.filter((c) => c.status === 'PENDING');
  const active = filtered.filter((c) => c.status === 'ACTIVE');
  const suspended = filtered.filter((c) => c.status === 'SUSPENDED');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Operator Management</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage parking companies and review pending applications.</p>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Operators" value={String(companies.length)} icon={Briefcase} color="text-indigo-500" bg="bg-indigo-50" />
        <KpiCard title="Active Companies" value={String(companies.filter((c) => c.status === 'ACTIVE').length)} icon={Building2} color="text-blue-500" bg="bg-blue-50" />
        <KpiCard title="Pending Applications" value={String(companies.filter((c) => c.status === 'PENDING').length)} icon={Clock} color="text-amber-500" bg="bg-amber-50" />
        <KpiCard title="Suspended" value={String(companies.filter((c) => c.status === 'SUSPENDED').length)} icon={Banknote} color="text-rose-500" bg="bg-rose-50" />
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-slate-100/50 p-1 rounded-xl w-fit border border-slate-200">
        <TabButton active={activeTab === 'operators'} onClick={() => setActiveTab('operators')} icon={Briefcase} label="All Operators" />
        <TabButton active={activeTab === 'applications'} onClick={() => setActiveTab('applications')} icon={FileText} label={`Applications (${pending.length})`} />
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading operators…
        </div>
      )}

      {!loading && activeTab === 'operators' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-4 justify-between bg-slate-50/50">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search operators..."
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-white border-b border-slate-200 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4">Operator Info</th>
                  <th className="px-6 py-4">Owner</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Created</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...active, ...suspended, ...pending].map((op) => (
                  <tr key={op.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shadow-sm bg-indigo-500">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-2">
                            {op.name}
                            {op.status === 'ACTIVE' && <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-400 mt-0.5">{op.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold text-slate-700">{op.owner.name}</div>
                      <div className="text-xs text-slate-400">{op.owner.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={op.status} />
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-500">
                      {new Date(op.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {op.status !== 'ACTIVE' && (
                          <button
                            disabled={actingOn === op.id}
                            onClick={() => updateStatus(op.id, 'ACTIVE')}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                          >
                            {op.status === 'PENDING' ? 'Approve' : 'Reactivate'}
                          </button>
                        )}
                        {op.status !== 'SUSPENDED' && (
                          <button
                            disabled={actingOn === op.id}
                            onClick={() => updateStatus(op.id, 'SUSPENDED')}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-400 text-sm">No operators found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && activeTab === 'applications' && (
        <div className="grid grid-cols-1 gap-4 animate-in fade-in">
          {pending.map((app) => (
            <div key={app.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">{app.name}</h3>
                  <div className="text-sm text-slate-500 font-medium">Owner: {app.owner.name} ({app.owner.email})</div>
                  <div className="text-xs text-slate-400 mt-1">Submitted {new Date(app.createdAt).toLocaleString()}</div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  disabled={actingOn === app.id}
                  onClick={() => updateStatus(app.id, 'SUSPENDED')}
                  className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-semibold text-sm rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  Reject
                </button>
                <button
                  disabled={actingOn === app.id}
                  onClick={() => updateStatus(app.id, 'ACTIVE')}
                  className="px-4 py-2 bg-emerald-600 text-white font-semibold text-sm rounded-lg hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  Approve
                </button>
              </div>
            </div>
          ))}
          {pending.length === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center text-slate-400 text-sm">
              No pending applications.
            </div>
          )}
        </div>
      )}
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

function TabButton({ active, onClick, icon: Icon, label }: { active: boolean, onClick: () => void, icon: React.ElementType, label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${
        active
          ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50'
          : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
      }`}
    >
      <Icon className={`w-4 h-4 ${active ? 'text-emerald-600' : 'opacity-70'}`} />
      {label}
    </button>
  );
}

function StatusBadge({ status }: { status: CompanyStatus }) {
  let color = 'bg-slate-100 text-slate-700 border-slate-200';
  let Icon = Clock;

  if (status === 'ACTIVE') {
    color = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    Icon = CheckCircle;
  } else if (status === 'SUSPENDED') {
    color = 'bg-rose-50 text-rose-700 border-rose-200';
    Icon = XCircle;
  } else if (status === 'PENDING') {
    color = 'bg-amber-50 text-amber-700 border-amber-200';
    Icon = Clock;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border shadow-sm ${color}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}
