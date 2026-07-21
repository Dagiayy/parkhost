"use client";

import { useState } from 'react';
import { 
  ListOrdered, Search, Filter, Calendar, MapPin, Car, 
  MoreVertical, CheckCircle, XCircle, Clock, AlertTriangle, UserPlus, FileEdit
} from 'lucide-react';

export default function BookingsPage() {
  const [activeTab, setActiveTab] = useState<'today' | 'upcoming'>('today');

  const todayBookings = [
    { id: 'BK-90210', user: 'Betty Abebe', phone: '+251 911 234 567', plate: 'AA 12345', location: 'Downtown Plaza Garage', start: '14:00', end: '16:00', status: 'Active' },
    { id: 'BK-90209', user: 'John Doe', phone: '+1 555 123 4567', plate: 'CA 5XYZ', location: 'Central Station P1', start: '09:00', end: '11:00', status: 'Completed' },
    { id: 'BK-90207', user: 'Abebe Bikila', phone: '+251 933 456 789', plate: 'ET 11223', location: 'Downtown Plaza Garage', start: '10:00', end: '12:00', status: 'No-Show' },
  ];

  const upcomingBookings = [
    { id: 'BK-90211', user: 'Dagmawi T.', phone: '+251 922 345 678', plate: 'OR 98765', location: 'Airport Terminal A', start: '2026-07-22 15:30', end: '2026-07-22 18:30', status: 'Upcoming' },
    { id: 'BK-90212', user: 'Sarah Smith', phone: '+44 7700 900', plate: 'LDN 890', location: 'Stadium West Lot', start: '2026-07-25 18:00', end: '2026-07-25 22:00', status: 'Upcoming' },
  ];

  const bookingsToDisplay = activeTab === 'today' ? todayBookings : upcomingBookings;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <ListOrdered className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Booking Management</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Manage reservations, handle walk-ins, and monitor daily operations.
          </p>
        </div>
        <div className="relative z-10 mt-6 md:mt-0">
          <button className="flex items-center px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg transition-colors border border-emerald-400">
            <UserPlus className="w-5 h-5 mr-2" />
            Add Walk-in Booking
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        
        {/* Tabs & Search */}
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex flex-col lg:flex-row gap-4 justify-between items-center">
          <div className="flex bg-slate-200/50 p-1 rounded-xl w-full lg:w-auto">
            <button 
              onClick={() => setActiveTab('today')}
              className={`flex-1 lg:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'today' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Today's Bookings
            </button>
            <button 
              onClick={() => setActiveTab('upcoming')}
              className={`flex-1 lg:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'upcoming' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Upcoming
            </button>
          </div>

          <div className="flex gap-4 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" placeholder="Search code, phone, or plate..." className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none bg-white" />
            </div>
            <button className="flex items-center px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b border-slate-100 text-sm font-semibold text-slate-500 uppercase tracking-wider">
                <th className="p-4 pl-6">ID & Driver</th>
                <th className="p-4">Vehicle Details</th>
                <th className="p-4">Location & Time</th>
                <th className="p-4">Status</th>
                <th className="p-4 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {bookingsToDisplay.map((booking) => (
                <tr key={booking.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="p-4 pl-6">
                    <div className="font-mono font-bold text-slate-900">{booking.id}</div>
                    <div className="text-sm font-medium text-slate-700 mt-1">{booking.user}</div>
                    <div className="text-xs text-slate-500">{booking.phone}</div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center text-sm text-slate-700 font-medium">
                      <Car className="w-4 h-4 mr-2 text-slate-400" />
                      {booking.plate}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center text-sm font-medium text-slate-900 mb-1">
                      <MapPin className="w-4 h-4 mr-1 text-slate-400" />
                      {booking.location}
                    </div>
                    <div className="flex items-center text-xs text-slate-500 font-medium">
                      <Clock className="w-3 h-3 mr-1" />
                      {booking.start} - {booking.end}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 text-xs font-bold rounded-md border ${
                      booking.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      booking.status === 'Completed' ? 'bg-slate-100 text-slate-600 border-slate-200' :
                      booking.status === 'No-Show' ? 'bg-red-50 text-red-700 border-red-200' :
                      'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}>
                      {booking.status}
                    </span>
                  </td>
                  <td className="p-4 pr-6 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      
                      {booking.status === 'Upcoming' && (
                        <>
                          <button title="Confirm Arrival" className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg"><CheckCircle className="w-4 h-4" /></button>
                          <button title="Mark No-show" className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg"><AlertTriangle className="w-4 h-4" /></button>
                        </>
                      )}
                      
                      {booking.status === 'Active' && (
                        <>
                          <button title="Extend Session" className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg"><Clock className="w-4 h-4" /></button>
                          <button title="End Session" className="p-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg"><XCircle className="w-4 h-4" /></button>
                        </>
                      )}

                      <div className="relative group/menu">
                        <button className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        {/* Mock Dropdown for additional actions */}
                        <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl opacity-0 invisible group-hover/menu:opacity-100 group-hover/menu:visible transition-all z-10 p-2">
                          <button className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg font-medium flex items-center">
                            <FileEdit className="w-4 h-4 mr-2" /> View Details
                          </button>
                          {(booking.status === 'Active' || booking.status === 'Upcoming') && (
                            <button className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg font-medium flex items-center">
                              <MapPin className="w-4 h-4 mr-2" /> Move Booking
                            </button>
                          )}
                          {(booking.status === 'Upcoming' || booking.status === 'Active') && (
                            <button className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg font-medium flex items-center">
                              <XCircle className="w-4 h-4 mr-2" /> Cancel (with reason)
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {bookingsToDisplay.length === 0 && (
            <div className="p-12 text-center text-slate-500 font-medium">
              No bookings found for this category.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
