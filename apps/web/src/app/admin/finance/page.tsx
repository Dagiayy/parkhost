"use client";

import { useState } from 'react';
import { 
  DollarSign, Download, Filter, Search, 
  ArrowUpRight, ArrowDownRight, CreditCard, 
  Smartphone, Banknote, CheckCircle, Clock, 
  XCircle, FileText, Briefcase, RefreshCcw, MoreVertical,
  Settings
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const revenueData = [
  { name: 'Mon', revenue: 4000, commission: 600 },
  { name: 'Tue', revenue: 3000, commission: 450 },
  { name: 'Wed', revenue: 5000, commission: 750 },
  { name: 'Thu', revenue: 2780, commission: 417 },
  { name: 'Fri', revenue: 6890, commission: 1033 },
  { name: 'Sat', revenue: 8390, commission: 1258 },
  { name: 'Sun', revenue: 7490, commission: 1123 },
];

const mockTransactions = [
  { id: 'TXN-001', booking: 'BK-90210', user: 'Betty Abebe', operator: 'SecurePark LLC', amount: '$8.00', method: 'Mobile Money', status: 'Successful', date: 'Today, 14:05' },
  { id: 'TXN-002', booking: 'BK-90211', user: 'Dagmawi T.', operator: 'CityCenter Parking', amount: '$24.00', method: 'Bank Transfer', status: 'Pending', date: 'Today, 13:30' },
  { id: 'TXN-003', booking: 'BK-90209', user: 'John Doe', operator: 'Metro Lots', amount: '$5.00', method: 'Cash', status: 'Successful', date: 'Today, 09:15' },
  { id: 'TXN-004', booking: 'BK-90208', user: 'Jane Smith', operator: 'Abebe Garage', amount: '$15.00', method: 'Credit Card', status: 'Failed', date: 'Yesterday, 18:05' },
  { id: 'TXN-005', booking: 'REF-001', user: 'Jane Smith', operator: 'Abebe Garage', amount: '-$15.00', method: 'Credit Card', status: 'Refunded', date: 'Yesterday, 19:00' },
];

export default function FinanceManagement() {
  const [activeTab, setActiveTab] = useState('transactions');
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Finance & Payments</h1>
          <p className="text-slate-500 mt-1 text-sm">Monitor platform revenue, operator settlements, and transaction history.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Download className="w-4 h-4" />
            Export Report
          </button>
          <button className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Settings className="w-4 h-4" />
            Platform Fees
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Revenue (30d)" value="$342,000" trend="+12%" icon={DollarSign} color="text-emerald-600" bg="bg-emerald-50" />
        <KpiCard title="Platform Commission" value="$51,300" trend="+15%" icon={ArrowUpRight} color="text-indigo-600" bg="bg-indigo-50" />
        <KpiCard title="Pending Settlements" value="$12,450" trend="14 Operators" icon={Briefcase} color="text-amber-600" bg="bg-amber-50" />
        <KpiCard title="Refunds Processed" value="$1,240" trend="-2%" icon={RefreshCcw} color="text-slate-600" bg="bg-slate-100" />
      </div>

      {/* Charts Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-6 hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-bold text-slate-800 text-sm">Revenue vs Commission</h3>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full">Last 7 Days</span>
        </div>
        <div className="h-64 w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevFin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorCom" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} tickFormatter={(val) => `$${val/1000}k`} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
              <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRevFin)" name="Gross Revenue" />
              <Area type="monotone" dataKey="commission" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorCom)" name="Platform Commission" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-slate-100/50 p-1 rounded-xl w-fit border border-slate-200">
        <TabButton active={activeTab === 'transactions'} onClick={() => setActiveTab('transactions')} icon={DollarSign} label="All Transactions" />
        <TabButton active={activeTab === 'settlements'} onClick={() => setActiveTab('settlements')} icon={Briefcase} label="Operator Settlements" />
        <TabButton active={activeTab === 'cash'} onClick={() => setActiveTab('cash')} icon={Banknote} label="Cash Reconciliation" />
      </div>

      {/* Transactions Tab */}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in">
          <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row gap-4 bg-slate-50/50">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search by TXN ID, Booking ID, or User..." 
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <select className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-white">
                <option value="">All Methods</option>
                <option value="mobile">Mobile Money</option>
                <option value="bank">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="card">Credit Card</option>
              </select>
              <select className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-white">
                <option value="">All Statuses</option>
                <option value="success">Successful</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
              <button className="flex items-center justify-center w-10 h-10 border border-slate-200 text-slate-600 rounded-lg hover:bg-white bg-slate-50 transition-colors">
                <Filter className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-white border-b border-slate-200 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4">Transaction Details</th>
                  <th className="px-6 py-4">Booking & User</th>
                  <th className="px-6 py-4">Operator</th>
                  <th className="px-6 py-4">Method & Amount</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mockTransactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900">{txn.id}</div>
                      <div className="text-[10px] font-semibold text-slate-400 mt-0.5">{txn.date}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-emerald-700 hover:underline cursor-pointer">{txn.booking}</div>
                      <div className="text-xs font-medium text-slate-600 mt-0.5">{txn.user}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded border border-indigo-100 inline-block">
                        {txn.operator}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className={`font-extrabold text-lg ${txn.amount.startsWith('-') ? 'text-rose-600' : 'text-slate-900'}`}>{txn.amount}</div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                          <MethodIcon method={txn.method} />
                          {txn.method}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={txn.status} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="View Receipt">
                          <FileText className="w-4 h-4" />
                        </button>
                        {txn.status === 'Successful' && (
                          <button className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors" title="Refund">
                            <RefreshCcw className="w-4 h-4" />
                          </button>
                        )}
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

      {/* Settlements Tab */}
      {activeTab === 'settlements' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center animate-in fade-in">
          <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 mb-2">Operator Settlements Hub</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            Review and approve payouts to operators, generate settlement reports, and configure automated schedules (Phase 2).
          </p>
          <button className="px-4 py-2 bg-emerald-600 text-white font-semibold text-sm rounded-lg hover:bg-emerald-700 transition-colors">
            Run Settlement Cycle
          </button>
        </div>
      )}

      {/* Cash Reconciliation Tab */}
      {activeTab === 'cash' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center animate-in fade-in">
          <Banknote className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 mb-2">Cash Reconciliation</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            Reconcile cash collected by parking attendants at facilities. Compare physical cash deposits with system booking records.
          </p>
          <button className="px-4 py-2 bg-slate-900 text-white font-semibold text-sm rounded-lg hover:bg-slate-800 transition-colors">
            Start Reconciliation
          </button>
        </div>
      )}
    </div>
  );
}

