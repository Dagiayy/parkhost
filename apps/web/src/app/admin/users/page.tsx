"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users, Search, Mail, Smartphone, Car,
  Activity, Lock, Ban, CheckCircle2, Loader2, AlertTriangle,
  UserPlus, ShieldCheck, ShieldAlert, CalendarCheck2, ArrowUpDown,
} from 'lucide-react';
import { ApiError } from '@/lib/api';
import {
  AdminUserListItem,
  AdminUserStats,
  ListAdminUsersParams,
  listAdminUsers,
  getUserStats,
} from '@/lib/adminUsers';

const PAGE_SIZE = 20;

export default function UserManagement() {
  const router = useRouter();
  const [stats, setStats] = useState<AdminUserStats | null>(null);
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | 'active' | 'suspended'>('');
  const [verificationFilter, setVerificationFilter] = useState<'' | 'verified' | 'unverified'>('');
  const [bookingActivityFilter, setBookingActivityFilter] = useState<'' | 'active' | 'inactive'>('');
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'totalBookings'>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  async function loadStats() {
    try {
      setStats(await getUserStats('DRIVER'));
    } catch {
      // Non-fatal - the table below still works without the KPI row.
    }
  }

  async function load(p: number) {
    setLoading(true);
    setError(null);
    try {
      const params: ListAdminUsersParams = {
        role: 'DRIVER',
        page: p,
        pageSize: PAGE_SIZE,
        search: search || undefined,
        isActive: statusFilter === 'active' ? true : statusFilter === 'suspended' ? false : undefined,
        phoneVerified: verificationFilter === 'verified' ? true : verificationFilter === 'unverified' ? false : undefined,
        hasActiveBooking: bookingActivityFilter === 'active' ? true : bookingActivityFilter === 'inactive' ? false : undefined,
        createdFrom: createdFrom || undefined,
        createdTo: createdTo || undefined,
        sortBy,
        sortDir,
      };
      const data = await listAdminUsers(params);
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
    loadStats();
  }, []);

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter, verificationFilter, bookingActivityFilter, createdFrom, createdTo, sortBy, sortDir]);

  function toggleSort(field: 'createdAt' | 'totalBookings') {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  }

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

      {/* Summary Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <KpiCard title="Total Drivers" value={stats ? String(stats.total) : '—'} icon={Users} color="text-blue-500" bg="bg-blue-50" />
        <KpiCard title="Active" value={stats ? String(stats.active) : '—'} icon={Activity} color="text-emerald-500" bg="bg-emerald-50" />
        <KpiCard title="Suspended" value={stats ? String(stats.suspended) : '—'} icon={Lock} color="text-amber-500" bg="bg-amber-50" />
        <KpiCard title="New (This Week)" value={stats ? String(stats.newThisWeek) : '—'} icon={UserPlus} color="text-indigo-500" bg="bg-indigo-50" />
        <KpiCard title="New (This Month)" value={stats ? String(stats.newThisMonth) : '—'} icon={UserPlus} color="text-indigo-500" bg="bg-indigo-50" />
        <KpiCard title="Phone Verified" value={stats ? String(stats.phoneVerified) : '—'} icon={ShieldCheck} color="text-emerald-500" bg="bg-emerald-50" />
        <KpiCard title="Unverified" value={stats ? String(stats.phoneUnverified) : '—'} icon={ShieldAlert} color="text-rose-500" bg="bg-rose-50" />
        <KpiCard title="With Active Bookings" value={stats ? String(stats.withActiveBookings) : '—'} icon={CalendarCheck2} color="text-sky-500" bg="bg-sky-50" />
        <KpiCard title="With Open Disputes" value={stats ? String(stats.withOutstandingIssues) : '—'} icon={AlertTriangle} color="text-rose-500" bg="bg-rose-50" />
      </div>

      {/* Advanced Filters & Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
        <form
          className="relative"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(searchInput.trim());
          }}
        >
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, phone, email, or vehicle plate…"
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </form>
        <div className="flex flex-wrap gap-2">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="border border-slate-200 text-slate-700 text-xs rounded-lg px-3 py-2 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <select value={verificationFilter} onChange={(e) => setVerificationFilter(e.target.value as typeof verificationFilter)} className="border border-slate-200 text-slate-700 text-xs rounded-lg px-3 py-2 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
            <option value="">All Verification</option>
            <option value="verified">Phone Verified</option>
            <option value="unverified">Phone Unverified</option>
          </select>
          <select value={bookingActivityFilter} onChange={(e) => setBookingActivityFilter(e.target.value as typeof bookingActivityFilter)} className="border border-slate-200 text-slate-700 text-xs rounded-lg px-3 py-2 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
            <option value="">Any Booking Activity</option>
            <option value="active">Has Active Booking</option>
            <option value="inactive">No Active Booking</option>
          </select>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span>Registered</span>
            <input type="date" value={createdFrom} onChange={(e) => setCreatedFrom(e.target.value)} className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-slate-50" />
            <span>–</span>
            <input type="date" value={createdTo} onChange={(e) => setCreatedTo(e.target.value)} className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs bg-slate-50" />
          </div>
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
                  <th className="px-6 py-4">Vehicle</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 cursor-pointer select-none" onClick={() => toggleSort('createdAt')}>
                    <span className="inline-flex items-center gap-1">Registered <ArrowUpDown className="w-3 h-3" /></span>
                  </th>
                  <th className="px-6 py-4 cursor-pointer select-none" onClick={() => toggleSort('totalBookings')}>
                    <span className="inline-flex items-center gap-1">Total Bookings <ArrowUpDown className="w-3 h-3" /></span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr
                    key={user.id}
                    onClick={() => router.push(`/admin/users/${user.id}`)}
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
                          {user.emailVerifiedAt && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                        </div>
                        {user.phone && (
                          <div className="flex items-center gap-2 text-slate-600 text-xs font-medium">
                            <Smartphone className="w-3.5 h-3.5 opacity-70" /> {user.phone}
                            {user.phoneVerifiedAt && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {user.vehicles[0] ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Car className="w-3.5 h-3.5 text-slate-400" /> {user.vehicles[0].plateNumber}
                          <span className="text-slate-400">({user.vehicles[0].vehicleType})</span>
                        </span>
                      ) : (
                        <span className="text-slate-300">No vehicle</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {user.isActive ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border shadow-sm bg-emerald-50 text-emerald-700 border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border shadow-sm bg-rose-50 text-rose-700 border-rose-200">
                          <Ban className="w-3 h-3" /> Suspended
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-700">
                      {user._count.bookings}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-slate-400 text-sm">No drivers found.</td>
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
    </div>
  );
}

function KpiCard({ title, value, icon: Icon, color, bg }: { title: string, value: string, icon: React.ElementType, color: string, bg: string }) {
  return (
    <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm flex items-center gap-3 hover:border-slate-300 transition-colors">
      <div className={`p-2.5 rounded-xl ${bg} ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xl font-extrabold text-slate-900 tracking-tight">{value}</p>
        <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">{title}</h3>
      </div>
    </div>
  );
}
