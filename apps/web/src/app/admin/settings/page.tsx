"use client";

import { useState } from 'react';
import { 
  Settings, Shield, Activity, Database, Save, 
  Globe, CreditCard, Car, Bell, Key, Smartphone, 
  Server, Lock, FileText, AlertTriangle
} from 'lucide-react';

const mockAuditLogs = [
  { id: 'LOG-992', user: 'Admin (Dagmawi)', action: 'Changed Hourly Rate', target: 'Global Pricing', time: '10 mins ago', ip: '197.214.22.1' },
  { id: 'LOG-991', user: 'System', action: 'Failed Login Attempt', target: 'User: admin_jane', time: '1 hr ago', ip: '185.10.2.44' },
  { id: 'LOG-990', user: 'Support (Sarah)', action: 'Processed Refund', target: 'Booking BK-90208', time: '2 hrs ago', ip: '10.0.0.15' },
  { id: 'LOG-989', user: 'Admin (Betty)', action: 'Approved Operator', target: 'SecurePark LLC', time: '5 hrs ago', ip: '197.214.22.3' },
];

export default function SystemSettings() {
  const [activeTab, setActiveTab] = useState('platform');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">System Settings & Security</h1>
          <p className="text-slate-500 mt-1 text-sm">Configure core platform rules, security policies, and monitor system activity.</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Save className="w-4 h-4" />
            Save Settings
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-slate-100/50 p-1 rounded-xl w-fit border border-slate-200 mb-6">
        <TabButton active={activeTab === 'platform'} onClick={() => setActiveTab('platform')} icon={Settings} label="Platform Rules" />
        <TabButton active={activeTab === 'security'} onClick={() => setActiveTab('security')} icon={Shield} label="Security & Auth" />
        <TabButton active={activeTab === 'audit'} onClick={() => setActiveTab('audit')} icon={Activity} label="Audit Logs" />
        <TabButton active={activeTab === 'data'} onClick={() => setActiveTab('data')} icon={Database} label="Backups & Data" />
      </div>

      {activeTab === 'platform' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <Clock className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-800 text-sm">Booking & Grace Periods</h3>
            </div>
            <div className="p-6 space-y-5">
              <InputGroup label="Pre-booking Buffer" suffix="Mins" defaultValue="15" helpText="Time before a space is marked reserved." />
              <InputGroup label="Arrival Grace Period" suffix="Mins" defaultValue="30" helpText="Time allowed for late arrivals before cancellation." />
              <InputGroup label="Exit Grace Period" suffix="Mins" defaultValue="15" helpText="Time allowed to exit after session ends." />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <Car className="w-5 h-5 text-indigo-600" />
              <h3 className="font-bold text-slate-800 text-sm">Platform Integrations</h3>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">Supported Vehicle Types</label>
                <div className="flex flex-wrap gap-2">
                  <Badge text="Standard Car" active />
                  <Badge text="Motorcycle" active />
                  <Badge text="SUV/Truck" active />
                  <Badge text="EV (Electric)" active />
                  <Badge text="Bus" />
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-700 mb-2">Active Payment Gateways</label>
                <div className="flex flex-wrap gap-2">
                  <Badge text="Stripe (Credit Card)" active />
                  <Badge text="Telebirr" active />
                  <Badge text="CBE Birr" active />
                  <Badge text="PayPal" />
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-700 mb-2">System Languages</label>
                <div className="flex flex-wrap gap-2">
                  <Badge text="English" active />
                  <Badge text="Amharic" active />
                  <Badge text="Oromo" />
                  <Badge text="French" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                <Lock className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800 text-sm">Admin Authentication</h3>
              </div>
              <div className="p-6 space-y-4">
                <ToggleRow label="Require Strong Passwords" desc="Minimum 12 chars, alphanumeric & symbols." active />
                <ToggleRow label="Enforce 2FA (Phase 2)" desc="Require Authenticator app for all admin logins." disabled />
                <ToggleRow label="IP Restrictions (Phase 2)" desc="Limit admin access to specific office IPs." disabled />
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden border-l-4 border-l-amber-500">
              <div className="p-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-amber-50 rounded-lg text-amber-600">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Failed Login Monitor</h4>
                    <p className="text-sm text-slate-600 mt-1 mb-3">12 failed login attempts detected in the last 24 hours. (8 from IP 185.10.2.44)</p>
                    <button className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors">
                      Review Security Logs
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                <Key className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-slate-800 text-sm">API & Device Management</h3>
              </div>
              <div className="p-6 space-y-4 text-center">
                <Smartphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <h4 className="font-bold text-slate-700">Advanced Security Features</h4>
                <p className="text-sm text-slate-500 mb-4">Phase 2 will introduce API Key management for operators, connected device limits, and privacy-consent controls.</p>
                <div className="flex justify-center">
                  <span className="bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-md">Coming Soon</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" /> Administrative Audit Log
            </h3>
            <button className="text-xs font-bold text-slate-500 hover:text-emerald-600">Export Logs</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-white border-b border-slate-200 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4">Time</th>
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Action</th>
                  <th className="px-6 py-4">Target / Detail</th>
                  <th className="px-6 py-4 text-right">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mockAuditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-xs font-semibold text-slate-500">{log.time}</td>
                    <td className="px-6 py-4 font-bold text-slate-700">{log.user}</td>
                    <td className="px-6 py-4 font-semibold text-emerald-700">{log.action}</td>
                    <td className="px-6 py-4 text-slate-600">{log.target}</td>
                    <td className="px-6 py-4 text-right text-xs font-mono text-slate-400">{log.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'data' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <Database className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-800 text-sm">System Backups</h3>
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-lg border border-emerald-100 mb-6">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <div>
                    <h4 className="font-bold text-emerald-900">Database is Healthy</h4>
                    <p className="text-xs text-emerald-700 mt-0.5">Last automated backup: 2 hours ago</p>
                  </div>
                </div>
                <button className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-lg shadow-sm hover:bg-emerald-700">
                  Backup Now
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-sm font-semibold text-slate-600">Backup Frequency</span>
                  <span className="text-sm font-bold text-slate-900">Every 6 Hours</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-sm font-semibold text-slate-600">Storage Location</span>
                  <span className="text-sm font-bold text-slate-900">AWS S3 (Encrypted)</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-sm font-semibold text-slate-600">Data Retention (Phase 2)</span>
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">Configure Rules</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function TabButton({ active, onClick, icon: Icon, label }: { active: boolean, onClick: () => void, icon: React.ElementType, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 relative ${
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

function InputGroup({ label, suffix, defaultValue, helpText }: { label: string, suffix?: string, defaultValue: string, helpText: string }) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-700 mb-1.5">{label}</label>
      <div className="relative flex items-center">
        <input 
          type="text" 
          defaultValue={defaultValue}
          className={`w-full py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-shadow pl-3 ${suffix ? 'pr-12' : 'pr-3'}`}
        />
        {suffix && <span className="absolute right-3 text-slate-400 text-sm font-semibold">{suffix}</span>}
      </div>
      <p className="text-[10px] text-slate-400 mt-1.5 font-medium">{helpText}</p>
    </div>
  );
}

function Badge({ text, active }: { text: string, active?: boolean }) {
  return (
    <span className={`text-xs font-bold px-3 py-1.5 rounded-md border cursor-pointer transition-colors ${
      active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
    }`}>
      {text}
    </span>
  );
}

function ToggleRow({ label, desc, active, disabled }: { label: string, desc: string, active?: boolean, disabled?: boolean }) {
  return (
    <div className={`flex items-center justify-between p-3 rounded-lg border ${disabled ? 'bg-slate-50 border-slate-100 opacity-60' : 'bg-white border-slate-200 hover:border-emerald-200 transition-colors'}`}>
      <div>
        <h4 className="font-bold text-slate-800 text-sm">{label}</h4>
        <p className="text-[10px] text-slate-500 font-medium mt-0.5">{desc}</p>
      </div>
      <div className={`w-10 h-5 rounded-full flex items-center p-1 transition-colors ${
        disabled ? 'bg-slate-300 cursor-not-allowed' : 
        active ? 'bg-emerald-500 cursor-pointer' : 'bg-slate-300 cursor-pointer'
      }`}>
        <div className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform ${active ? 'translate-x-5' : 'translate-x-0'}`}></div>
      </div>
    </div>
  );
}

function CheckCircle({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
  );
}

function Clock({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
  );
}
