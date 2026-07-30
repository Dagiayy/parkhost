"use client";

import { useEffect, useState } from 'react';
import {
  Users, Search, Mail, Smartphone,
  Activity, Lock, Ban, CheckCircle2, Loader2, LogOut,
  X, Hash, Calendar, CalendarCheck, MapPin
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { listAdminBookings, Booking } from '@/lib/bookings';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  companyId: string | null;
  isActive: boolean;
  createdAt: string;
}

interface UsersResponse {
  users: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
}

const PAGE_SIZE = 20;

export default function UserManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingOn, setActingOn] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminUser | null>(null);

  async function load(p: number) {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<UsersResponse>(`/admin/users?role=DRIVER&page=${p}&pageSize=${PAGE_SIZE}`);
      setUsers(data.users);
      setTotal(data.total);
      setPage(data.page);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      await load(1);
    })();
  }, []);

  async function deactivate(id: string) {
    if (!confirm('Deactivate this driver account? This also signs them out everywhere.')) return;
    setActingOn(id);
    try {
      await apiFetch(`/admin/users/${id}/deactivate`, { method: 'PATCH' });
      await load(page);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to deactivate user');
    } finally {
      setActingOn(null);
    }
  }

  async function revokeSessions(id: string) {
    if (!confirm('Force this driver to re-authenticate on every device?')) return;
    setActingOn(id);
    try {
      await apiFetch(`/admin/users/${id}/revoke-sessions`, { method: 'POST' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to revoke sessions');
    } finally {
      setActingOn(null);
    }
  }

  const filtered = users.filter((u) =>
    [u.name, u.email, u.phone ?? ''].some((f) => f.toLowerCase().includes(searchTerm.toLowerCase())),
  );
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">User Management</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage registered drivers and handle account security.</p>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <KpiCard title="Total Drivers" value={String(total)} icon={Users} color="text-blue-500" bg="bg-blue-50" />
        <KpiCard title="Active" value={String(users.filter((u) => u.isActive).length)} icon={Activity} color="text-emerald-500" bg="bg-emerald-50" />
        <KpiCard title="Deactivated" value={String(users.filter((u) => !u.isActive).length)} icon={Lock} color="text-amber-500" bg="bg-amber-50" />
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, phone, or email..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading users…
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4">User Details</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Joined</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((user) => (
                  <tr
                    key={user.id}
                    onClick={() => setSelected(user)}
                    className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg shadow-sm border border-emerald-200">
                          {user.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{user.name}</div>
                          <div className="text-xs font-semibold text-slate-400 mt-0.5">{user.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-slate-600 text-xs font-medium">
                          <Mail className="w-3.5 h-3.5 opacity-70" /> {user.email}
                        </div>
                        {user.phone && (
                          <div className="flex items-center gap-2 text-slate-600 text-xs font-medium">
                            <Smartphone className="w-3.5 h-3.5 opacity-70" /> {user.phone}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {user.isActive ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border shadow-sm bg-emerald-50 text-emerald-700 border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border shadow-sm bg-rose-50 text-rose-700 border-rose-200">
                          <Ban className="w-3 h-3" /> Deactivated
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          disabled={actingOn === user.id}
                          onClick={(e) => { e.stopPropagation(); revokeSessions(user.id); }}
                          title="Force re-login on all devices"
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors disabled:opacity-50"
                        >
                          <LogOut className="w-4 h-4" />
                        </button>
                        {user.isActive && (
                          <button
                            disabled={actingOn === user.id}
                            onClick={(e) => { e.stopPropagation(); deactivate(user.id); }}
                            title="Deactivate account"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-400 text-sm">No drivers found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-sm">
            <span className="text-slate-500 font-medium">
              Showing {users.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1} to {(page - 1) * PAGE_SIZE + users.length} of {total} drivers
            </span>
            <div className="flex gap-1">
              <button
                disabled={page <= 1}
                onClick={() => load(page - 1)}
                className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium disabled:text-slate-300 disabled:cursor-not-allowed disabled:hover:bg-white"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => load(page + 1)}
                className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium disabled:text-slate-300 disabled:cursor-not-allowed disabled:hover:bg-white"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {selected && <UserDetailModal user={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function UserDetailModal({ user, onClose }: { user: AdminUser; onClose: () => void }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        // No driverId filter exists server-side (listAdminBookings only supports
        // status/search) - name search is the closest available proxy and is only
        // reachable for SUPER_ADMIN/OPS_ADMIN/SUPPORT_AGENT (see bookings.routes.ts).
        const res = await listAdminBookings({ search: user.name });
        setBookings(res.bookings.filter((b) => b.driverId === user.id));
      } catch (err) {
        if (err instanceof ApiError && err.status === 403) {
          setUnavailable(true);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [user.id, user.name]);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xl shadow-sm border border-emerald-200">
              {user.name.charAt(0)}
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-lg leading-tight">{user.name}</h2>
              <p className="text-xs text-slate-400">Driver</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 text-slate-600">
              <Mail className="w-4 h-4 text-slate-400" /> {user.email}
            </div>
            {user.phone && (
              <div className="flex items-center gap-2 text-slate-600">
                <Smartphone className="w-4 h-4 text-slate-400" /> {user.phone}
              </div>
            )}
            <div className="flex items-center gap-2 text-slate-600">
              <Calendar className="w-4 h-4 text-slate-400" /> Joined {new Date(user.createdAt).toLocaleDateString()}
            </div>
            <div className="flex items-center gap-2 text-slate-600 font-mono text-xs">
              <Hash className="w-4 h-4 text-slate-400 flex-shrink-0" /> {user.id}
            </div>
          </div>

          <div>
            {user.isActive ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border shadow-sm bg-emerald-50 text-emerald-700 border-emerald-200">
                <CheckCircle2 className="w-3 h-3" /> Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border shadow-sm bg-rose-50 text-rose-700 border-rose-200">
                <Ban className="w-3 h-3" /> Deactivated
              </span>
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <CalendarCheck className="w-3.5 h-3.5" /> Recent Bookings
            </h3>
            {loading ? (
              <div className="flex items-center justify-center py-6 text-slate-400 text-xs gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading…
              </div>
            ) : unavailable ? (
              <p className="text-xs text-slate-400 py-3">Your role doesn&apos;t have access to platform-wide booking data.</p>
            ) : bookings.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">No bookings found for this driver.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {bookings.map((b) => (
                  <div key={b.id} className="p-3 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-800 flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-slate-400" /> {b.facility?.name ?? 'Facility'}
                      </p>
                      <p className="text-slate-400 mt-0.5">{new Date(b.startTime).toLocaleDateString()} · {b.total} ETB</p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200">
                      {b.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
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
