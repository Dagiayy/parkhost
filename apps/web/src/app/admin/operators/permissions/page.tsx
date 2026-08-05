"use client";

import { useEffect, useMemo, useState } from 'react';
import {
  Search, Loader2, CheckCircle2, X, Building2, Lock, AlertCircle, KeyRound,
} from 'lucide-react';
import { ApiError } from '@/lib/api';
import { RoleGuard } from '@/components/RoleGuard';
import { listCompanies, type Company } from '@/lib/companies';
import { getUserPermissions, updateUserPermissions, type PermissionFlag } from '@/lib/adminUsers';
import { SpotlightCard } from '@/components/SpotlightCard';

// CLAUDE.md §5 - the 8 independently-toggleable permission flags. `locked` permissions are
// platform-level actions a COMPANY_ADMIN (a facility operator, scoped to their own
// company) has no legitimate use for - granting them here wouldn't be wired to any
// COMPANY_ADMIN-reachable endpoint, so they're shown but disabled rather than hidden, to
// make the boundary explicit instead of silently absent. CAN_CHANGE_PRICES is locked for
// a different, harder reason: CLAUDE.md Rule #4 requires price changes to go through the
// admin approval workflow - granting it directly would let a provider bypass that
// workflow entirely, not just widen their access.
const PERMISSION_DEFS: { id: PermissionFlag; label: string; category: string; locked?: string }[] = [
  { id: 'CAN_VIEW_FINANCIAL_REPORTS', label: 'View Financial Reports & Revenue Figures', category: 'Analytics' },
  { id: 'CAN_EXPORT_DATA', label: 'Export Data (CSV/Excel)', category: 'Analytics' },
  { id: 'CAN_MANAGE_STAFF', label: 'Manage Staff (Attendants)', category: 'Operations' },
  { id: 'CAN_EDIT_FACILITY', label: 'Edit Facility Details', category: 'Operations' },
  { id: 'CAN_CHANGE_PRICES', label: 'Change Prices', category: 'Finance', locked: 'Price changes always require the admin approval workflow (CLAUDE.md Rule #4) - a provider can only request a price change, never grant themselves direct pricing control.' },
  { id: 'CAN_PROCESS_REFUNDS', label: 'Process Refunds', category: 'Finance', locked: 'Refunds above the configured threshold require administrative approval - this stays a platform-side action.' },
  { id: 'CAN_APPROVE_OPERATORS', label: 'Approve Parking Operators', category: 'Platform', locked: 'Platform-wide action with no COMPANY_ADMIN-facing endpoint - not applicable to a single-company provider account.' },
  { id: 'CAN_SUSPEND_ACCOUNTS', label: 'Suspend Accounts', category: 'Platform', locked: 'Platform-wide action with no COMPANY_ADMIN-facing endpoint - not applicable to a single-company provider account.' },
];

const CATEGORIES = ['Analytics', 'Operations', 'Finance', 'Platform'];

export default function OperatorPermissionsPage() {
  return (
    <RoleGuard allow={['SUPER_ADMIN']}>
      <OperatorPermissionsInner />
    </RoleGuard>
  );
}

