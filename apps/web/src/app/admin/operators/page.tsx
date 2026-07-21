"use client";

import { useState } from 'react';
import { 
  Briefcase, Plus, Search, Filter, ShieldCheck, 
  Clock, FileText, CheckCircle, XCircle, AlertCircle,
  MoreVertical, Building2, User, CreditCard, Star, Banknote
} from 'lucide-react';

const mockOperators = [
  { id: 'OP-101', name: 'SecurePark LLC', type: 'Company', facilities: 12, status: 'Active', commission: '15%', rating: 4.8, revenue: '$45,200', compliance: 'Verified' },
  { id: 'OP-102', name: 'CityCenter Parking', type: 'Company', facilities: 5, status: 'Active', commission: '18%', rating: 4.2, revenue: '$18,900', compliance: 'Verified' },
  { id: 'OP-103', name: 'Abebe Garage', type: 'Individual', facilities: 1, status: 'Suspended', commission: '10%', rating: 3.5, revenue: '$1,200', compliance: 'Expired Docs' },
  { id: 'OP-104', name: 'Metro Lots', type: 'Company', facilities: 3, status: 'Under Review', commission: '15%', rating: 0, revenue: '$0', compliance: 'Pending' },
];

const pendingApplications = [
  { id: 'APP-099', name: 'Capital Valet Services', type: 'Company', submitted: '2 hours ago', docs: '3/3 Uploaded', status: 'Pending Review' },
  { id: 'APP-098', name: 'Yared M.', type: 'Individual', submitted: '1 day ago', docs: '1/3 Uploaded', status: 'Awaiting Info' },
];

export default function OperatorManagement() {
  const [activeTab, setActiveTab] = useState('operators');
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Operator Management</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage parking companies, individual operators, contracts, and applications.</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            Register Operator
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Operators" value="342" icon={Briefcase} color="text-indigo-500" bg="bg-indigo-50" />
        <KpiCard title="Active Companies" value="128" icon={Building2} color="text-blue-500" bg="bg-blue-50" />
        <KpiCard title="Pending Applications" value="14" icon={Clock} color="text-amber-500" bg="bg-amber-50" />
        <KpiCard title="Avg. Commission" value="15.2%" icon={Banknote} color="text-emerald-500" bg="bg-emerald-50" />
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-slate-100/50 p-1 rounded-xl w-fit border border-slate-200">
        <TabButton active={activeTab === 'operators'} onClick={() => setActiveTab('operators')} icon={Briefcase} label="All Operators" />
        <TabButton active={activeTab === 'applications'} onClick={() => setActiveTab('applications')} icon={FileText} label="Applications (14)" />
        <TabButton active={activeTab === 'contracts'} onClick={() => setActiveTab('contracts')} icon={ShieldCheck} label="Contracts & Compliance" />
      </div>

      {/* Main Content Area */}
      {activeTab === 'operators' && (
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
            <div className="flex gap-2">
              <select className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2 outline-none focus:border-emerald-500">
                <option value="">All Types</option>
                <option value="company">Company</option>
                <option value="individual">Individual</option>
              </select>
              <button className="flex items-center justify-center w-10 h-10 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors">
                <Filter className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-white border-b border-slate-200 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4">Operator Info</th>
                  <th className="px-6 py-4 text-center">Facilities</th>
                  <th className="px-6 py-4 text-center">Commission</th>
                  <th className="px-6 py-4">Status & Compliance</th>
                  <th className="px-6 py-4">Performance</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mockOperators.map((op) => (
                  <tr key={op.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shadow-sm ${op.type === 'Company' ? 'bg-indigo-500' : 'bg-blue-500'}`}>
                          {op.type === 'Company' ? <Building2 className="w-5 h-5" /> : <User className="w-5 h-5" />}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-2">
                            {op.name}
                            {op.status === 'Active' && <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-400 mt-0.5">{op.type} • {op.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold">
                        {op.facilities}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center font-bold text-slate-700">
                      {op.commission}
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-2">
                        <StatusBadge status={op.status} />
                        <div className="text-[10px] font-semibold flex items-center gap-1.5 text-slate-500">
                          {op.compliance === 'Verified' ? (
                            <><CheckCircle className="w-3 h-3 text-emerald-500" /> Docs Verified</>
                          ) : op.compliance === 'Expired Docs' ? (
                            <><AlertCircle className="w-3 h-3 text-rose-500" /> Docs Expired</>
                          ) : (
                            <><Clock className="w-3 h-3 text-amber-500" /> Pending Checks</>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1">
                          <Star className={`w-3.5 h-3.5 ${op.rating > 0 ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                          <span className="text-xs font-bold text-slate-700">{op.rating > 0 ? op.rating : 'N/A'}</span>
                        </div>
                        <div className="text-xs font-medium text-slate-500">Rev: {op.revenue}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="View Profile">
                          <FileText className="w-4 h-4" />
                        </button>
                        <button className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Financial Settings">
                          <CreditCard className="w-4 h-4" />
                        </button>
                        <button className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'applications' && (
        <div className="grid grid-cols-1 gap-4 animate-in fade-in">
          {pendingApplications.map((app) => (
            <div key={app.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-slate-900 text-lg">{app.name}</h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">{app.type}</span>
                  </div>
                  <div className="text-sm text-slate-500 font-medium">Submitted {app.submitted} • ID: {app.id}</div>
                  <div className="flex items-center gap-4 mt-3">
                    <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> {app.docs}
                    </span>
                    <span className="text-xs font-semibold text-amber-600 flex items-center gap-1.5 bg-amber-50 px-2 py-1 rounded-md border border-amber-100">
                      <Clock className="w-3.5 h-3.5" /> {app.status}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-semibold text-sm rounded-lg hover:bg-slate-50 transition-colors">
                  Request Info
                </button>
                <button className="px-4 py-2 bg-emerald-600 text-white font-semibold text-sm rounded-lg hover:bg-emerald-700 transition-colors shadow-sm">
                  Review Application
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'contracts' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center animate-in fade-in">
          <ShieldCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 mb-2">Contracts & Compliance System</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            Phase 2 Feature: Automated compliance checks, contract renewal alerts, and performance scoring will be available here.
          </p>
          <button className="px-4 py-2 bg-slate-100 text-slate-600 font-semibold text-sm rounded-lg hover:bg-slate-200 transition-colors">
            Learn More
          </button>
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

function StatusBadge({ status }: { status: string }) {
  let color = 'bg-slate-100 text-slate-700 border-slate-200';
  let Icon = Clock;

  if (status === 'Active') {
    color = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    Icon = CheckCircle;
  } else if (status === 'Suspended') {
    color = 'bg-rose-50 text-rose-700 border-rose-200';
    Icon = XCircle;
  } else if (status === 'Under Review') {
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
