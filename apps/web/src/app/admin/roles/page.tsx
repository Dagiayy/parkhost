"use client";

import { useState } from 'react';
import { 
  Shield, Users, Plus, CheckCircle2, 
  Settings, Lock, Search, Filter, Key, FileText, X
} from 'lucide-react';

const mockRoles = [
  { id: 'RL-01', name: 'Super Administrator', users: 3, description: 'Full access to all system features.' },
  { id: 'RL-02', name: 'Operations Administrator', users: 5, description: 'Manage facilities, bookings, and operators.' },
  { id: 'RL-03', name: 'Finance Administrator', users: 2, description: 'Manage pricing, refunds, and settlements.' },
  { id: 'RL-04', name: 'Customer Support Agent', users: 12, description: 'Handle disputes and view bookings.' },
  { id: 'RL-05', name: 'Parking Onboarding Officer', users: 4, description: 'Review operator applications.' },
  { id: 'RL-06', name: 'Reporting-only User', users: 8, description: 'Read-only access to analytics.' },
];

const permissionKeys = [
  { id: 'view_personal_data', label: 'View Personal Data', category: 'Data & Privacy' },
  { id: 'approve_operators', label: 'Approve Parking Operators', category: 'Operations' },
  { id: 'change_prices', label: 'Change Prices', category: 'Finance' },
  { id: 'process_refunds', label: 'Process Refunds', category: 'Finance' },
  { id: 'view_financial_reports', label: 'View Financial Reports', category: 'Analytics' },
  { id: 'suspend_accounts', label: 'Suspend Accounts', category: 'Security' },
  { id: 'export_data', label: 'Export Data (CSV/Excel)', category: 'Analytics' },
  { id: 'modify_settings', label: 'Modify System Settings', category: 'Security' },
];

export default function RolesManagement() {
  const [activeTab, setActiveTab] = useState('roles');
  const [selectedRole, setSelectedRole] = useState(mockRoles[0]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Roles & Permissions</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage access control and define granular permissions for administrative staff.</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            Create Role
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mt-4">
        {/* Roles Sidebar */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[600px]">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-600" />
              Defined Roles
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {mockRoles.map((role) => (
              <button 
                key={role.id}
                onClick={() => setSelectedRole(role)}
                className={`w-full text-left p-3 rounded-lg transition-colors ${
                  selectedRole.id === role.id 
                    ? 'bg-emerald-50 border border-emerald-200' 
                    : 'hover:bg-slate-50 border border-transparent'
                }`}
              >
                <div className="font-bold text-slate-900 text-sm">{role.name}</div>
                <div className={`text-xs mt-1 ${selectedRole.id === role.id ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {role.users} Active Users
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Permissions Matrix Area */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[600px] animate-in fade-in">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{selectedRole.name}</h2>
              <p className="text-sm text-slate-500 mt-1">{selectedRole.description}</p>
            </div>
            <button className="px-4 py-2 bg-slate-100 text-slate-700 font-semibold text-sm rounded-lg hover:bg-slate-200 transition-colors">
              Edit Role Details
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6">
            <h3 className="font-bold text-slate-800 text-sm mb-4 uppercase tracking-wider">Granular Permissions</h3>
            
            <div className="space-y-6">
              {['Security', 'Finance', 'Operations', 'Data & Privacy', 'Analytics'].map((category) => (
                <div key={category} className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">{category}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {permissionKeys.filter(p => p.category === category).map((perm) => {
                      // Mock logic for whether permission is granted based on role
                      const isSuperAdmin = selectedRole.id === 'RL-01';
                      const isGranted = isSuperAdmin || 
                        (selectedRole.id === 'RL-03' && category === 'Finance') ||
                        (selectedRole.id === 'RL-02' && category === 'Operations') ||
                        (selectedRole.id === 'RL-06' && perm.id === 'view_financial_reports');

                      return (
                        <div key={perm.id} className={`flex items-center justify-between p-3 rounded-lg border ${
                          isGranted ? 'bg-emerald-50/50 border-emerald-100' : 'bg-slate-50 border-slate-100'
                        }`}>
                          <div className="flex items-center gap-2">
                            {isGranted ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <X className="w-4 h-4 text-slate-300" />
                            )}
                            <span className={`text-sm font-semibold ${isGranted ? 'text-emerald-900' : 'text-slate-500'}`}>
                              {perm.label}
                            </span>
                          </div>
                          <ToggleSwitch active={isGranted} disabled={isSuperAdmin} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
             <button className="flex items-center gap-2 px-6 py-2 bg-emerald-600 text-white font-bold text-sm rounded-lg hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-50" disabled={selectedRole.id === 'RL-01'}>
                Save Permissions
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleSwitch({ active, disabled }: { active: boolean, disabled?: boolean }) {
  return (
    <div className={`w-8 h-4 rounded-full flex items-center p-0.5 transition-colors ${
      disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
    } ${active ? 'bg-emerald-500' : 'bg-slate-300'}`}>
      <div className={`w-3 h-3 rounded-full bg-white shadow-sm transition-transform ${active ? 'translate-x-4' : 'translate-x-0'}`}></div>
    </div>
  );
}
