"use client";

import { useEffect, useState } from 'react';
import {
  Shield, CheckCircle2,
  Loader2, X
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { RoleGuard } from '@/components/RoleGuard';

const ADMIN_DASHBOARD_ROLES = [
  'SUPER_ADMIN',
  'OPS_ADMIN',
  'FINANCE_ADMIN',
  'SUPPORT_AGENT',
  'ONBOARDING_OFFICER',
  'REPORTING_ONLY',
] as const;

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Administrator',
  OPS_ADMIN: 'Operations Administrator',
  FINANCE_ADMIN: 'Finance Administrator',
  SUPPORT_AGENT: 'Customer Support Agent',
  ONBOARDING_OFFICER: 'Parking Onboarding Officer',
  REPORTING_ONLY: 'Reporting-only User',
};

// The 8 independently-toggleable flags from the real Permission enum (CLAUDE.md §5) -
// permissions are per-user grants (UserPermission), never a role template, so this
// matrix edits one selected user's rows, not a "role's" rows.
const PERMISSION_DEFS = [
  { id: 'CAN_APPROVE_OPERATORS', label: 'Approve Parking Operators', category: 'Operations' },
  { id: 'CAN_MANAGE_STAFF', label: 'Manage Staff', category: 'Operations' },
  { id: 'CAN_EDIT_FACILITY', label: 'Edit Facility Details', category: 'Operations' },
  { id: 'CAN_CHANGE_PRICES', label: 'Change Prices', category: 'Finance' },
  { id: 'CAN_PROCESS_REFUNDS', label: 'Process Refunds', category: 'Finance' },
  { id: 'CAN_SUSPEND_ACCOUNTS', label: 'Suspend Accounts', category: 'Security' },
  { id: 'CAN_VIEW_FINANCIAL_REPORTS', label: 'View Financial Reports', category: 'Analytics' },
  { id: 'CAN_EXPORT_DATA', label: 'Export Data (CSV/Excel)', category: 'Analytics' },
] as const;

const CATEGORIES = ['Security', 'Finance', 'Operations', 'Analytics'];

interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

// Role/permission granting stays SUPER_ADMIN-only even though /admin itself now admits
// all six Admin Dashboard roles (Phase 13) - matches the backend's deliberate design
// (users.routes.ts never widens PATCH .../role or .../permissions, to avoid a
// privilege-escalation path). Nested inside the layout's own broader RoleGuard.
export default function RolesManagement() {
  return (
    <RoleGuard allow={['SUPER_ADMIN']}>
      <RolesManagementInner />
    </RoleGuard>
  );
}

