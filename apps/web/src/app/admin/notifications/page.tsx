"use client";

import { useEffect, useState } from 'react';
import { 
  Bell, Smartphone, Mail, Send, Radio,
  CheckCircle, Clock, MessageSquare, Zap, RefreshCw, CheckCheck
} from 'lucide-react';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  AppNotification,
} from '@/lib/notifications';

export default function NotificationsManagement() {
  const [activeTab, setActiveTab] = useState<'inbox' | 'compose' | 'automated'>('inbox');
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
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Notification Center & Alerts</h1>
          <p className="text-slate-500 mt-1 text-sm">Multi-channel push, SMS, and in-app message notifications.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-sm px-4 py-2 rounded-lg transition-colors border border-emerald-200"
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

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-slate-100/50 p-1 rounded-xl w-fit border border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab('inbox')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'inbox' ? 'bg-white text-slate-900 shadow-sm border' : 'text-slate-500'
          }`}
        >
          <Bell className="w-4 h-4 text-emerald-600" />
          Notification Inbox ({unreadCount} unread)
        </button>
        <button
          onClick={() => setActiveTab('compose')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all ${
            activeTab === 'compose' ? 'bg-white text-slate-900 shadow-sm border' : 'text-slate-500'
          }`}
        >
          <Send className="w-4 h-4 text-indigo-600" />
          Broadcast Announcement
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      {/* Inbox Tab */}
      {activeTab === 'inbox' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 font-bold text-slate-800 text-sm flex justify-between">
            <span>In-App Messages ({notifications.length})</span>
            <span className="text-xs text-emerald-700">{unreadCount} Unread</span>
          </div>

          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="text-center py-12 text-slate-400 text-sm">Loading notifications...</div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm font-medium">No notifications in your inbox.</div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-5 flex justify-between items-start transition-colors ${
                    notif.isRead ? 'bg-white' : 'bg-emerald-50/30'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${notif.isRead ? 'bg-slate-300' : 'bg-emerald-500'}`} />
                      <h4 className="font-bold text-slate-900 text-sm">{notif.title}</h4>
                      <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                        {notif.type}
                      </span>
                    </div>
                    <p className="text-slate-600 text-xs pl-4">{notif.message}</p>
                    <p className="text-[10px] text-slate-400 pl-4">{new Date(notif.createdAt).toLocaleString()}</p>
                  </div>

                  {!notif.isRead && (
                    <button
                      onClick={() => handleMarkRead(notif.id)}
                      className="text-xs font-bold text-emerald-700 hover:underline"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Broadcast Compose Tab */}
      {activeTab === 'compose' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 max-w-xl space-y-4">
          <h3 className="font-bold text-slate-900 text-base">Broadcast Announcement</h3>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Title</label>
            <input type="text" placeholder="Title" className="w-full border rounded-lg p-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Message</label>
            <textarea rows={3} placeholder="Broadcast details" className="w-full border rounded-lg p-2 text-sm" />
          </div>
          <button className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-lg hover:bg-emerald-700">
            Send Broadcast
          </button>
        </div>
      )}
    </div>
  );
}
