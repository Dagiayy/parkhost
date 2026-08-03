"use client";

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Briefcase, Search, ShieldCheck,
  Clock, FileText, CheckCircle, XCircle,
  Building2, Banknote, Loader2, Settings2, LayoutGrid, DollarSign, ArrowUpDown, Plus
} from 'lucide-react';
import { ApiError } from '@/lib/api';
import { listCompanies, updateCompanyStatus, Company, CompanyStatus } from '@/lib/companies';
import { getOperatorEarningsReport, OperatorEarningsRow } from '@/lib/reports';
import { ManageOperatorModal } from '@/components/ManageOperatorModal';

type SortField = 'createdAt' | 'revenue' | 'facilities';

export default function OperatorManagement() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'operators' | 'applications'>('operators');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | CompanyStatus>('');
  const [minCommission, setMinCommission] = useState('');
  const [maxCommission, setMaxCommission] = useState('');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [earnings, setEarnings] = useState<OperatorEarningsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingOn, setActingOn] = useState<string | null>(null);
  const [editing, setEditing] = useState<Company | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [data, earningsData] = await Promise.all([
        listCompanies(),
        getOperatorEarningsReport().catch(() => [] as OperatorEarningsRow[]),
      ]);
      setCompanies(data.companies);
      setEarnings(earningsData);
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

  async function changeStatus(id: string, status: CompanyStatus) {
    setActingOn(id);
    try {
      await updateCompanyStatus(id, status);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update operator status');
    } finally {
      setActingOn(null);
    }
  }

  const revenueByCompany = useMemo(() => new Map(earnings.map((e) => [e.companyId, e.grossAmount])), [earnings]);
  const totalFacilitiesManaged = useMemo(() => companies.reduce((sum, c) => sum + (c._count?.facilities ?? 0), 0), [companies]);
  const totalRevenue30d = useMemo(() => earnings.reduce((sum, e) => sum + e.grossAmount, 0), [earnings]);

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  }

  const filtered = useMemo(() => {
    const minRate = minCommission ? Number(minCommission) / 100 : undefined;
    const maxRate = maxCommission ? Number(maxCommission) / 100 : undefined;
    const result = companies.filter((c) => {
      const search = searchTerm.toLowerCase();
      const matchesSearch =
        !search ||
        c.name.toLowerCase().includes(search) ||
        c.owner?.name?.toLowerCase().includes(search) ||
        c.owner?.email?.toLowerCase().includes(search) ||
        (c.owner?.phone ?? '').toLowerCase().includes(search);
      if (!matchesSearch) return false;
      if (statusFilter && c.status !== statusFilter) return false;
      const rate = parseFloat(c.commissionRate);
      if (minRate !== undefined && rate < minRate) return false;
      if (maxRate !== undefined && rate > maxRate) return false;
      return true;
    });

    const sorted = [...result].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'createdAt') cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      else if (sortField === 'revenue') cmp = (revenueByCompany.get(a.id) ?? 0) - (revenueByCompany.get(b.id) ?? 0);
      else if (sortField === 'facilities') cmp = (a._count?.facilities ?? 0) - (b._count?.facilities ?? 0);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return sorted;
  }, [companies, searchTerm, statusFilter, minCommission, maxCommission, sortField, sortDir, revenueByCompany]);

  const pending = filtered.filter((c) => c.status === 'PENDING');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Operator Management</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage parking companies and review pending applications.</p>
        </div>
        <button
          onClick={() => router.push('/admin/operators/new')}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-lg shadow-sm"
        >
          <Plus className="w-4 h-4" /> Create Operator
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard title="Total Operators" value={String(companies.length)} icon={Briefcase} color="text-indigo-500" bg="bg-indigo-50" />
        <KpiCard title="Active Companies" value={String(companies.filter((c) => c.status === 'ACTIVE').length)} icon={Building2} color="text-blue-500" bg="bg-blue-50" />
        <KpiCard title="Pending Applications" value={String(companies.filter((c) => c.status === 'PENDING').length)} icon={Clock} color="text-amber-500" bg="bg-amber-50" />
        <KpiCard title="Suspended" value={String(companies.filter((c) => c.status === 'SUSPENDED').length)} icon={Banknote} color="text-rose-500" bg="bg-rose-50" />
        <KpiCard title="Facilities Managed" value={String(totalFacilitiesManaged)} icon={LayoutGrid} color="text-sky-500" bg="bg-sky-50" />
        <KpiCard title="Revenue (30 days)" value={`${totalRevenue30d.toFixed(0)} ETB`} icon={DollarSign} color="text-emerald-500" bg="bg-emerald-50" />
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
          <div className="p-4 border-b border-slate-100 flex flex-col gap-3 bg-slate-50/50">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by company, owner name, email, or phone..."
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="border border-slate-200 text-slate-700 text-xs rounded-lg px-3 py-2 outline-none focus:border-emerald-500 bg-white font-medium">
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="PENDING">Pending</option>
              </select>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>Commission %</span>
                <input type="number" min={0} max={100} placeholder="Min" value={minCommission} onChange={(e) => setMinCommission(e.target.value)} className="w-16 border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-white" />
                <span>–</span>
                <input type="number" min={0} max={100} placeholder="Max" value={maxCommission} onChange={(e) => setMaxCommission(e.target.value)} className="w-16 border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-white" />
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-white border-b border-slate-200 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4">Operator Info</th>
                  <th className="px-6 py-4">Owner</th>
                  <th className="px-6 py-4">Commission</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 cursor-pointer select-none" onClick={() => toggleSort('createdAt')}>
                    <span className="inline-flex items-center gap-1">Created <ArrowUpDown className="w-3 h-3" /></span>
                  </th>
                  <th className="px-6 py-4 cursor-pointer select-none" onClick={() => toggleSort('facilities')}>
                    <span className="inline-flex items-center gap-1">Facilities <ArrowUpDown className="w-3 h-3" /></span>
                  </th>
                  <th className="px-6 py-4 cursor-pointer select-none" onClick={() => toggleSort('revenue')}>
                    <span className="inline-flex items-center gap-1">Revenue (30d) <ArrowUpDown className="w-3 h-3" /></span>
                  </th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((op) => (
                  <tr key={op.id} onClick={() => router.push(`/admin/operators/${op.id}`)} className="hover:bg-slate-50 transition-colors group cursor-pointer">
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
                      <div className="text-sm font-semibold text-slate-700">{op.owner?.name}</div>
                      <div className="text-xs text-slate-400">{op.owner?.email}</div>
                    </td>
                    <td className="px-6 py-4 text-sm font-mono text-slate-700">
                      {(parseFloat(op.commissionRate) * 100).toFixed(0)}%
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={op.status} />
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-500">
                      {new Date(op.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-700">
                      {op._count?.facilities ?? '—'}
                    </td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-700">
                      {(revenueByCompany.get(op.id) ?? 0).toFixed(0)} ETB
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); setEditing(op); }}
                          className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
                        >
                          <Settings2 className="w-3.5 h-3.5" /> Manage
                        </button>
                        {op.status !== 'ACTIVE' && (
                          <button
                            disabled={actingOn === op.id}
                            onClick={(e) => { e.stopPropagation(); changeStatus(op.id, 'ACTIVE'); }}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                          >
                            {op.status === 'PENDING' ? 'Approve' : 'Reactivate'}
                          </button>
                        )}
                        {op.status !== 'SUSPENDED' && (
                          <button
                            disabled={actingOn === op.id}
                            onClick={(e) => { e.stopPropagation(); changeStatus(op.id, 'SUSPENDED'); }}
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
                    <td colSpan={8} className="px-6 py-10 text-center text-slate-400 text-sm">No operators found.</td>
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
                  <div className="text-sm text-slate-500 font-medium">Owner: {app.owner?.name} ({app.owner?.email})</div>
                  <div className="text-xs text-slate-400 mt-1">Submitted {new Date(app.createdAt).toLocaleString()}</div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  disabled={actingOn === app.id}
                  onClick={() => changeStatus(app.id, 'SUSPENDED')}
                  className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-semibold text-sm rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  Reject
                </button>
                <button
                  disabled={actingOn === app.id}
                  onClick={() => changeStatus(app.id, 'ACTIVE')}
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

      {editing && (
        <ManageOperatorModal
          company={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await load();
          }}
        />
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
