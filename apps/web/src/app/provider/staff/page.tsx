"use client";

import { useState } from 'react';
import { 
  Users, UserPlus, Shield, Activity, Power, Settings, 
  CheckCircle, XCircle, Search
} from 'lucide-react';

export default function StaffManagementPage() {
  const [activeTab, setActiveTab] = useState<'roster' | 'shifts'>('roster');

  const staff = [
    { id: 'ST-001', name: 'John Davis', role: 'Attendant', status: 'Active', pin: '****' },
    { id: 'ST-002', name: 'Maria Garcia', role: 'Guard', status: 'Active', pin: '****' },
    { id: 'ST-003', name: 'Robert Fox', role: 'Attendant', status: 'Inactive', pin: '****' },
  ];

  const activeShifts = [
    { id: 'SH-992', staff: 'John Davis', location: 'Downtown Garage', startedAt: '08:00 AM', status: 'On Duty' },
    { id: 'SH-993', staff: 'Maria Garcia', location: 'Airport Terminal A', startedAt: '07:30 AM', status: 'On Duty' },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Users className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Staff Management</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Manage your employee roster, assign roles, and monitor active shifts.
          </p>
        </div>
        <div className="relative z-10 mt-6 md:mt-0">
          <button className="flex items-center px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg transition-colors border border-emerald-400">
            <UserPlus className="w-5 h-5 mr-2" />
            Add Employee
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        
        {/* Tabs */}
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex gap-4 items-center">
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
        </div>

        {activeTab === 'roster' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white border-b border-slate-100 text-sm font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="p-4 pl-6">Employee</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Login PIN</th>
                  <th className="p-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {staff.map((employee) => (
                  <tr key={employee.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 pl-6">
                      <div className="font-bold text-slate-900">{employee.name}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">{employee.id}</div>
                    </td>
                    <td className="p-4">
                      <span className="flex items-center text-sm font-medium text-slate-700">
                        <Shield className="w-4 h-4 mr-2 text-emerald-500" />
                        {employee.role}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-md border ${
                        employee.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {employee.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="font-mono bg-slate-100 px-2 py-1 rounded text-slate-600 text-sm">{employee.pin}</span>
                      <button className="text-xs text-emerald-600 hover:underline ml-2 font-medium">Reset</button>
                    </td>
                    <td className="p-4 pr-6 text-right">
                      <div className="flex justify-end gap-2">
                        <button title="Edit" className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg"><Settings className="w-4 h-4" /></button>
                        <button title={employee.status === 'Active' ? 'Deactivate' : 'Activate'} className={`p-1.5 rounded-lg ${employee.status === 'Active' ? 'bg-red-50 hover:bg-red-100 text-red-600' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600'}`}>
                          <Power className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
          </div>
        )}
      </div>
    </div>
  );
}
