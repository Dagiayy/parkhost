"use client";

import { useEffect, useState } from 'react';
import { Laptop, Smartphone, LogOut, Loader2 } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { getDeviceId } from '@/lib/deviceId';

interface DeviceSession {
  id: string;
  deviceId: string;
  deviceType: 'IOS' | 'ANDROID' | 'WEB';
  lastLoginAt: string;
  tokenExpiresAt: string;
  isRevoked: boolean;
  userAgent: string | null;
  ip: string | null;
}

/** Self-service "security settings" (CLAUDE.md §7): GET/DELETE /api/auth/sessions,
 * scoped to the caller's own DeviceSession rows only - no admin permission needed. */
export function ActiveSessionsPanel() {
  const [sessions, setSessions] = useState<DeviceSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);
  const thisDeviceId = getDeviceId();

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ sessions: DeviceSession[] }>('/auth/sessions');
      setSessions(data.sessions.filter((s) => !s.isRevoked));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      await load();
    })();
  }, []);

  async function revoke(id: string) {
    setRevoking(id);
    try {
      await apiFetch(`/auth/sessions/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to sign out device');
    } finally {
      setRevoking(null);
    }
  }

  return (
    <div className="card-3d bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center gap-3">
        <Laptop className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        <h3 className="font-bold text-slate-800 dark:text-white text-sm">Active Sessions</h3>
      </div>
      <div className="p-6">
        {error && <p className="text-rose-600 dark:text-rose-400 text-xs font-semibold mb-4">{error}</p>}
        {loading ? (
          <div className="flex items-center gap-2 text-slate-400 text-sm py-4">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading sessions…
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">No active sessions.</p>
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => {
              const isThisDevice = s.deviceId === thisDeviceId;
              return (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40">
                  <div className="flex items-center gap-3">
                    {s.deviceType === 'WEB' ? (
                      <Laptop className="w-5 h-5 text-slate-400" />
                    ) : (
                      <Smartphone className="w-5 h-5 text-slate-400" />
                    )}
                    <div>
                      <div className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                        {s.deviceType} {isThisDevice && <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded">This device</span>}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Last login {new Date(s.lastLoginAt).toLocaleString()}{s.ip ? ` · ${s.ip}` : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    disabled={revoking === s.id}
                    onClick={() => revoke(s.id)}
                    title="Sign out this device"
                    className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
