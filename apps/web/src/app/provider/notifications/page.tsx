"use client";

import { 
  Bell, AlertTriangle, Info, CheckCircle2, 
  Car, Wallet, Users, AlertCircle 
} from 'lucide-react';

export default function NotificationsPage() {
  const notifications = [
    {
      id: 'NOT-1',
      type: 'Capacity',
      priority: 'high',
      title: 'Facility Nearly Full',
      message: 'Downtown Garage is currently at 95% capacity. Only 5 walk-in spaces remain.',
      time: '10 mins ago',
      icon: <Car className="w-5 h-5 text-red-600" />
    },
    {
      id: 'NOT-2',
      type: 'Customer',
      priority: 'medium',
      title: 'Driver Approaching',
      message: 'Booking BK-90210 (John Smith) is 2 minutes away from the entrance.',
      time: '14 mins ago',
      icon: <AlertCircle className="w-5 h-5 text-amber-600" />
    },
    {
      id: 'NOT-3',
      type: 'Operational',
      priority: 'high',
      title: 'Cash Reconciliation Difference',
      message: 'Attendant ST-002 reported a drawer shortage of $15.00 upon closing shift.',
      time: '1 hour ago',
      icon: <Wallet className="w-5 h-5 text-red-600" />
    },
    {
      id: 'NOT-4',
      type: 'Customer',
      priority: 'medium',
      title: 'Payment Failure',
      message: 'Automatic payment failed for exiting vehicle AA-12345. Manual collection required.',
      time: '2 hours ago',
      icon: <AlertTriangle className="w-5 h-5 text-amber-600" />
    },
    {
      id: 'NOT-5',
      type: 'Operational',
      priority: 'low',
      title: 'New Reservation',
      message: 'New booking BK-91102 confirmed for tomorrow 09:00 AM.',
      time: '3 hours ago',
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />
    },
    {
      id: 'NOT-6',
      type: 'Customer',
      priority: 'medium',
      title: 'Overstay Detected',
      message: 'Vehicle XY-8821 has exceeded their booking by 45 minutes.',
      time: '4 hours ago',
      icon: <AlertCircle className="w-5 h-5 text-amber-600" />
    },
    {
      id: 'NOT-7',
      type: 'Operational',
      priority: 'high',
      title: 'Staff Shift Not Closed',
      message: 'Attendant ST-001 did not close their shift ending at 16:00.',
      time: 'Yesterday',
      icon: <Users className="w-5 h-5 text-red-600" />
    }
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-amber-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Bell className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Manager Notifications</h1>
          <p className="text-amber-100/80 text-lg leading-relaxed">
            Monitor critical facility alerts, operational issues, and customer updates in real-time.
          </p>
        </div>
        <div className="relative z-10 mt-6 md:mt-0">
          <button className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white font-medium rounded-xl border border-white/20 transition-colors backdrop-blur-sm">
            Mark All as Read
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* Filters Sidebar */}
        <div className="md:col-span-1 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
            <h3 className="font-bold text-slate-900 mb-4 px-2">Filter Alerts</h3>
            <div className="space-y-1">
              <button className="w-full text-left px-4 py-2.5 rounded-xl bg-amber-50 text-amber-700 font-bold">
                All Notifications <span className="float-right bg-amber-200 px-2 py-0.5 rounded text-xs">7</span>
              </button>
              <button className="w-full text-left px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-50 font-medium">
                Capacity Alerts <span className="float-right bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-xs">1</span>
              </button>
              <button className="w-full text-left px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-50 font-medium">
                Operational Issues <span className="float-right bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-xs">3</span>
              </button>
              <button className="w-full text-left px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-50 font-medium">
                Customer Updates <span className="float-right bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-xs">3</span>
              </button>
            </div>
          </div>
        </div>

        {/* Notifications List */}
        <div className="md:col-span-3">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="divide-y divide-slate-100">
              {notifications.map(notif => (
                <div key={notif.id} className="p-6 hover:bg-slate-50 transition-colors flex gap-4">
                  <div className={`shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
                    notif.priority === 'high' ? 'bg-red-100' : 
                    notif.priority === 'medium' ? 'bg-amber-100' : 
                    'bg-emerald-100'
                  }`}>
                    {notif.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="text-base font-bold text-slate-900">{notif.title}</h4>
                      <span className="text-xs font-medium text-slate-400 whitespace-nowrap ml-4">{notif.time}</span>
                    </div>
                    <p className="text-slate-600 text-sm mb-3">{notif.message}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{notif.type}</span>
                      <div className="flex gap-2">
                        <button className="text-xs font-bold text-emerald-600 hover:bg-emerald-50 px-3 py-1.5 rounded-lg transition-colors">Take Action</button>
                        <button className="text-xs font-medium text-slate-500 hover:bg-slate-100 px-3 py-1.5 rounded-lg transition-colors">Dismiss</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
