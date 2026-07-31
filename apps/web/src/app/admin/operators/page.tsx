"use client";

import { useEffect, useState } from 'react';
import {
  Briefcase, Search, ShieldCheck,
  Clock, FileText, CheckCircle, XCircle,
  Building2, Banknote, Loader2, X, Settings2, MapPin
} from 'lucide-react';
import { ApiError } from '@/lib/api';
import { listCompanies, updateCompanyStatus, updateCompanyDetails, Company, CompanyStatus } from '@/lib/companies';
import { listAdminFacilities, Facility } from '@/lib/facilities';

export default function OperatorManagement() {
  const [activeTab, setActiveTab] = useState<'operators' | 'applications'>('operators');
  const [searchTerm, setSearchTerm] = useState('');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingOn, setActingOn] = useState<string | null>(null);
  const [editing, setEditing] = useState<Company | null>(null);
  const [viewing, setViewing] = useState<Company | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await listCompanies();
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
                  <th className="px-6 py-4">Commission</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Created</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...active, ...suspended, ...pending].map((op) => (
                  <tr key={op.id} onClick={() => setViewing(op)} className="hover:bg-slate-50 transition-colors group cursor-pointer">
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
                    <td colSpan={6} className="px-6 py-10 text-center text-slate-400 text-sm">No operators found.</td>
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

      {viewing && (
        <OperatorDetailModal
          company={viewing}
          onClose={() => setViewing(null)}
          onManage={() => {
            setEditing(viewing);
            setViewing(null);
          }}
        />
      )}
    </div>
  );
}

function OperatorDetailModal({ company, onClose, onManage }: { company: Company; onClose: () => void; onManage: () => void }) {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await listAdminFacilities();
        setFacilities(res.facilities.filter((f) => f.companyId === company.id));
      } catch {
        // Detail panel - a failed facilities fetch just shows an empty list below.
      } finally {
        setLoading(false);
      }
    })();
  }, [company.id]);

  const bank = (company.settlementBankDetails ?? {}) as Record<string, string>;
  const mobile = (company.settlementMobileMoney ?? {}) as Record<string, string>;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold shadow-sm bg-indigo-500">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-lg leading-tight">{company.name}</h2>
              <StatusBadge status={company.status} />
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">Owner</p>
              <p className="font-semibold text-slate-800">{company.owner?.name}</p>
              <p className="text-xs text-slate-500">{company.owner?.email}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">Commission Rate</p>
              <p className="font-semibold text-slate-800">{(parseFloat(company.commissionRate) * 100).toFixed(0)}%</p>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">Team Members</p>
              <p className="font-semibold text-slate-800">{company._count?.members ?? '—'}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">Registered</p>
              <p className="font-semibold text-slate-800">{new Date(company.createdAt).toLocaleDateString()}</p>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Settlement Details</p>
            {bank.bankName || mobile.provider ? (
              <div className="text-xs text-slate-600 space-y-1 bg-slate-50 border border-slate-100 rounded-lg p-3">
                {bank.bankName && <p>Bank: {bank.bankName} · {bank.accountNumber}</p>}
                {mobile.provider && <p>Mobile Money: {mobile.provider} · {mobile.phoneNumber}</p>}
              </div>
            ) : (
              <p className="text-xs text-slate-400">Not configured yet.</p>
            )}
          </div>

          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> Facilities ({facilities.length})
            </p>
            {loading ? (
              <div className="flex items-center justify-center py-6 text-slate-400 text-xs gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading…
              </div>
            ) : facilities.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">No facilities registered under this operator.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {facilities.map((f) => (
                  <div key={f.id} className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-800">{f.name}</p>
                      <p className="text-slate-400">{f.city}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200">
                      {f.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 p-5 border-t border-slate-100">
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 rounded-lg">Close</button>
          <button onClick={onManage} className="px-4 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-2">
            <Settings2 className="w-4 h-4" /> Manage
          </button>
        </div>
      </div>
    </div>
  );
}

function ManageOperatorModal({ company, onClose, onSaved }: { company: Company; onClose: () => void; onSaved: () => void }) {
  const bank = (company.settlementBankDetails ?? {}) as Record<string, string>;
  const mobile = (company.settlementMobileMoney ?? {}) as Record<string, string>;

  const [commissionPct, setCommissionPct] = useState(String(Math.round(parseFloat(company.commissionRate) * 100)));
  const [bankName, setBankName] = useState(bank.bankName ?? '');
  const [accountNumber, setAccountNumber] = useState(bank.accountNumber ?? '');
  const [mobileProvider, setMobileProvider] = useState(mobile.provider ?? '');
  const [mobileNumber, setMobileNumber] = useState(mobile.phoneNumber ?? '');
  const [licenseDocs, setLicenseDocs] = useState(company.licenseDocs.join(', '));
  const [contractDocs, setContractDocs] = useState(company.contractDocs.join(', '));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const parseUrlList = (s: string) => s.split(',').map((u) => u.trim()).filter(Boolean);

  async function handleSave() {
    setSaving(true);
    setErr(null);
    try {
      const rate = parseFloat(commissionPct) / 100;
      if (!Number.isNaN(rate) && rate !== parseFloat(company.commissionRate)) {
        await updateCompanyStatus(company.id, company.status, rate);
      }
      await updateCompanyDetails(company.id, {
        licenseDocs: parseUrlList(licenseDocs),
        contractDocs: parseUrlList(contractDocs),
        settlementBankDetails: bankName || accountNumber ? { bankName, accountNumber } : undefined,
        settlementMobileMoney: mobileProvider || mobileNumber ? { provider: mobileProvider, phoneNumber: mobileNumber } : undefined,
      });
      onSaved();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to save operator details');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-lg">Manage {company.name}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-5">
          {err && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-lg">{err}</div>}

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Commission Rate (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={commissionPct}
              onChange={(e) => setCommissionPct(e.target.value)}
              className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Settlement — Bank</h3>
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Bank name" value={bankName} onChange={(e) => setBankName(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Account number" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Settlement — Mobile Money</h3>
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Provider (e.g. Telebirr)" value={mobileProvider} onChange={(e) => setMobileProvider(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              <input placeholder="Phone number" value={mobileNumber} onChange={(e) => setMobileNumber(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">License Docs (comma-separated URLs)</label>
            <input value={licenseDocs} onChange={(e) => setLicenseDocs(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Contract Docs (comma-separated URLs)</label>
            <input value={contractDocs} onChange={(e) => setContractDocs(e.target.value)} className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>
        <div className="flex justify-end gap-2 p-5 border-t border-slate-100">
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg flex items-center gap-2">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save Changes
          </button>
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