function RolesManagementInner() {
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<StaffUser | null>(null);
  const [granted, setGranted] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState<Set<string>>(new Set());
  const [loadingPerms, setLoadingPerms] = useState(false);
  const [saving, setSaving] = useState(false);
  const [roleDraft, setRoleDraft] = useState<string>('');
  const [changingRole, setChangingRole] = useState(false);

  const loadStaff = async () => {
    setLoadingStaff(true);
    setError(null);
    try {
      const results = await Promise.all(
        ADMIN_DASHBOARD_ROLES.map((role) =>
          apiFetch<{ users: StaffUser[] }>(`/admin/users?role=${role}&pageSize=50`),
        ),
      );
      const all = results.flatMap((r) => r.users);
      setStaff(all);
      return all;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load administrative staff');
      return [];
    } finally {
      setLoadingStaff(false);
    }
  };

  useEffect(() => {
    (async () => {
      const all = await loadStaff();
      if (all.length > 0) setSelected(all[0]);
    })();
  }, []);

  useEffect(() => {
    setRoleDraft(selected?.role ?? '');
  }, [selected]);

  async function changeRole() {
    if (!selected || !roleDraft || roleDraft === selected.role) return;
    setChangingRole(true);
    setError(null);
    try {
      await apiFetch(`/admin/users/${selected.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: roleDraft }),
      });
      const all = await loadStaff();
      const updated = all.find((u) => u.id === selected.id) ?? null;
      setSelected(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to change role');
    } finally {
      setChangingRole(false);
    }
  }

  useEffect(() => {
    if (!selected) return;
    (async () => {
      setLoadingPerms(true);
      setError(null);
      try {
        const data = await apiFetch<{ permissions: string[] }>(`/admin/users/${selected.id}/permissions`);
        setGranted(new Set(data.permissions));
        setDraft(new Set(data.permissions));
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load permissions');
      } finally {
        setLoadingPerms(false);
      }
    })();
  }, [selected]);

  function toggle(permission: string) {
    if (!selected || selected.role === 'SUPER_ADMIN') return;
    setDraft((prev) => {
      const next = new Set(prev);
      if (next.has(permission)) next.delete(permission);
      else next.add(permission);
      return next;
    });
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      await apiFetch(`/admin/users/${selected.id}/permissions`, {
        method: 'PATCH',
        body: JSON.stringify({ permissions: Array.from(draft) }),
      });
      setGranted(new Set(draft));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save permissions');
    } finally {
      setSaving(false);
    }
  }

  const dirty = selected ? draft.size !== granted.size || Array.from(draft).some((p) => !granted.has(p)) : false;
  const isSuperAdmin = selected?.role === 'SUPER_ADMIN';

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Roles & Permissions</h1>
          <p className="text-slate-500 mt-1 text-sm">Grant or revoke granular permissions for individual administrative staff accounts.</p>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mt-4">
        {/* Staff Sidebar */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[600px]">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-600" />
              Administrative Staff
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {loadingStaff ? (
              <div className="flex items-center justify-center py-10 text-slate-400 gap-2 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading…
              </div>
            ) : (
              staff.map((user) => (
                <button
                  key={user.id}
                  onClick={() => setSelected(user)}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    selected?.id === user.id
                      ? 'bg-emerald-50 border border-emerald-200'
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <div className="font-bold text-slate-900 text-sm">{user.name}</div>
                  <div className={`text-xs mt-1 ${selected?.id === user.id ? 'text-emerald-700' : 'text-slate-500'}`}>
                    {ROLE_LABELS[user.role] ?? user.role}
                  </div>
                </button>
              ))
            )}
            {!loadingStaff && staff.length === 0 && (
              <p className="text-sm text-slate-400 p-3">No administrative staff accounts found.</p>
            )}
          </div>
        </div>

        {/* Permissions Matrix Area */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[600px] animate-in fade-in">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">Select a staff member.</div>
          ) : (
            <>
              <div className="p-6 border-b border-slate-100">
                <h2 className="text-xl font-bold text-slate-900">{selected.name}</h2>
                <p className="text-sm text-slate-500 mt-1">{selected.email} · {ROLE_LABELS[selected.role] ?? selected.role}</p>
                {isSuperAdmin && (
                  <p className="text-xs font-semibold text-amber-600 mt-2">Super Admins always hold every permission and can&apos;t be edited here.</p>
                )}

                <div className="mt-4 flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Role</label>
                  <select
                    value={roleDraft}
                    onChange={(e) => setRoleDraft(e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {ADMIN_DASHBOARD_ROLES.map((r) => (
                      <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                    ))}
                  </select>
                  <button
                    onClick={changeRole}
                    disabled={changingRole || roleDraft === selected.role}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-lg disabled:opacity-40 transition-colors"
                  >
                    {changingRole && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Change Role
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Changing role resets this user&apos;s permissions to the new role&apos;s defaults (CLAUDE.md §5 — this is the one privilege-escalation-sensitive action, Super Admin only).
                </p>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                {loadingPerms ? (
                  <div className="flex items-center justify-center py-10 text-slate-400 gap-2 text-sm">
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading permissions…
                  </div>
                ) : (
                  <div className="space-y-6">
                    {CATEGORIES.map((category) => (
                      <div key={category} className="space-y-3">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">{category}</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {PERMISSION_DEFS.filter((p) => p.category === category).map((perm) => {
                            const isGranted = isSuperAdmin || draft.has(perm.id);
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
                                <ToggleSwitch active={isGranted} disabled={isSuperAdmin} onClick={() => toggle(perm.id)} />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
                <button
                  onClick={save}
                  disabled={isSuperAdmin || !dirty || saving || loadingPerms}
                  className="flex items-center gap-2 px-6 py-2 bg-emerald-600 text-white font-bold text-sm rounded-lg hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Permissions
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ToggleSwitch({ active, disabled, onClick }: { active: boolean, disabled?: boolean, onClick: () => void }) {
  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`w-8 h-4 rounded-full flex items-center p-0.5 transition-colors ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${active ? 'bg-emerald-500' : 'bg-slate-300'}`}
    >
      <div className={`w-3 h-3 rounded-full bg-white shadow-sm transition-transform ${active ? 'translate-x-4' : 'translate-x-0'}`}></div>
    </div>
  );
}