function KpiCard({ title, value, trend, icon: Icon, color, bg }: { title: string, value: string, trend: string, icon: React.ElementType, color: string, bg: string }) {
  const isPositive = trend.startsWith('+');
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 flex flex-col justify-between hover:border-slate-300 transition-colors cursor-default">
      <div className="flex justify-between items-start mb-2">
        <div className={`p-3 rounded-xl ${bg} ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${isPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
          {trend}
        </span>
      </div>
      <div>
        <p className="text-3xl font-extrabold text-slate-900 tracking-tight">{value}</p>
        <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider mt-1">{title}</h3>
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

function MethodIcon({ method }: { method: string }) {
  if (method === 'Mobile Money') return <Smartphone className="w-3.5 h-3.5" />;
  if (method === 'Cash') return <Banknote className="w-3.5 h-3.5" />;
  return <CreditCard className="w-3.5 h-3.5" />;
}

function StatusBadge({ status }: { status: string }) {
  let color = 'bg-slate-100 text-slate-700 border-slate-200';
  let Icon = Clock;

  if (status === 'Successful') {
    color = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    Icon = CheckCircle;
  } else if (status === 'Pending') {
    color = 'bg-amber-50 text-amber-700 border-amber-200';
    Icon = Clock;
  } else if (status === 'Failed') {
    color = 'bg-rose-50 text-rose-700 border-rose-200';
    Icon = XCircle;
  } else if (status === 'Refunded') {
    color = 'bg-slate-100 text-slate-600 border-slate-300';
    Icon = RefreshCcw;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border shadow-sm ${color}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}
