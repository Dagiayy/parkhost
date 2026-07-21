"use client";

import { useState } from 'react';
import { 
  CalendarCheck, Search, Filter, Plus, Clock, 
  MapPin, User, Car, AlertTriangle, MoreVertical, 
  CheckCircle, XCircle, RotateCcw, AlertOctagon, Power, Activity
} from 'lucide-react';

const mockBookings = [
  { id: 'BK-90210', user: 'Betty Abebe', phone: '+251 911 234 567', plate: 'AA 12345', location: 'Downtown Plaza Garage', start: '2026-07-21 14:00', end: '2026-07-21 16:00', status: 'Active', price: '$8.00' },
  { id: 'BK-90211', user: 'Dagmawi T.', phone: '+251 922 345 678', plate: 'OR 98765', location: 'Airport Terminal A', start: '2026-07-21 15:30', end: '2026-07-22 15:30', status: 'Upcoming', price: '$24.00' },
  { id: 'BK-90209', user: 'John Doe', phone: '+1 555 123 4567', plate: 'CA 5XYZ', location: 'Central Station P1', start: '2026-07-21 09:00', end: '2026-07-21 11:00', status: 'Completed', price: '$5.00' },
  { id: 'BK-90208', user: 'Jane Smith', phone: '+44 7700 900', plate: 'LDN 890', location: 'Stadium West Lot', start: '2026-07-21 18:00', end: '2026-07-21 22:00', status: 'Cancelled', price: '$15.00' },
  { id: 'BK-90207', user: 'Abebe Bikila', phone: '+251 933 456 789', plate: 'ET 11223', location: 'Downtown Plaza Garage', start: '2026-07-21 10:00', end: '2026-07-21 12:00', status: 'No-Show', price: '$8.00' },
];

export default function BookingManagement() {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Booking Management</h1>
          <p className="text-slate-500 mt-1 text-sm">Monitor, create, and manage parking reservations across all facilities.</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Power className="w-4 h-4" />
            Emergency Override
          </button>
          <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            Create Booking
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard title="Active Sessions" value="1,842" icon={Clock} color="text-emerald-500" bg="bg-emerald-50" />
        <KpiCard title="Upcoming Today" value="458" icon={CalendarCheck} color="text-blue-500" bg="bg-blue-50" />
        <KpiCard title="Completed Today" value="1,120" icon={CheckCircle} color="text-indigo-500" bg="bg-indigo-50" />
        <KpiCard title="Cancelled" value="34" icon={XCircle} color="text-amber-500" bg="bg-amber-50" />
        <KpiCard title="No-Shows" value="12" icon={AlertTriangle} color="text-rose-500" bg="bg-rose-50" />
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by ID, user, phone, plate, or location..." 
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <input type="date" className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium" />
            <select className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium max-w-[150px]">
              <option value="">All Facilities</option>
              <option value="fac1">Downtown Plaza</option>
              <option value="fac2">Airport Term A</option>
            </select>
            <button className="flex items-center justify-center w-10 h-10 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200 uppercase tracking-wider font-bold">
              <tr>
                <th className="px-6 py-4">Booking Info</th>
                <th className="px-6 py-4">User & Vehicle</th>
                <th className="px-6 py-4">Facility & Times</th>
                <th className="px-6 py-4">Status & Price</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mockBookings.map((booking) => (
                <tr key={booking.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="font-bold text-emerald-700">{booking.id}</div>
                    <div className="text-[10px] font-semibold text-slate-400 mt-1 uppercase tracking-wider">Standard Reservation</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 font-bold text-slate-900">
                        <User className="w-3.5 h-3.5 text-slate-400" /> {booking.user}
                      </div>
                      <div className="text-xs font-medium text-slate-600 pl-5.5">{booking.phone}</div>
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                        <Car className="w-3.5 h-3.5 text-slate-400" /> {booking.plate}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 font-bold text-slate-800">
                        <MapPin className="w-3.5 h-3.5 text-blue-500" /> {booking.location}
                      </div>
                      <div className="text-xs font-medium text-slate-600 bg-slate-100 p-1.5 rounded-md inline-block border border-slate-200">
                        <span className="text-slate-400">In:</span> {booking.start} <br/>
                        <span className="text-slate-400">Out:</span> {booking.end}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-2">
                      <StatusBadge status={booking.status} />
                      <div className="font-extrabold text-slate-900 ml-1">{booking.price}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {booking.status === 'Active' && (
                        <button className="px-2.5 py-1.5 bg-rose-50 text-rose-600 font-bold text-[10px] uppercase tracking-wider rounded-md border border-rose-200 hover:bg-rose-100 transition-colors">
                          End Session
                        </button>
                      )}
                      {booking.status === 'Upcoming' && (
                        <>
                          <button className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Mark Arrived">
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Modify Times">
                            <Clock className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {(booking.status === 'Cancelled' || booking.status === 'No-Show') && (
                        <button className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors" title="Approve Refund">
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}
                      <button className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-sm">
          <span className="text-slate-500 font-medium">Showing 1 to 5 of 3,291 bookings</span>
          <div className="flex gap-1">
            <button className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-400 cursor-not-allowed font-medium">Previous</button>
            <button className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-medium">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, icon: Icon, color, bg }: { title: string, value: string, icon: React.ElementType, color: string, bg: string }) {
  return (
    <div className="bg-white rounded-xl p-4 border border-slate-200 flex flex-col justify-between hover:border-slate-300 transition-colors">
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-lg ${bg} ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        <h3 className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">{title}</h3>
      </div>
      <p className="text-2xl font-extrabold text-slate-900 tracking-tight pl-1">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  let color = 'bg-slate-100 text-slate-700 border-slate-200';
  let Icon = Clock;

  if (status === 'Active') {
    color = 'bg-emerald-50 text-emerald-700 border-emerald-200 animate-pulse';
    Icon = Activity;
  } else if (status === 'Upcoming') {
    color = 'bg-blue-50 text-blue-700 border-blue-200';
    Icon = Clock;
  } else if (status === 'Completed') {
    color = 'bg-indigo-50 text-indigo-700 border-indigo-200';
    Icon = CheckCircle;
  } else if (status === 'Cancelled') {
    color = 'bg-slate-100 text-slate-600 border-slate-200';
    Icon = XCircle;
  } else if (status === 'No-Show') {
    color = 'bg-rose-50 text-rose-700 border-rose-200';
    Icon = AlertOctagon;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border shadow-sm ${color}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}
