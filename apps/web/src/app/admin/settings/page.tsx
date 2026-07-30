"use client";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Settings, Shield, Activity, Database,
  Car, Key, Smartphone,
  Lock, FileText, AlertTriangle, Loader2, UserCircle, Save
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { ActiveSessionsPanel } from '@/components/ActiveSessionsPanel';
import { useAuth } from '@/context/AuthContext';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Administrator',
  OPS_ADMIN: 'Operations Administrator',
  FINANCE_ADMIN: 'Finance Administrator',
  SUPPORT_AGENT: 'Customer Support Agent',
  ONBOARDING_OFFICER: 'Parking Onboarding Officer',
  REPORTING_ONLY: 'Reporting-only User',
};

interface AuditLog {
  id: string;
  action: string;
  success: boolean;
  entityType: string | null;
  entityId: string | null;
  companyId: string | null;
  ipAddress: string | null;
  createdAt: string;
  actor: { id: string; name: string; email: string } | null;
  actorRole: string | null;
}

interface AuditLogsResponse {
  logs: AuditLog[];
  total: number;
  page: number;
  pageSize: number;
}

const AUDIT_PAGE_SIZE = 25;

export default function SystemSettings() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  // GET /admin/audit-logs is SUPER_ADMIN/OPS_ADMIN only on the backend (Phase 13) - hide
  // the tab for the other four Admin Dashboard roles rather than showing one that 403s.
  const canViewAuditLogs = user?.role === 'SUPER_ADMIN' || user?.role === 'OPS_ADMIN';
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') === 'profile' ? 'profile' : 'platform');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage, setAuditPage] = useState(1);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  async function loadAuditLogs(p: number) {
    setAuditLoading(true);
    setAuditError(null);
    try {
      const data = await apiFetch<AuditLogsResponse>(`/admin/audit-logs?page=${p}&pageSize=${AUDIT_PAGE_SIZE}`);
      setAuditLogs(data.logs);
      setAuditTotal(data.total);
      setAuditPage(data.page);
    } catch (err) {
      setAuditError(err instanceof ApiError ? err.message : 'Failed to load audit logs');
    } finally {
      setAuditLoading(false);
    }
  }

  useEffect(() => {
    if (activeTab === 'audit' && auditLogs.length === 0 && !auditLoading) {
      (async () => {
        await loadAuditLogs(1);
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const auditTotalPages = Math.max(1, Math.ceil(auditTotal / AUDIT_PAGE_SIZE));

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">System Settings & Security</h1>
          <p className="text-slate-500 mt-1 text-sm">Configure core platform rules, security policies, and monitor system activity.</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-slate-100/50 p-1 rounded-xl w-fit border border-slate-200 mb-6">
        <TabButton active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} icon={UserCircle} label="My Profile" />
        <TabButton active={activeTab === 'platform'} onClick={() => setActiveTab('platform')} icon={Settings} label="Platform Rules" />
        <TabButton active={activeTab === 'security'} onClick={() => setActiveTab('security')} icon={Shield} label="Security & Auth" />
        {canViewAuditLogs && (
          <TabButton active={activeTab === 'audit'} onClick={() => setActiveTab('audit')} icon={Activity} label="Audit Logs" />
        )}
        <TabButton active={activeTab === 'data'} onClick={() => setActiveTab('data')} icon={Database} label="Backups & Data" />
      </div>

      {activeTab === 'profile' && <MyProfilePanel />}

      {activeTab === 'platform' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
          <div className="lg:col-span-2 bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 rounded-xl">
            UI mockup — there is no global-settings backend yet. Grace periods are set per-facility at creation (CLAUDE.md Rule #5, 15–30 min), not globally; vehicle types and payment methods are fixed enums, not runtime-configurable lists.
          </div>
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
                    <p className="text-sm text-slate-600 mt-1 mb-3">UI mockup — no failed-login-count endpoint exists yet. Individual failed attempts are audited (see the Audit Logs tab, actions like <code className="font-mono text-xs">auth.login_failed</code>), just not pre-aggregated into a count like this.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <ActiveSessionsPanel />
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                <Key className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-slate-800 text-sm">API Key Management</h3>
              </div>
              <div className="p-6 space-y-4 text-center">
                <Smartphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <h4 className="font-bold text-slate-700">Advanced Security Features</h4>
                <p className="text-sm text-slate-500 mb-4">Phase 2 will introduce API Key management for operators and privacy-consent controls.</p>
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
          </div>
          {auditError && (
            <div className="px-6 py-3 bg-rose-50 border-b border-rose-100 text-rose-700 text-xs font-semibold">{auditError}</div>
          )}
          {auditLoading ? (
            <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
              <Loader2 className="w-5 h-5 animate-spin" /> Loading audit log…
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-slate-500 bg-white border-b border-slate-200 uppercase tracking-wider font-bold">
                    <tr>
                      <th className="px-6 py-4">Time</th>
                      <th className="px-6 py-4">Actor</th>
                      <th className="px-6 py-4">Action</th>
                      <th className="px-6 py-4">Entity</th>
                      <th className="px-6 py-4">Result</th>
                      <th className="px-6 py-4 text-right">IP Address</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 text-xs font-semibold text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 font-bold text-slate-700">
                          {log.actor ? log.actor.name : 'System'}
                          {log.actorRole && <div className="text-[10px] font-semibold text-slate-400">{log.actorRole}</div>}
                        </td>
                        <td className="px-6 py-4 font-mono text-xs font-semibold text-emerald-700">{log.action}</td>
                        <td className="px-6 py-4 text-slate-600 text-xs">
                          {log.entityType ? `${log.entityType} · ${log.entityId ?? ''}` : '—'}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                            log.success ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}>
                            {log.success ? 'Success' : 'Failed'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right text-xs font-mono text-slate-400">{log.ipAddress ?? '—'}</td>
                      </tr>
                    ))}
                    {auditLogs.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-6 py-10 text-center text-slate-400 text-sm">No audit events found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="p-4 border-t border-slate-100 flex items-center justify-between text-sm">
                <span className="text-slate-500 font-medium">
                  Showing {auditLogs.length === 0 ? 0 : (auditPage - 1) * AUDIT_PAGE_SIZE + 1} to {(auditPage - 1) * AUDIT_PAGE_SIZE + auditLogs.length} of {auditTotal} events
                </span>
                <div className="flex gap-1">
                  <button
                    disabled={auditPage <= 1}
                    onClick={() => loadAuditLogs(auditPage - 1)}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium disabled:text-slate-300 disabled:cursor-not-allowed disabled:hover:bg-white"
                  >
                    Previous
                  </button>
                  <button
                    disabled={auditPage >= auditTotalPages}
                    onClick={() => loadAuditLogs(auditPage + 1)}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium disabled:text-slate-300 disabled:cursor-not-allowed disabled:hover:bg-white"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'data' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
          <div className="lg:col-span-2 bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 rounded-xl">
            Backups are deliberately a standalone CLI script (<code className="font-mono text-xs">npm run backup:db</code>, see <code className="font-mono text-xs">planbackups.md</code>), not an API endpoint — by design, so backups keep working even if the API tier is down. There is no &quot;Backup Now&quot; endpoint to wire this button to; the numbers below are illustrative.
          </div>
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

function MyProfilePanel() {
  const { user, updateProfile, changePassword } = useAuth();

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setName(user?.name ?? '');
    setPhone(user?.phone ?? '');
  }, [user?.name, user?.phone]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim() || undefined });
      setProfileMsg({ type: 'ok', text: 'Profile updated.' });
    } catch (err) {
      setProfileMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Failed to update profile' });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword.length < 8) {
      setPasswordMsg({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setPasswordMsg({ type: 'ok', text: 'Password changed. Your other sessions/devices have been signed out.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Failed to change password' });
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
          <UserCircle className="w-5 h-5 text-emerald-600" />
          <h3 className="font-bold text-slate-800 text-sm">Account Details</h3>
        </div>
        <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
          <div className="flex items-center gap-4 pb-2">
            <div className="w-14 h-14 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xl font-bold shadow-sm">
              {(user?.name ?? '?').charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-bold text-slate-900">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
              <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                {user ? (ROLE_LABELS[user.role] ?? user.role) : ''}
              </span>
            </div>
          </div>

          {profileMsg && (
            <div className={`text-xs p-3 rounded-lg border ${profileMsg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
              {profileMsg.text}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email (login identifier - not editable here)</label>
            <input value={user?.email ?? ''} disabled className="w-full border border-slate-200 bg-slate-50 text-slate-400 rounded-lg p-2.5 text-sm cursor-not-allowed" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+251911234567"
              className="w-full border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-lg disabled:opacity-50"
          >
            {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
          <Key className="w-5 h-5 text-purple-600" />
          <h3 className="font-bold text-slate-800 text-sm">Change Password</h3>
        </div>
        <form onSubmit={handleChangePassword} className="p-6 space-y-4">
          {passwordMsg && (
            <div className={`text-xs p-3 rounded-lg border ${passwordMsg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
              {passwordMsg.text}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">New Password (min. 8 characters)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
              required
              minLength={8}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
              required
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-sm rounded-lg disabled:opacity-50"
          >
            {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
            Change Password
          </button>
          <p className="text-[11px] text-slate-400">Changing your password signs you out on every other device.</p>
        </form>
      </div>

      <div className="lg:col-span-2">
        <ActiveSessionsPanel />
      </div>
    </div>
  );
}
