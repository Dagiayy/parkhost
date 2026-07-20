"use client";

import { useState } from 'react';
import { Search, Filter, User, MoreVertical, ShieldAlert, Mail, MapPin } from 'lucide-react';

const mockUsers = [
  { id: 'USR-001', name: 'Alice Johnson', email: 'alice@example.com', type: 'Driver', status: 'Active', joined: 'Oct 12, 2023', bookings: 24, avatar: 'https://ui-avatars.com/api/?name=Alice+Johnson&background=3b82f6&color=fff' },
  { id: 'USR-002', name: 'Bob Smith', email: 'bob.s@example.com', type: 'Provider', status: 'Active', joined: 'Nov 05, 2023', bookings: 142, avatar: 'https://ui-avatars.com/api/?name=Bob+Smith&background=10b981&color=fff' },
  { id: 'USR-003', name: 'Charlie Davis', email: 'charlie.d@example.com', type: 'Driver', status: 'Suspended', joined: 'Jan 22, 2024', bookings: 3, avatar: 'https://ui-avatars.com/api/?name=Charlie+Davis&background=ef4444&color=fff' },
  { id: 'USR-004', name: 'Diana Prince', email: 'diana.p@example.com', type: 'Provider', status: 'Active', joined: 'Feb 14, 2024', bookings: 89, avatar: 'https://ui-avatars.com/api/?name=Diana+Prince&background=10b981&color=fff' },
  { id: 'USR-005', name: 'Evan Wright', email: 'evan.w@example.com', type: 'Driver', status: 'Warning', joined: 'Mar 01, 2024', bookings: 12, avatar: 'https://ui-avatars.com/api/?name=Evan+Wright&background=f59e0b&color=fff' },
];

export default function UserManagement() {
  const [activeTab, setActiveTab] = useState('all');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">User Directory</h1>
          <p className="text-slate-500 mt-1 text-lg">Manage drivers, providers, and account statuses.</p>
        </div>
        <button className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-500/20 flex items-center">
          <User className="w-4 h-4 mr-2" />
          Add Admin User
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        {/* Table Toolbar */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-4 items-center justify-between bg-slate-50/50">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            {['All Users', 'Drivers', 'Providers', 'Suspended'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab.toLowerCase())}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab.toLowerCase() ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search name, email, ID..."
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow"
              />
            </div>
            <button className="p-2 border border-slate-200 bg-white rounded-xl text-slate-500 hover:bg-slate-50 transition-colors">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6">User</th>
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6">Type</th>
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6">Status</th>
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6">Joined Date</th>
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6 text-right">Bookings</th>
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mockUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="py-4 px-6">
                    <div className="flex items-center">
                      <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full" />
                      <div className="ml-4">
                        <div className="font-medium text-slate-900">{user.name}</div>
                        <div className="text-sm text-slate-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                      user.type === 'Provider' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}>
                      {user.type}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center text-sm font-medium ${
                      user.status === 'Active' ? 'text-emerald-600' :
                      user.status === 'Warning' ? 'text-amber-600' : 'text-red-600'
                    }`}>
                      {user.status === 'Active' && <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2"></span>}
                      {user.status === 'Warning' && <span className="w-2 h-2 rounded-full bg-amber-500 mr-2"></span>}
                      {user.status === 'Suspended' && <span className="w-2 h-2 rounded-full bg-red-500 mr-2"></span>}
                      {user.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-sm text-slate-600">{user.joined}</td>
                  <td className="py-4 px-6 text-sm font-medium text-slate-900 text-right">{user.bookings}</td>
                  <td className="py-4 px-6 text-right">
                    <button className="text-slate-400 hover:text-slate-600 transition-colors opacity-0 group-hover:opacity-100">
                      <MoreVertical className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50/50 text-sm">
          <span className="text-slate-500">Showing 1 to 5 of 15,000 entries</span>
          <div className="flex gap-1">
            <button className="px-3 py-1 bg-white border border-slate-200 rounded-md text-slate-500 hover:bg-slate-50 disabled:opacity-50">Previous</button>
            <button className="px-3 py-1 bg-indigo-600 text-white rounded-md font-medium">1</button>
            <button className="px-3 py-1 bg-white border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50">2</button>
            <button className="px-3 py-1 bg-white border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50">3</button>
            <span className="px-2 py-1 text-slate-400">...</span>
            <button className="px-3 py-1 bg-white border border-slate-200 rounded-md text-slate-500 hover:bg-slate-50">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
