"use client";

import { useEffect, useMemo, useState } from 'react';
import { formatDistanceToNowStrict } from 'date-fns';
import {
  Bell, BellOff, CheckCheck, RefreshCw, ArrowRight, Check, AlertCircle,
  Calendar, CreditCard, ShieldAlert, AlertTriangle, MapPin, Clock, XCircle, Loader2,
} from 'lucide-react';
import Link from 'next/link';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  AppNotification,
} from '@/lib/notifications';
import { SpotlightCard } from '@/components/SpotlightCard';

function notificationLink(payload: Record<string, unknown>): { href: string; label: string } | null {
  if (typeof payload.incidentId === 'string') return { href: '/provider/incidents', label: 'View Incident' };
  if (typeof payload.bookingId === 'string') return { href: '/provider/bookings', label: 'View Booking' };
  if (typeof payload.facilityId === 'string') return { href: '/provider/spots', label: 'View Facility' };
  if (typeof payload.deviceSessionId === 'string') return { href: '/provider/settings', label: 'Review Sessions' };
  return null;
}

// Each notification type gets a consistent icon + tint rather than a generic bell dot for
// every row - lets a manager scan the list by category (a payment issue reads differently
// from a security alert) instead of reading every title.
const TYPE_STYLES: Record<string, { icon: typeof Bell; classes: string }> = {
  BOOKING_CONFIRMED: { icon: Calendar, classes: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' },
  NEW_RESERVATION: { icon: Calendar, classes: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' },
  ARRIVAL_REMINDER: { icon: Clock, classes: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400' },
  EXPIRATION_REMINDER: { icon: Clock, classes: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400' },
  OVERSTAY_WARNING: { icon: AlertTriangle, classes: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400' },
  CANCELLATION: { icon: XCircle, classes: 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400' },
  FACILITY_NEARLY_FULL: { icon: MapPin, classes: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' },
  FACILITY_CLOSED: { icon: MapPin, classes: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' },
  PAYMENT_SUCCESS: { icon: CreditCard, classes: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' },
  PAYMENT_FAILED: { icon: CreditCard, classes: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400' },
  REFUND_PROCESSED: { icon: CreditCard, classes: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400' },
  INCIDENT_ESCALATED: { icon: AlertTriangle, classes: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400' },
  SECURITY_NEW_DEVICE_LOGIN: { icon: ShieldAlert, classes: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400' },
  SECURITY_ACCOUNT_LOCKED: { icon: ShieldAlert, classes: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400' },
};
const DEFAULT_TYPE_STYLE = { icon: Bell, classes: 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400' };

function typeLabel(type: string): string {
  return type
    .toLowerCase()
    .split('_')
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join(' ');
}

function dateGroup(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return 'This Week';
  return 'Earlier';
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = async (unreadOnly: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await listNotifications({ unreadOnly, pageSize: 50 });
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications(filter === 'unread');
  }, [filter]);

  const handleMarkRead = async (id: string) => {
    setMarkingId(id);
    try {
      await markNotificationRead(id);
      await loadNotifications(filter === 'unread');
    } catch (err: any) {
      setError(err.message ?? 'Failed to mark notification read');
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      await loadNotifications(filter === 'unread');
    } catch (err: any) {
      setError(err.message ?? 'Failed to mark all as read');
    } finally {
      setMarkingAll(false);
    }
  };

  const grouped = useMemo(() => {
    const groups = new Map<string, AppNotification[]>();
    for (const notif of notifications) {
      const key = dateGroup(notif.createdAt);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(notif);
    }
    const order = ['Today', 'Yesterday', 'This Week', 'Earlier'];
    return order.filter((k) => groups.has(k)).map((k) => [k, groups.get(k)!] as const);
  }, [notifications]);

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Bell className="w-56 h-56" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="max-w-2xl">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-widest">
              Facility Alert Center
            </span>
            <h1 className="text-3xl font-black mt-2 tracking-tight">Notifications</h1>
            <p className="text-slate-300 text-sm mt-1.5 leading-relaxed">
              Reservation activity, payment events, security alerts, and facility status changes across your portfolio.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={handleMarkAllRead}
              disabled={markingAll || unreadCount === 0}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-sm transition-colors flex items-center gap-1.5 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {markingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCheck className="w-4 h-4" />}
              Mark All Read
            </button>
            <button
              onClick={() => loadNotifications(filter === 'unread')}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/15 transition-colors backdrop-blur-sm flex items-center gap-1.5 text-xs"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm p-4 rounded-xl font-semibold">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <SpotlightCard className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setFilter('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                filter === 'all' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                filter === 'unread' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Unread
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold leading-none">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {notifications.length} notification{notifications.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* List */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            <div className="p-16 text-center text-slate-400 flex items-center justify-center gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading notifications…
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-16 flex flex-col items-center text-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-1">
                <BellOff className="w-5 h-5 text-slate-400" />
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-sm font-bold">
                {filter === 'unread' ? "You're all caught up" : 'No notifications yet'}
              </p>
              <p className="text-slate-400 text-xs max-w-xs">
                {filter === 'unread'
                  ? 'There are no unread notifications on this account.'
                  : 'Reservation, payment, and facility alerts will appear here as they happen.'}
              </p>
            </div>
          ) : (
            grouped.map(([label, items]) => (
              <div key={label}>
                <div className="px-6 pt-4 pb-2 text-[11px] font-extrabold uppercase tracking-widest text-slate-400 bg-slate-50/50 dark:bg-slate-800/20">
                  {label}
                </div>
                {items.map((notif) => {
                  const link = notificationLink(notif.payload ?? {});
                  const style = TYPE_STYLES[notif.type] ?? DEFAULT_TYPE_STYLE;
                  const Icon = style.icon;
                  return (
                    <div
                      key={notif.id}
                      className={`group px-6 py-4 flex items-start gap-4 transition-colors ${
                        notif.readAt ? '' : 'bg-emerald-50/40 dark:bg-emerald-950/10'
                      } hover:bg-slate-50 dark:hover:bg-slate-800/40`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.classes}`}>
                        <Icon className="w-4.5 h-4.5" />
                      </div>

                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm">{notif.title}</h4>
                          <span className="text-slate-300 dark:text-slate-600 text-[10px]">•</span>
                          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                            {typeLabel(notif.type)}
                          </span>
                          {!notif.readAt && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />}
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{notif.body}</p>
                        <div className="flex items-center gap-3 pt-0.5">
                          <span className="text-xs text-slate-400" title={new Date(notif.createdAt).toLocaleString()}>
                            {formatDistanceToNowStrict(new Date(notif.createdAt), { addSuffix: true })}
                          </span>
                          {link && (
                            <Link href={link.href} className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline">
                              {link.label} <ArrowRight className="w-3 h-3" />
                            </Link>
                          )}
                        </div>
                      </div>

                      {!notif.readAt && (
                        <button
                          onClick={() => handleMarkRead(notif.id)}
                          disabled={markingId === notif.id}
                          title="Mark as read"
                          className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-transparent hover:border-emerald-200 dark:hover:border-emerald-900 transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-100"
                        >
                          {markingId === notif.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </SpotlightCard>
    </div>
  );
}
