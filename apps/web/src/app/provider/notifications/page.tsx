"use client";

import { useEffect, useState } from 'react';
import { Bell, CheckCheck, RefreshCw, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  AppNotification,
} from '@/lib/notifications';

function notificationLink(payload: Record<string, unknown>): { href: string; label: string } | null {
  if (typeof payload.incidentId === 'string') return { href: '/provider/incidents', label: 'View Incident' };
  if (typeof payload.bookingId === 'string') return { href: '/provider/bookings', label: 'View Booking' };
  if (typeof payload.facilityId === 'string') return { href: '/provider/spots', label: 'View Facility' };
  if (typeof payload.deviceSessionId === 'string') return { href: '/provider/settings', label: 'Review Sessions' };
  return null;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listNotifications();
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

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Bell className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Manager Notifications</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Monitor critical facility alerts, operational issues, and customer updates in real-time.
          </p>
        </div>
        <div className="relative z-10 mt-6 md:mt-0 flex gap-2">
          <button
            onClick={handleMarkAllRead}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow transition-colors flex items-center gap-1.5 text-sm"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All as Read
          </button>
          <button
            onClick={loadNotifications}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl border border-white/20 transition-colors backdrop-blur-sm flex items-center gap-1.5 text-sm"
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

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50 font-bold text-slate-800 text-sm flex justify-between">
          <span>Facility Notifications ({notifications.length})</span>
          <span className="text-xs text-emerald-700">{unreadCount} Unread</span>
        </div>

        <div className="divide-y divide-slate-100">
          {loading ? (
            <div className="p-12 text-center text-slate-400 text-sm">Loading notifications...</div>
          ) : notifications.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-sm font-medium">No notifications in your inbox.</div>
          ) : (
            notifications.map((notif) => {
              const link = notificationLink(notif.payload ?? {});
              return (
                <div
                  key={notif.id}
                  className={`p-6 flex justify-between items-start transition-colors ${
                    notif.readAt ? 'bg-white' : 'bg-emerald-50/40'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${notif.readAt ? 'bg-slate-300' : 'bg-emerald-500'}`} />
                      <h4 className="font-bold text-slate-900 text-base">{notif.title}</h4>
                      <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                        {notif.type}
                      </span>
                    </div>
                    <p className="text-slate-600 text-sm pl-4.5">{notif.body}</p>
                    <p className="text-xs text-slate-400 pl-4.5">{new Date(notif.createdAt).toLocaleString()}</p>
                    {link && (
                      <Link href={link.href} className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline pl-4.5 pt-1">
                        {link.label} <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>

                  {!notif.readAt && (
                    <button
                      onClick={() => handleMarkRead(notif.id)}
                      className="text-xs font-bold text-emerald-700 hover:underline shrink-0 ml-4"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
