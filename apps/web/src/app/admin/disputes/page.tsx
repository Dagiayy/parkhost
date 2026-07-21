"use client";

import { useState } from 'react';
import { 
  AlertOctagon, MessageSquare, Ticket, Filter, 
  Search, ShieldAlert, CheckCircle, Clock, Plus,
  User, MapPin, DollarSign, Camera, FileText, XCircle
} from 'lucide-react';

const mockTickets = [
  { id: 'TKT-1042', user: 'Betty Abebe', category: 'Reserved space unavailable', status: 'Open', priority: 'High', assignee: 'Unassigned', created: '10 mins ago', booking: 'BK-90210' },
  { id: 'TKT-1041', user: 'Dagmawi T.', category: 'Incorrect charge', status: 'In Progress', priority: 'Medium', assignee: 'Sarah J.', created: '2 hours ago', booking: 'BK-90199' },
  { id: 'TKT-1040', user: 'John Doe', category: 'Vehicle damage', status: 'Escalated', priority: 'Critical', assignee: 'Admin Team', created: '1 day ago', booking: 'BK-90150' },
  { id: 'TKT-1039', user: 'Jane Smith', category: 'Parking location closed', status: 'Resolved', priority: 'High', assignee: 'Mike R.', created: '2 days ago', booking: 'BK-90112' },
  { id: 'TKT-1038', user: 'Abebe Bikila', category: 'Overstay disagreement', status: 'Closed', priority: 'Low', assignee: 'Sarah J.', created: '3 days ago', booking: 'BK-90088' },
];

export default function DisputeManagement() {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Support & Disputes</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage customer complaints, support tickets, and operator disputes.</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            Create Ticket
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Open Tickets" value="24" icon={Ticket} color="text-amber-500" bg="bg-amber-50" />
        <KpiCard title="Unassigned" value="8" icon={User} color="text-rose-500" bg="bg-rose-50" />
        <KpiCard title="Escalated" value="3" icon={ShieldAlert} color="text-indigo-500" bg="bg-indigo-50" />
        <KpiCard title="Resolved (24h)" value="45" icon={CheckCircle} color="text-emerald-500" bg="bg-emerald-50" />
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by ticket ID, user, or booking..." 
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
              <option value="">All Categories</option>
              <option value="space">Space Unavailable</option>
              <option value="charge">Incorrect Charge</option>
              <option value="damage">Vehicle Damage</option>
            </select>
            <select className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="progress">In Progress</option>
              <option value="escalated">Escalated</option>
              <option value="resolved">Resolved</option>
            </select>
            <button className="flex items-center justify-center w-10 h-10 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content: Tickets Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 uppercase tracking-wider font-bold">
              <tr>
                <th className="px-6 py-4">Ticket Details</th>
                <th className="px-6 py-4">Category & Booking</th>
                <th className="px-6 py-4">Assignee</th>
                <th className="px-6 py-4">Status & Priority</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mockTickets.map((ticket) => (
                <tr key={ticket.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-900">{ticket.id}</div>
                    <div className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {ticket.user}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{ticket.created}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-700">{ticket.category}</div>
                    <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 inline-block mt-1">
                      {ticket.booking}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className={`text-xs font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 ${ticket.assignee === 'Unassigned' ? 'bg-rose-50 text-rose-700 border border-rose-100' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                      <User className="w-3 h-3" />
                      {ticket.assignee}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-2">
                      <StatusBadge status={ticket.status} />
                      <PriorityBadge priority={ticket.priority} />
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Message User">
                        <MessageSquare className="w-4 h-4" />
                      </button>
                      <button className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="View Evidence">
                        <Camera className="w-4 h-4" />
                      </button>
                      <button className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors" title="Refund / Compensate">
                        <DollarSign className="w-4 h-4" />
                      </button>
                      <button className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs rounded-lg transition-colors">
                        View Ticket
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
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

function StatusBadge({ status }: { status: string }) {
  let color = 'bg-slate-100 text-slate-600 border-slate-200';
  
  if (status === 'Open') color = 'bg-rose-50 text-rose-700 border-rose-200';
  if (status === 'In Progress') color = 'bg-blue-50 text-blue-700 border-blue-200';
  if (status === 'Escalated') color = 'bg-indigo-50 text-indigo-700 border-indigo-200 font-extrabold';
  if (status === 'Resolved') color = 'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${color}`}>
      {status}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  let color = 'text-slate-400';
  if (priority === 'High') color = 'text-orange-500';
  if (priority === 'Critical') color = 'text-rose-600 font-extrabold flex items-center gap-1';

  return (
    <div className={`text-[10px] font-bold uppercase tracking-wider ${color}`}>
      {priority === 'Critical' && <AlertOctagon className="w-3 h-3" />}
      {priority} Priority
    </div>
  );
}
