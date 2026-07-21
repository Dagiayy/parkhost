"use client";

import { useState } from 'react';
import { 
  Users, Search, Filter, Download, MoreVertical, ShieldAlert, 
  CheckCircle2, XCircle, Clock, FileText, Smartphone, Mail,
  Car, History, Shield, Lock, Ban, Activity
} from 'lucide-react';

const mockUsers = [
  { id: 'USR-001', name: 'Betty Abebe', email: 'betty@example.com', phone: '+251 911 234 567', plate: 'AA 12345', status: 'Active', verified: true, riskScore: 'Low', loyalty: 'Gold', joined: '2025-10-12', bookings: 45 },
  { id: 'USR-002', name: 'Dagmawi T.', email: 'dagi@example.com', phone: '+251 922 345 678', plate: 'OR 98765', status: 'Active', verified: true, riskScore: 'Low', loyalty: 'Silver', joined: '2026-01-05', bookings: 12 },
  { id: 'USR-003', name: 'John Doe', email: 'john@example.com', phone: '+1 555 123 4567', plate: 'CA 5XYZ123', status: 'Suspended', verified: false, riskScore: 'High', loyalty: 'Bronze', joined: '2026-03-20', bookings: 2 },
  { id: 'USR-004', name: 'Jane Smith', email: 'jane@example.com', phone: '+44 7700 900077', plate: 'LDN 890', status: 'Blocked', verified: true, riskScore: 'Critical', loyalty: 'None', joined: '2026-02-14', bookings: 0 },
  { id: 'USR-005', name: 'Abebe Bikila', email: 'abebe.b@example.com', phone: '+251 933 456 789', plate: 'ET 11223', status: 'Active', verified: true, riskScore: 'Medium', loyalty: 'Bronze', joined: '2026-05-01', bookings: 5 },
];

export default function UserManagement() {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">User Management</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage registered drivers, monitor activity, and handle account security.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Download className="w-4 h-4" />
            Export Data
          </button>
          <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <ShieldAlert className="w-4 h-4" />
            Risk Report
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Users" value="24,592" icon={Users} color="text-blue-500" bg="bg-blue-50" />
        <KpiCard title="Active Today" value="1,842" icon={Activity} color="text-emerald-500" bg="bg-emerald-50" />
        <KpiCard title="Suspended" value="156" icon={Lock} color="text-amber-500" bg="bg-amber-50" />
        <KpiCard title="Blocked (Fraud)" value="42" icon={Ban} color="text-rose-500" bg="bg-rose-50" />
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by name, phone, email, or vehicle plate..." 
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="blocked">Blocked</option>
            </select>
            <select className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
              <option value="">Loyalty Tier</option>
              <option value="gold">Gold</option>
              <option value="silver">Silver</option>
              <option value="bronze">Bronze</option>
            </select>
            <button className="flex items-center justify-center w-10 h-10 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 uppercase tracking-wider font-bold">
              <tr>
                <th className="px-6 py-4">User Details</th>
                <th className="px-6 py-4">Contact & Vehicle</th>
                <th className="px-6 py-4">Status & Risk</th>
                <th className="px-6 py-4">Loyalty & Activity</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mockUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg shadow-sm border border-emerald-200">
                        {user.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">{user.name}</div>
                        <div className="text-xs font-semibold text-slate-400 mt-0.5">ID: {user.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-slate-600 text-xs font-medium">
                        <Mail className="w-3.5 h-3.5 opacity-70" /> {user.email}
                      </div>
                      <div className="flex items-center gap-2 text-slate-600 text-xs font-medium">
                        <Smartphone className={`w-3.5 h-3.5 ${user.verified ? 'text-emerald-500' : 'text-amber-500'}`} /> 
                        {user.phone}
                      </div>
                      <div className="flex items-center gap-2 text-slate-600 text-xs font-medium">
                        <Car className="w-3.5 h-3.5 opacity-70" /> {user.plate}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-2">
                      <StatusBadge status={user.status} />
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Risk:</span>
                        <RiskBadge score={user.riskScore} />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Tier:</span>
                        <span className={`text-xs font-extrabold ${
                          user.loyalty === 'Gold' ? 'text-yellow-600' : 
                          user.loyalty === 'Silver' ? 'text-slate-500' : 
                          user.loyalty === 'Bronze' ? 'text-amber-700' : 'text-slate-400'
                        }`}>{user.loyalty}</span>
                      </div>
                      <div className="text-xs font-semibold text-slate-600">
                        {user.bookings} Bookings
                      </div>
                      <div className="text-[10px] font-medium text-slate-400">
                        Joined {user.joined}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors tooltip-trigger" title="View Profile">
                        <FileText className="w-4 h-4" />
                      </button>
                      <button className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Booking History">
                        <History className="w-4 h-4" />
                      </button>
                      <button className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Security & Access">
                        <Shield className="w-4 h-4" />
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
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-sm">
          <span className="text-slate-500 font-medium">Showing 1 to 5 of 24,592 users</span>
          <div className="flex gap-1">
            <button className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-400 cursor-not-allowed font-medium">Previous</button>
            <button className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, icon: Icon, color, bg }: { title: string, value: string, icon: React.ElementType, color: string, bg: string }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex items-center gap-4 hover:border-slate-300 transition-colors">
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

function StatusBadge({ status }: { status: string }) {
  let color = 'bg-slate-100 text-slate-700 border-slate-200';
  let Icon = Clock;

  if (status === 'Active') {
    color = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    Icon = CheckCircle2;
  } else if (status === 'Suspended') {
    color = 'bg-amber-50 text-amber-700 border-amber-200';
    Icon = Lock;
  } else if (status === 'Blocked') {
    color = 'bg-rose-50 text-rose-700 border-rose-200';
    Icon = Ban;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border shadow-sm ${color}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}

function RiskBadge({ score }: { score: string }) {
  let color = 'text-slate-500';
  if (score === 'Low') color = 'text-emerald-500';
  if (score === 'Medium') color = 'text-amber-500';
  if (score === 'High') color = 'text-orange-500';
  if (score === 'Critical') color = 'text-rose-600 font-extrabold';

  return (
    <span className={`text-xs font-bold ${color}`}>
      {score}
    </span>
  );
}
