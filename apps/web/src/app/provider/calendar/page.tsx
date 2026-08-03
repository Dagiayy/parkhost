"use client";

import { ChevronLeft, ChevronRight, Clock, Car, CalendarDays, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { listFacilityBookings, Booking, BookingStatus } from '@/lib/bookings';

const STATUS_STYLES: Record<BookingStatus, string> = {
  PENDING_PAYMENT: 'bg-amber-100 text-amber-800 border-amber-200',
  CONFIRMED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CHECKED_IN: 'bg-blue-100 text-blue-800 border-blue-200',
  COMPLETED: 'bg-slate-100 text-slate-600 border-slate-200',
  CANCELLED: 'bg-rose-50 text-rose-500 border-rose-100 line-through',
  EXPIRED: 'bg-slate-50 text-slate-400 border-slate-100 line-through',
  NO_SHOW: 'bg-rose-50 text-rose-500 border-rose-100',
  DISPUTED: 'bg-orange-100 text-orange-800 border-orange-200',
  REFUNDED: 'bg-purple-50 text-purple-600 border-purple-100',
};

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export default function CalendarPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  useEffect(() => {
    (async () => {
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) setFacilityId(res.facilities[0].id);
      } catch (err) {
        console.error('Failed loading facilities', err);
      }
    })();
  }, []);

  useEffect(() => {
    if (!facilityId) return;
    setLoading(true);
    listFacilityBookings(facilityId)
      .then((res) => setBookings(res.bookings))
      .catch((err) => console.error('Failed loading bookings', err))
      .finally(() => setLoading(false));
  }, [facilityId]);

  const bookingsByDay = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const b of bookings) {
      const key = new Date(b.startTime).toDateString();
      const list = map.get(key) ?? [];
      list.push(b);
      map.set(key, list);
    }
    return map;
  }, [bookings]);

  const selectedDayBookings = (bookingsByDay.get(selectedDate.toDateString()) ?? [])
    .slice()
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  // Monday-first grid for the visible month, padded with leading blanks.
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = (firstOfMonth.getDay() + 6) % 7; // Mon=0..Sun=6
  const today = new Date();

  const monthLabel = currentMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <CalendarDays className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Availability Calendar</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            View upcoming and past bookings for your facility, day by day.
          </p>
        </div>
      </div>

      {facilities.length > 1 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-2">
          <label className="text-sm font-bold text-slate-700">Facility:</label>
          <select
            value={facilityId}
            onChange={(e) => setFacilityId(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {facilities.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.city})</option>)}
          </select>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-slate-900">{monthLabel}</h1>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-600" />
                </button>
                <button
                  onClick={() => {
                    const d = new Date();
                    d.setDate(1);
                    setCurrentMonth(d);
                    setSelectedDate(new Date());
                  }}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors shadow-sm"
                >
                  Today
                </button>
                <button
                  onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <ChevronRight className="w-4 h-4 text-slate-600" />
                </button>
              </div>
            </div>
            {loading && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
          </div>

          <div className="flex-1 overflow-auto p-4 sm:p-6">
            <div className="grid grid-cols-7 gap-2 sm:gap-4">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                <div key={day} className="text-center text-sm font-semibold text-slate-500 pb-2 border-b border-slate-100">{day}</div>
              ))}
              {Array.from({ length: leadingBlanks }).map((_, i) => <div key={`blank-${i}`}></div>)}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const dayDate = new Date(year, month, dayNum);
                const isToday = sameDay(dayDate, today);
                const isSelected = sameDay(dayDate, selectedDate);
                const dayBookings = bookingsByDay.get(dayDate.toDateString()) ?? [];
                return (
                  <div
                    key={dayNum}
                    onClick={() => setSelectedDate(dayDate)}
                    className={`min-h-[100px] border rounded-xl p-2 hover:border-emerald-300 hover:shadow-sm transition-all cursor-pointer group ${isSelected ? 'border-emerald-400 bg-emerald-50/40' : 'border-slate-100'}`}
                  >
                    <span className={`text-sm font-medium ${isToday ? 'bg-emerald-600 text-white w-7 h-7 rounded-full flex items-center justify-center shadow-sm shadow-emerald-500/30' : 'text-slate-700 w-7 h-7 flex items-center justify-center'}`}>
                      {dayNum}
                    </span>
                    <div className="space-y-1 mt-1">
                      {dayBookings.slice(0, 2).map((b) => (
                        <div key={b.id} className={`text-xs p-1.5 rounded-md truncate font-medium border ${STATUS_STYLES[b.status]}`}>
                          {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {b.driver?.name ?? 'Driver'}
                        </div>
                      ))}
                      {dayBookings.length > 2 && (
                        <div className="text-[11px] font-bold text-slate-400 pl-1">+{dayBookings.length - 2} more</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="w-80 bg-white rounded-2xl border border-slate-100 shadow-sm hidden lg:flex flex-col overflow-hidden shrink-0">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">
              {selectedDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </h2>
            <p className="text-sm text-emerald-600 font-medium mt-1">
              {selectedDayBookings.length} {selectedDayBookings.length === 1 ? 'Booking' : 'Bookings'}
            </p>
          </div>
          <div className="flex-1 p-6 space-y-4 overflow-auto">
            {selectedDayBookings.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No bookings on this day.</p>
            ) : (
              selectedDayBookings.map((b) => (
                <Link
                  key={b.id}
                  href="/provider/bookings"
                  className="block border border-slate-200 rounded-xl p-4 hover:border-emerald-300 hover:bg-slate-50 transition-colors shadow-sm group"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className={`text-xs font-bold px-2 py-1 rounded-md border ${STATUS_STYLES[b.status]}`}>{b.status.replace('_', ' ')}</span>
                    <span className="text-sm font-bold text-slate-900">{Number(b.total).toFixed(2)} ETB</span>
                  </div>
                  <h3 className="font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">{b.driver?.name ?? 'Driver'}</h3>
                  <p className="text-sm text-slate-500 flex items-center mt-2">
                    <Clock className="w-3 h-3 mr-1.5 text-slate-400" />
                    {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  {b.vehicle && (
                    <p className="text-sm text-slate-500 flex items-center mt-1">
                      <Car className="w-3 h-3 mr-1.5 text-slate-400" /> {b.vehicle.plateNumber} ({b.vehicle.vehicleType})
                    </p>
                  )}
                </Link>
              ))
            )}
            <Link
              href="/provider/settings"
              className="block w-full text-center py-3 bg-white border-2 border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm"
            >
              Open/Close Facility in Settings
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
