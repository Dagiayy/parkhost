"use client";

import { useEffect, useState } from 'react';
import {
  Bell, RefreshCw, CheckCheck, X, Tag, Radio, Megaphone, Loader2, Search, Users
} from 'lucide-react';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  broadcastNotification,
  AppNotification,
} from '@/lib/notifications';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { listAdminUsers, AdminUserListItem } from '@/lib/adminUsers';

const BROADCAST_ROLES = ['SUPER_ADMIN', 'OPS_ADMIN', 'SUPPORT_AGENT'];

export default function NotificationsManagement() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AppNotification | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);

  const loadNotifications = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listNotifications({ pageSize: 50 });
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      await loadNotifications();
    } catch (err: any) {
      alert(err.message ?? 'Failed to mark read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      await loadNotifications();
    } catch (err: any) {
      alert(err.message ?? 'Failed to mark all read');
    }
  };

  const handleOpen = async (notif: AppNotification) => {
    setSelected(notif);
    if (!notif.readAt) {
      try {
        await markNotificationRead(notif.id);
        await loadNotifications();
      } catch {
        // Detail view already opened - a failed mark-read shouldn't block viewing it.
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Notifications</h1>
          <p className="text-slate-500 mt-1 text-sm">Your own in-app notification inbox.</p>
        </div>
        <div className="flex gap-2">
          {user && BROADCAST_ROLES.includes(user.role) && (
            <button
              onClick={() => setComposerOpen(true)}
              className="flex items-center gap-2 bg-slate-900 text-white hover:bg-slate-800 font-bold text-sm px-4 py-2 rounded-lg transition-colors"
            >
              <Megaphone className="w-4 h-4" />
              New Announcement
            </button>
          )}
          <button
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0}
            className="flex items-center gap-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-sm px-4 py-2 rounded-lg transition-colors border border-emerald-200 disabled:opacity-40"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </button>
          <button
            onClick={loadNotifications}
            className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50 font-bold text-slate-800 text-sm flex justify-between">
          <span className="flex items-center gap-2"><Bell className="w-4 h-4 text-emerald-600" /> Inbox ({notifications.length})</span>
          <span className="text-xs text-emerald-700">{unreadCount} Unread</span>
        </div>

        <div className="divide-y divide-slate-100">
          {loading ? (
            <div className="text-center py-12 text-slate-400 text-sm">Loading notifications...</div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm font-medium">No notifications in your inbox.</div>
          ) : (
            notifications.map((notif) => (
              <button
                key={notif.id}
                onClick={() => handleOpen(notif)}
                className={`w-full text-left p-5 flex justify-between items-start gap-4 transition-colors hover:bg-slate-50 ${
                  notif.readAt ? 'bg-white' : 'bg-emerald-50/30'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${notif.readAt ? 'bg-slate-300' : 'bg-emerald-500'}`} />
                    <h4 className="font-bold text-slate-900 text-sm truncate">{notif.title}</h4>
                    <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded uppercase flex-shrink-0">
                      {notif.type}
                    </span>
                  </div>
                  <p className="text-slate-600 text-xs pl-4 truncate">{notif.body}</p>
                  <p className="text-[10px] text-slate-400 pl-4">{new Date(notif.createdAt).toLocaleString()}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {selected && <NotificationDetailModal notification={selected} onClose={() => setSelected(null)} />}
      {composerOpen && (
        <BroadcastComposerModal
          onClose={() => setComposerOpen(false)}
          onSent={() => {
            setComposerOpen(false);
            loadNotifications();
          }}
        />
      )}
    </div>
  );
}

function BroadcastComposerModal({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const [type, setType] = useState<'SYSTEM_ANNOUNCEMENT' | 'PROMOTION'>('SYSTEM_ANNOUNCEMENT');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [target, setTarget] = useState<'all' | 'one'>('all');
  const [driverSearch, setDriverSearch] = useState('');
  const [driverResults, setDriverResults] = useState<AdminUserListItem[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<AdminUserListItem | null>(null);
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (target !== 'one' || !driverSearch.trim() || selectedDriver) {
      setDriverResults([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await listAdminUsers({ role: 'DRIVER', search: driverSearch.trim(), pageSize: 5 });
        if (!cancelled) setDriverResults(res.users);
      } catch {
        // Best-effort live search - a failed lookup just shows no results.
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [driverSearch, target, selectedDriver]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    if (target === 'one' && !selectedDriver) {
      setError('Search for and select a driver to target.');
      return;
    }
    setSending(true);
    setError(null);
    try {
      const res = await broadcastNotification({
        type,
        title: title.trim(),
        body: body.trim(),
        targetUserId: target === 'one' ? selectedDriver!.id : undefined,
      });
      alert(`Sent to ${res.recipientCount} driver${res.recipientCount === 1 ? '' : 's'}.`);
      onSent();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to send announcement');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900 text-lg flex items-center gap-2"><Megaphone className="w-4 h-4 text-emerald-600" /> New Announcement</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold p-3 rounded-lg">{error}</div>}

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block">Type</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setType('SYSTEM_ANNOUNCEMENT')} className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold border ${type === 'SYSTEM_ANNOUNCEMENT' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-slate-500 border-slate-200'}`}>
                System Announcement
              </button>
              <button type="button" onClick={() => setType('PROMOTION')} className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold border ${type === 'PROMOTION' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-slate-500 border-slate-200'}`}>
                Promotion
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block">Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500" placeholder="e.g. Scheduled maintenance tonight" />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block">Message</label>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} required rows={4}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 resize-none" placeholder="What drivers will see in the notification" />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block">Send To</label>
            <div className="flex gap-2 mb-2">
              <button type="button" onClick={() => { setTarget('all'); setSelectedDriver(null); }} className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border ${target === 'all' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-slate-500 border-slate-200'}`}>
                <Users className="w-3.5 h-3.5" /> All Drivers
              </button>
              <button type="button" onClick={() => setTarget('one')} className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold border ${target === 'one' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-slate-500 border-slate-200'}`}>
                Specific Driver
              </button>
            </div>
            {target === 'one' && (
              <div>
                {selectedDriver ? (
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-xs">
                    <span className="font-semibold text-emerald-800">{selectedDriver.name} · {selectedDriver.email}</span>
                    <button type="button" onClick={() => { setSelectedDriver(null); setDriverSearch(''); }} className="text-emerald-700 hover:text-emerald-900"><X className="w-3.5 h-3.5" /></button>
                  </div>
                ) : (
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input value={driverSearch} onChange={(e) => setDriverSearch(e.target.value)} placeholder="Search by name, phone, or email…"
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-emerald-500" />
                    {(searching || driverResults.length > 0) && (
                      <div className="mt-1 border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100 max-h-40 overflow-y-auto">
                        {searching ? (
                          <div className="px-3 py-2 text-xs text-slate-400 flex items-center gap-1.5"><Loader2 className="w-3 h-3 animate-spin" /> Searching…</div>
                        ) : (
                          driverResults.map((d) => (
                            <button type="button" key={d.id} onClick={() => { setSelectedDriver(d); setDriverResults([]); }} className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50">
                              <span className="font-semibold text-slate-800">{d.name}</span> <span className="text-slate-400">· {d.email}</span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="p-5 border-t border-slate-100 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
          <button type="submit" disabled={sending} className="px-4 py-2 rounded-lg text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5">
            {sending && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Send
          </button>
        </div>
      </form>
    </div>
  );
}

function NotificationDetailModal({ notification, onClose }: { notification: AppNotification; onClose: () => void }) {
  const payloadEntries = Object.entries(notification.payload ?? {});

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-slate-900 text-lg leading-tight">{notification.title}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{new Date(notification.createdAt).toLocaleString()}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
              <Tag className="w-3 h-3" /> {notification.type}
            </span>
            {notification.channels.map((c) => (
              <span key={c} className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-50 text-indigo-700">
                <Radio className="w-3 h-3" /> {c}
              </span>
            ))}
          </div>
          <p className="text-sm text-slate-700 bg-slate-50 border border-slate-100 rounded-lg p-3">{notification.body}</p>
          {payloadEntries.length > 0 && (
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Details</p>
              <div className="text-xs space-y-1 font-mono bg-slate-900 text-slate-200 rounded-lg p-3 overflow-x-auto">
                {payloadEntries.map(([k, v]) => (
                  <div key={k}><span className="text-slate-400">{k}:</span> {String(v)}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