function OperatorPermissionsInner() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Company | null>(null);
  const [granted, setGranted] = useState<Set<PermissionFlag>>(new Set());
  const [draft, setDraft] = useState<Set<PermissionFlag>>(new Set());
  const [loadingPerms, setLoadingPerms] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState(false);

  useEffect(() => {
    (async () => {
      setLoadingCompanies(true);
      setError(null);
      try {
        const res = await listCompanies();
        setCompanies(res.companies);
        if (res.companies.length > 0) setSelected(res.companies[0]);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load providers');
      } finally {
        setLoadingCompanies(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selected?.owner) return;
    (async () => {
      setLoadingPerms(true);
      setError(null);
      setSavedMessage(false);
      try {
        const res = await getUserPermissions(selected.owner!.id);
        setGranted(new Set(res.permissions));
        setDraft(new Set(res.permissions));
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load permissions for this provider');
      } finally {
        setLoadingPerms(false);
      }
    })();
  }, [selected]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.owner?.name?.toLowerCase().includes(q) ||
        c.owner?.email?.toLowerCase().includes(q),
    );
  }, [companies, search]);

  function toggle(perm: PermissionFlag, locked?: string) {
    if (locked) return;
    setDraft((prev) => {
      const next = new Set(prev);
      if (next.has(perm)) next.delete(perm);
      else next.add(perm);
      return next;
    });
  }

  async function save() {
    if (!selected?.owner) return;
    setSaving(true);
    setError(null);
    try {
      await updateUserPermissions(selected.owner.id, Array.from(draft));
      setGranted(new Set(draft));
      setSavedMessage(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save permissions');
    } finally {
      setSaving(false);
    }
  }

  const dirty = draft.size !== granted.size || Array.from(draft).some((p) => !granted.has(p));

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <KeyRound className="w-64 h-64 text-indigo-400" />
        </div>
        <div className="relative z-10">
          <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase tracking-widest">
            Section 5 · Independently Toggleable Permissions
          </span>
          <h1 className="text-3xl font-black mt-2 tracking-tight">Operator Permissions</h1>
          <p className="text-indigo-100/80 text-sm mt-1 max-w-3xl">
            Grant or revoke individual permission flags for each parking operator (provider). A provider that
            reports &quot;Revenue figures need the CAN_VIEW_FINANCIAL_REPORTS permission&quot; on their dashboard
            needs it granted here — permissions are per-account grants, not implied by the operator role.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm px-4 py-3 font-semibold">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Provider list */}
        <SpotlightCard className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[640px]">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
            <h3 className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-500" /> Parking Operators
            </h3>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company or owner..."
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {loadingCompanies ? (
              <div className="flex items-center justify-center py-10 text-slate-400 gap-2 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading providers…
              </div>
            ) : filteredCompanies.length === 0 ? (
              <p className="text-sm text-slate-400 p-3">No providers found.</p>
            ) : (
              filteredCompanies.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelected(c)}
                  disabled={!c.owner}
                  className={`w-full text-left p-3 rounded-xl transition-colors ${
                    selected?.id === c.id
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
                  } ${!c.owner ? 'opacity-40 cursor-not-allowed' : ''}`}
                >
                  <div className="font-bold text-slate-900 dark:text-white text-sm truncate">{c.name}</div>
                  <div className={`text-xs mt-0.5 truncate ${selected?.id === c.id ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}`}>
                    {c.owner ? `${c.owner.name} · ${c.owner.email}` : 'No owner on this company'}
                  </div>
                </button>
              ))
            )}
          </div>
        </SpotlightCard>

        {/* Permission matrix */}
        <div className="lg:col-span-3 card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col h-[640px] animate-in fade-in">
          {!selected || !selected.owner ? (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
              Select a provider with an owner account.
            </div>
          ) : (
            <>
              <div className="p-6 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selected.owner.name}</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      {selected.owner.email} · {selected.name}
                    </p>
                  </div>
                  {savedMessage && !dirty && (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" /> Saved
                    </span>
                  )}
                </div>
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
                            const isGranted = draft.has(perm.id);
                            return (
                              <div
                                key={perm.id}
                                title={perm.locked}
                                className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                                  perm.locked
                                    ? 'bg-slate-50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800 opacity-60'
                                    : isGranted
                                    ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900'
                                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {perm.locked ? (
                                    <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                                  ) : isGranted ? (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                  ) : (
                                    <X className="w-4 h-4 text-slate-300 shrink-0" />
                                  )}
                                  <span className={`text-sm font-semibold truncate ${isGranted && !perm.locked ? 'text-emerald-900 dark:text-emerald-200' : 'text-slate-600 dark:text-slate-300'}`}>
                                    {perm.label}
                                  </span>
                                </div>
                                <ToggleSwitch active={isGranted} disabled={!!perm.locked} onClick={() => toggle(perm.id, perm.locked)} />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex justify-end">
                <button
                  onClick={save}
                  disabled={!dirty || saving || loadingPerms}
                  className="flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm rounded-xl transition-colors shadow-sm disabled:opacity-50"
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

function ToggleSwitch({ active, disabled, onClick }: { active: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`w-9 h-5 rounded-full flex items-center p-0.5 shrink-0 transition-colors ${
        disabled ? 'opacity-50 cursor-not-allowed bg-slate-300 dark:bg-slate-700' : 'cursor-pointer'
      } ${active && !disabled ? 'bg-emerald-500' : !disabled ? 'bg-slate-300 dark:bg-slate-700' : ''}`}
    >
      <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${active ? 'translate-x-4' : 'translate-x-0'}`} />
    </div>
  );
}
