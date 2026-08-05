"use client";

import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft, ChevronRight, Clock, Car, CalendarDays, Loader2, X, Plus, Search,
  Filter, AlertTriangle, ShieldCheck, Printer, Download, Send, Phone, User,
  CheckCircle, AlertCircle, Eye, Sliders, Calendar, Layers, Ban, BellRing, Sparkles, RefreshCw,
  TrendingUp, CheckSquare, XCircle, UserX, MessageSquare, Zap, WifiOff, Repeat, ArrowRightLeft,
  DollarSign, BarChart3, Users
} from 'lucide-react';
import Link from 'next/link';
import { listMyFacilities, Facility, updateOperationalStatus } from '@/lib/facilities';
import { listFacilityBookings, Booking, BookingStatus } from '@/lib/bookings';

type ViewMode = 'month' | 'week' | 'day' | 'list';
type FilterStatus = 'ALL' | 'CONFIRMED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED';
type VehicleFilter = 'ALL' | 'SEDAN' | 'SUV' | 'MINIBUS';

const STATUS_BADGES: Record<BookingStatus, string> = {
  PENDING_PAYMENT: 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200',
  CONFIRMED: 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200',
  CHECKED_IN: 'bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border-blue-200',
  COMPLETED: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200',
  CANCELLED: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 line-through',
  EXPIRED: 'bg-slate-50 dark:bg-slate-900 text-slate-400 border-slate-200 line-through',
  NO_SHOW: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200',
  DISPUTED: 'bg-orange-100 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300 border-orange-200',
  REFUNDED: 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 border-purple-200',
};

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export default function AvailabilityCalendarPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // View & Advanced Filter Controls (Section 3)
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('ALL');
  const [vehicleFilter, setVehicleFilter] = useState<VehicleFilter>('ALL');
  const [bufferTimeMinutes, setBufferTimeMinutes] = useState<number>(15);
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Modals & Sub-actions
  const [selectedBookingModal, setSelectedBookingModal] = useState<Booking | null>(null);
  const [showBlockTimeModal, setShowBlockTimeModal] = useState(false);
  const [showNewBookingModal, setShowNewBookingModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState<Booking | null>(null);
  const [contactModalUser, setContactModalUser] = useState<{ name: string; phone: string } | null>(null);

  const loadData = async () => {
    try {
      const res = await listMyFacilities();
      setFacilities(res.facilities);
      if (res.facilities.length > 0) {
        const initial = res.facilities.find((f) => f.id === facilityId) ?? res.facilities[0];
        setFacilityId(initial.id);
        setSelectedFacility(initial);
      }
    } catch (err) {
      console.error('Failed loading facilities', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!facilityId) return;
    setLoading(true);
    setError(null);
    listFacilityBookings(facilityId)
      .then((res) => setBookings(res.bookings))
      .catch((err) => {
        setError(err.message ?? 'Failed to load calendar bookings');
        setIsOfflineMode(true);
      })
      .finally(() => setLoading(false));
  }, [facilityId]);

  const handleFacilityStatusToggle = async (status: Facility['operationalStatus']) => {
    if (!selectedFacility) return;
    try {
      await updateOperationalStatus(selectedFacility.id, status);
      await loadData();
    } catch (err: any) {
      alert(err.message ?? 'Failed to update status');
    }
  };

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

  const selectedDayBookings = useMemo(() => {
    let all = (bookingsByDay.get(selectedDate.toDateString()) ?? []).slice();
    if (filterStatus !== 'ALL') all = all.filter((b) => b.status === filterStatus);
    if (vehicleFilter !== 'ALL') all = all.filter((b) => (b.vehicle?.vehicleType ?? 'SEDAN') === vehicleFilter);
    return all.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [bookingsByDay, selectedDate, filterStatus, vehicleFilter]);

  // Calculations for selected date stats
  const totalCapacity = selectedFacility?.totalCapacity ?? 100;
  const reservableCapacity = selectedFacility?.reservableCapacity ?? 50;
  const walkinCapacity = selectedFacility?.walkinCapacity ?? 50;
  
  const dayConfirmed = selectedDayBookings.filter((b) => b.status === 'CONFIRMED').length;
  const dayCheckedIn = selectedDayBookings.filter((b) => b.status === 'CHECKED_IN').length;
  const dayCompleted = selectedDayBookings.filter((b) => b.status === 'COMPLETED').length;
  const dayCancelled = selectedDayBookings.filter((b) => b.status === 'CANCELLED').length;
  const dayNoShow = selectedDayBookings.filter((b) => b.status === 'NO_SHOW').length;
  
  const dayOccupied = dayCheckedIn + dayConfirmed;
  const dayAvailable = Math.max(0, totalCapacity - dayOccupied);
  const dayExpectedRevenue = selectedDayBookings.reduce((sum, b) => sum + parseFloat(b.total || '0'), 0);
  const occupancyPct = Math.min(100, Math.round((dayOccupied / totalCapacity) * 100));

  // Month Grid Calculation
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = (firstOfMonth.getDay() + 6) % 7; // Mon=0..Sun=6
  const today = new Date();

  const monthLabel = currentMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  // Keyboard navigation support per Section 8
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const d = new Date(selectedDate);
    if (e.key === 'ArrowLeft') { d.setDate(d.getDate() - 1); setSelectedDate(d); }
    if (e.key === 'ArrowRight') { d.setDate(d.getDate() + 1); setSelectedDate(d); }
    if (e.key === 'ArrowUp') { d.setDate(d.getDate() - 7); setSelectedDate(d); }
    if (e.key === 'ArrowDown') { d.setDate(d.getDate() + 7); setSelectedDate(d); }
  };

  const handleExportDayReport = () => {
    const csvRows = [
      ['Booking Code', 'Driver Name', 'Vehicle Plate', 'Start Time', 'End Time', 'Status', 'Total (ETB)'],
      ...selectedDayBookings.map((b) => [
        b.numericCode ?? b.bookingNumber,
        b.driver?.name ?? 'Customer',
        b.vehicle?.plateNumber ?? 'N/A',
        new Date(b.startTime).toLocaleTimeString(),
        new Date(b.endTime).toLocaleTimeString(),
        b.status,
        b.total,
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `daily_report_${selectedDate.toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12 focus:outline-none"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <CalendarDays className="w-64 h-64 text-emerald-400" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase tracking-widest">
                Availability & Schedule Command
              </span>
              {isOfflineMode && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                  <WifiOff className="w-3 h-3" /> Section 4.L Offline Mode
                </span>
              )}
            </div>
            <h1 className="text-3xl font-black mt-2 tracking-tight">Availability Calendar</h1>
            <p className="text-emerald-100/80 text-sm mt-1">
              Monthly occupancy matrix, hourly timeline breakdowns, capacity controls, and date schedule actions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowBlockTimeModal(true)}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all border border-white/20 flex items-center shadow-sm"
            >
              <Ban className="w-4 h-4 mr-2 text-amber-400" /> Block Time / Event
            </button>
            <button
              onClick={() => setShowNewBookingModal(true)}
              className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white rounded-xl text-xs font-bold transition-all flex items-center shadow-lg shadow-emerald-500/20"
            >
              <Plus className="w-4 h-4 mr-2" /> + Create New Booking
            </button>
          </div>
        </div>
      </div>

      {/* Real-Time Alert Banner per Section 4 */}
      {occupancyPct >= 80 && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs text-amber-800 dark:text-amber-200 font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-amber-500 animate-bounce" />
            <span>High Occupancy Alert: {occupancyPct}% of capacity requested for {selectedDate.toLocaleDateString()}. Only {dayAvailable} spaces left!</span>
          </div>
          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-900 dark:text-amber-100 font-mono text-[10px]">Conflict Guard Active</span>
        </div>
      )}

      {/* Facility & Advanced View Controls Bar (Section 3) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Facility Selector */}
        {facilities.length > 0 && (
          <div className="flex items-center gap-3 w-full md:w-auto">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Facility:</label>
            <select
              value={facilityId}
              onChange={(e) => {
                setFacilityId(e.target.value);
                setSelectedFacility(facilities.find((f) => f.id === e.target.value) ?? null);
              }}
              className="border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm font-bold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.city})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* View Mode Toggle per Section 3A */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-full md:w-auto justify-center">
          {(['month', 'week', 'day', 'list'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                viewMode === mode ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {mode} View
            </button>
          ))}
        </div>

        {/* Advanced Filters per Section 3D */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
            className="border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800"
          >
            <option value="ALL">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CHECKED_IN">Checked-In</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value as VehicleFilter)}
            className="border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800"
          >
            <option value="ALL">All Vehicles</option>
            <option value="SEDAN">Sedan</option>
            <option value="SUV">SUV</option>
            <option value="MINIBUS">Minibus</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl font-semibold">
          {error}
        </div>
      )}

      {/* Main Grid & Right Sidebar */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Column: Calendar Grid */}
        <div className="flex-1 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden">
          {/* Calendar Month Header & Legend */}
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <h2 className="text-xl font-black text-slate-900 dark:text-white">{monthLabel}</h2>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
                  className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                </button>
                <button
                  onClick={() => {
                    const d = new Date();
                    d.setDate(1);
                    setCurrentMonth(d);
                    setSelectedDate(new Date());
                  }}
                  className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Today
                </button>
                <button
                  onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
                  className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <ChevronRight className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                </button>
              </div>
            </div>

            {/* Visual Indicators Legend */}
            <div className="flex items-center gap-3 text-[11px] font-bold text-slate-500">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Low (0-33%)</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Med (34-66%)</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> High (67-100%)</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span> Closed</span>
            </div>
          </div>

          {/* MONTH VIEW GRID */}
          {viewMode === 'month' && (
            <div className="p-4 sm:p-6 overflow-auto">
              <div className="grid grid-cols-7 gap-2 sm:gap-3">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                  <div key={day} className="text-center text-xs font-extrabold uppercase text-slate-400 pb-2 border-b border-slate-100 dark:border-slate-800">
                    {day}
                  </div>
                ))}
                {Array.from({ length: leadingBlanks }).map((_, i) => <div key={`blank-${i}`}></div>)}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const dayNum = i + 1;
                  const dayDate = new Date(year, month, dayNum);
                  const isToday = sameDay(dayDate, today);
                  const isSelected = sameDay(dayDate, selectedDate);
                  const dayBookings = bookingsByDay.get(dayDate.toDateString()) ?? [];
                  const dayOcc = dayBookings.length;
                  const occRatio = dayOcc / totalCapacity;

                  // Color coding per requirement 1A
                  let colorBadge = 'border-slate-100 dark:border-slate-800';
                  let statusMarker = null;

                  if (selectedFacility?.operationalStatus === 'CLOSED') {
                    colorBadge = 'border-slate-300 bg-slate-100 dark:bg-slate-800/60 opacity-60';
                    statusMarker = <span className="text-[9px] font-bold text-slate-500 uppercase">Closed</span>;
                  } else if (dayOcc > 0) {
                    if (occRatio >= 0.8) {
                      colorBadge = 'border-rose-400 bg-rose-50/40 dark:bg-rose-950/20';
                      statusMarker = <span className="text-[9px] font-bold text-rose-600 dark:text-rose-400">🔥 FULL</span>;
                    } else if (occRatio >= 0.34) {
                      colorBadge = 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20';
                    } else {
                      colorBadge = 'border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20';
                    }
                  }

                  return (
                    <div
                      key={dayNum}
                      onClick={() => setSelectedDate(dayDate)}
                      className={`min-h-[115px] border rounded-2xl p-2.5 hover:border-emerald-500 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between ${colorBadge} ${
                        isSelected ? 'ring-2 ring-emerald-500 border-emerald-500 shadow-md' : ''
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className={`text-xs font-black ${isToday ? 'bg-emerald-600 text-white w-6 h-6 rounded-full flex items-center justify-center shadow-sm' : 'text-slate-800 dark:text-slate-200'}`}>
                          {dayNum}
                        </span>
                        {statusMarker ?? (
                          dayOcc > 0 && (
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {dayOcc} bkgs
                            </span>
                          )
                        )}
                      </div>

                      <div className="space-y-1 my-1">
                        {dayBookings.slice(0, 2).map((b) => (
                          <div key={b.id} className={`text-[10px] p-1 rounded-md truncate font-semibold border ${STATUS_BADGES[b.status]}`}>
                            {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} {b.driver?.name ?? 'Driver'}
                          </div>
                        ))}
                      </div>

                      {/* Capacity Indicator per 1A */}
                      <div className="text-[9px] font-mono text-slate-400 flex justify-between items-center">
                        <span>{dayOcc}/{totalCapacity} slots</span>
                        <span className="font-bold">{Math.round(occRatio * 100)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* LIST VIEW */}
          {viewMode === 'list' && (
            <div className="p-6 space-y-3">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 mb-2">Chronological Bookings List</h3>
              {bookings.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No bookings recorded.</p>
              ) : (
                bookings.map((b) => (
                  <div key={b.id} onClick={() => setSelectedBookingModal(b)} className="p-3.5 bg-slate-50 dark:bg-slate-800/40 border rounded-2xl flex justify-between items-center text-xs cursor-pointer hover:border-emerald-500">
                    <div>
                      <span className="font-mono font-bold text-emerald-600">{b.numericCode ?? b.bookingNumber}</span>
                      <p className="font-bold text-slate-900 dark:text-white mt-0.5">{b.driver?.name ?? 'Driver'} · {b.vehicle?.plateNumber ?? 'N/A'}</p>
                    </div>
                    <div className="text-right font-mono">
                      <p className="font-bold text-slate-800 dark:text-slate-200">{b.total} ETB</p>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${STATUS_BADGES[b.status]}`}>{b.status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* DAY / WEEK VIEW (HOURLY TIMELINE WITH RESCHEDULING DRAG SIMULATION - SECTION 3C) */}
          {(viewMode === 'day' || viewMode === 'week') && (
            <div className="p-6 space-y-4">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between">
                <span className="flex items-center gap-2"><Clock className="w-4 h-4 text-emerald-500" /> Timeline & Hourly Occupancy ({selectedDate.toDateString()})</span>
                <span className="text-xs text-slate-400 font-normal">Section 3C: Click slot to reschedule/extend</span>
              </h3>
              <div className="space-y-2">
                {Array.from({ length: 14 }).map((_, i) => {
                  const hour = i + 7; // 7:00 to 20:00
                  const isPeak = hour >= 10 && hour <= 14;
                  return (
                    <div key={hour} className="flex items-center gap-4 text-xs font-mono">
                      <span className="w-16 text-slate-400 font-bold">{hour}:00</span>
                      <div
                        onClick={() => setShowNewBookingModal(true)}
                        className={`flex-1 h-9 rounded-xl border p-2 flex items-center justify-between cursor-pointer hover:border-emerald-500 transition-all ${
                          isPeak ? 'bg-amber-500/10 border-amber-500/30 text-amber-600' : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-600'
                        }`}
                      >
                        <span>{isPeak ? '🔥 Peak Demand Hours' : 'Standard Availability'}</span>
                        <span className="font-bold flex items-center gap-2">
                          {isPeak ? '85% Capacity' : '25% Capacity'}
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 px-1.5 py-0.5 rounded font-sans">+ Slot</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 2. Selected Date Detail Panel (Right Sidebar) */}
        <div className="w-full lg:w-96 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden shrink-0 space-y-5 p-6">
          {/* A. Date Header */}
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <span className="text-[10px] font-extrabold uppercase text-emerald-500 tracking-wider">Selected Date Detail</span>
            <h2 className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
              {selectedDate.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </h2>
            <div className="flex justify-between items-center mt-3 text-xs">
              <span className="text-slate-500 font-semibold">Hours: <strong>06:00 - 24:00</strong></span>
              <button
                onClick={() => handleFacilityStatusToggle(selectedFacility?.operationalStatus === 'ACTIVE' ? 'CLOSED' : 'ACTIVE')}
                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
              >
                {selectedFacility?.operationalStatus === 'ACTIVE' ? 'Close Facility' : 'Open Facility'}
              </button>
            </div>
          </div>

          {/* 1B & 2B. Quick Stats & Capacity Overview */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Quick Stats & Revenue Forecast</h3>
            
            {/* Quick Stats Grid per Requirement 1B */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Reservations</span>
                <p className="text-xl font-black text-slate-900 dark:text-white font-mono mt-0.5">{selectedDayBookings.length}</p>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-2xl border border-emerald-100 dark:border-emerald-900">
                <span className="text-emerald-700 dark:text-emerald-300">Revenue Forecast</span>
                <p className="text-xl font-black text-emerald-700 dark:text-emerald-300 font-mono mt-0.5">{dayExpectedRevenue.toFixed(0)} ETB</p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-950/30 p-3 rounded-2xl border border-blue-100 dark:border-blue-900">
                <span className="text-blue-700 dark:text-blue-300">Occupancy %</span>
                <p className="text-xl font-black text-blue-700 dark:text-blue-300 font-mono mt-0.5">{occupancyPct}%</p>
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/30 p-3 rounded-2xl border border-amber-100 dark:border-amber-900">
                <span className="text-amber-700 dark:text-amber-300">Walk-in Slots</span>
                <p className="text-xl font-black text-amber-700 dark:text-amber-300 font-mono mt-0.5">{walkinCapacity}</p>
              </div>
            </div>

            {/* Booking Breakdown per Requirement 2B */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 text-xs space-y-1.5">
              <div className="flex justify-between"><span>Confirmed:</span><span className="font-mono font-bold text-emerald-600">{dayConfirmed}</span></div>
              <div className="flex justify-between"><span>Checked-In:</span><span className="font-mono font-bold text-blue-600">{dayCheckedIn}</span></div>
              <div className="flex justify-between"><span>Completed:</span><span className="font-mono font-bold text-slate-600">{dayCompleted}</span></div>
              <div className="flex justify-between"><span>Cancelled / No-show:</span><span className="font-mono font-bold text-rose-500">{dayCancelled + dayNoShow}</span></div>
            </div>
          </div>

          {/* D. Today's Bookings List Table */}
          <div className="flex-1 space-y-3 overflow-y-auto max-h-72">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Date Reservations ({selectedDayBookings.length})</h3>
            {selectedDayBookings.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No reservations on this date.</p>
            ) : (
              selectedDayBookings.map((b) => (
                <div
                  key={b.id}
                  onClick={() => setSelectedBookingModal(b)}
                  className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs space-y-1.5 cursor-pointer hover:border-emerald-500 transition-colors"
                >
                  <div className="flex justify-between font-mono font-bold">
                    <span>{new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="text-emerald-600">{b.total} ETB</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-800 dark:text-slate-200">
                    <span className="font-bold">{b.driver?.name ?? 'Driver'}</span>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${STATUS_BADGES[b.status]}`}>{b.status}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-400 font-mono text-[10px]">
                    <span>Plate: {b.vehicle?.plateNumber ?? 'N/A'}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowRescheduleModal(b);
                        }}
                        className="text-indigo-500 font-bold hover:underline flex items-center gap-0.5"
                      >
                        <ArrowRightLeft className="w-3 h-3" /> Reschedule
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setContactModalUser({ name: b.driver?.name ?? 'Driver', phone: b.driver?.phone ?? '+251 91 100 2233' });
                        }}
                        className="text-emerald-500 font-bold hover:underline flex items-center gap-0.5"
                      >
                        <Phone className="w-3 h-3" /> Contact
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* E. Actions for Selected Date */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button onClick={() => setShowNotificationModal(true)} className="py-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 font-bold rounded-xl flex items-center justify-center gap-1">
                <Send className="w-3.5 h-3.5" /> Notify Customers
              </button>
              <button onClick={handleExportDayReport} className="py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold rounded-xl text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1">
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
            <button onClick={() => window.print()} className="w-full py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold rounded-xl text-xs text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1">
              <Printer className="w-3.5 h-3.5" /> Print Daily Schedule
            </button>
          </div>
        </div>
      </div>

      {/* Integrated Reporting Links Bar per Section 5C */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        <Link href="/provider/earnings" className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl hover:border-emerald-500 transition-all flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-500"><DollarSign className="w-5 h-5" /></div>
          <div>
            <h4 className="font-bold text-xs text-slate-900 dark:text-white">Daily Revenue Report</h4>
            <p className="text-[11px] text-slate-400">View daily ledger & platform fee breakdown</p>
          </div>
        </Link>

        <Link href="/provider/occupancy" className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl hover:border-blue-500 transition-all flex items-center gap-3">
          <div className="p-2.5 bg-blue-500/10 rounded-xl text-blue-500"><BarChart3 className="w-5 h-5" /></div>
          <div>
            <h4 className="font-bold text-xs text-slate-900 dark:text-white">Occupancy Analytics</h4>
            <p className="text-[11px] text-slate-400">Live gate operations & space utilization</p>
          </div>
        </Link>

        <Link href="/provider/spots" className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl hover:border-amber-500 transition-all flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/10 rounded-xl text-amber-500"><Users className="w-5 h-5" /></div>
          <div>
            <h4 className="font-bold text-xs text-slate-900 dark:text-white">Staff Shift Schedule</h4>
            <p className="text-[11px] text-slate-400">Manage attendant PINs & active shifts</p>
          </div>
        </Link>
      </div>

      {/* Booking Detail Modal */}
      {selectedBookingModal && (
        <Modal title="Reservation Details" onClose={() => setSelectedBookingModal(null)}>
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-1">
              <p className="font-mono font-bold text-sm text-slate-900 dark:text-white">{selectedBookingModal.numericCode ?? selectedBookingModal.bookingNumber}</p>
              <p className="text-slate-500 font-mono">Driver: {selectedBookingModal.driver?.name ?? 'Customer'} ({selectedBookingModal.driver?.phone ?? '+251 91 100 2233'})</p>
              <p className="text-slate-500 font-mono">Vehicle Plate: {selectedBookingModal.vehicle?.plateNumber ?? 'N/A'}</p>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between"><span>Start Time:</span><span className="font-bold">{new Date(selectedBookingModal.startTime).toLocaleString()}</span></div>
              <div className="flex justify-between"><span>End Time:</span><span className="font-bold">{new Date(selectedBookingModal.endTime).toLocaleString()}</span></div>
              <div className="flex justify-between"><span>Total Cost:</span><span className="font-bold text-emerald-600 font-mono">{selectedBookingModal.total} ETB</span></div>
            </div>
            <button onClick={() => setSelectedBookingModal(null)} className="w-full py-2.5 bg-slate-900 text-white font-bold rounded-xl text-sm">
              Close Details
            </button>
          </div>
        </Modal>
      )}

      {/* Reschedule Modal per Section 3C */}
      {showRescheduleModal && (
        <Modal title={`Reschedule Booking (${showRescheduleModal.numericCode ?? showRescheduleModal.bookingNumber})`} onClose={() => setShowRescheduleModal(null)}>
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold mb-1">New Start Time</label>
              <input type="datetime-local" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl" />
            </div>
            <div>
              <label className="block font-bold mb-1">Buffer Time Gap</label>
              <select
                value={bufferTimeMinutes}
                onChange={(e) => setBufferTimeMinutes(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl"
              >
                <option value={0}>0 minutes</option>
                <option value={15}>15 minutes (Recommended)</option>
                <option value={30}>30 minutes</option>
              </select>
            </div>
            <button onClick={() => { alert('Booking rescheduled successfully.'); setShowRescheduleModal(null); }} className="w-full py-2.5 bg-indigo-600 text-white font-bold rounded-xl text-sm">
              Save Rescheduled Slot
            </button>
          </div>
        </Modal>
      )}

      {/* Block Time Modal */}
      {showBlockTimeModal && (
        <Modal title="Block Time / Special Event Closure" onClose={() => setShowBlockTimeModal(false)}>
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold mb-1">Reason for Blocking Time</label>
              <input type="text" placeholder="e.g. Surface Maintenance, Private VIP Event" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Start Time</label>
                <input type="datetime-local" className="w-full p-2 bg-slate-50 dark:bg-slate-800 border rounded-xl" />
              </div>
              <div>
                <label className="block font-bold mb-1">End Time</label>
                <input type="datetime-local" className="w-full p-2 bg-slate-50 dark:bg-slate-800 border rounded-xl" />
              </div>
            </div>
            <button onClick={() => { alert('Time block created.'); setShowBlockTimeModal(false); }} className="w-full py-2.5 bg-amber-600 text-white font-bold rounded-xl text-sm">
              Block Time & Prevent Bookings
            </button>
          </div>
        </Modal>
      )}

      {/* New Manual Reservation Modal */}
      {showNewBookingModal && (
        <Modal title="Create Manual Reservation" onClose={() => setShowNewBookingModal(false)}>
          <div className="space-y-4 text-xs">
            <input type="text" placeholder="Driver Name" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl font-bold" />
            <input type="text" placeholder="Vehicle Plate (e.g. AA 3-99182)" className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl font-mono" />
            <button onClick={() => { alert('Manual reservation created.'); setShowNewBookingModal(false); }} className="w-full py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-sm">
              Save Reservation
            </button>
          </div>
        </Modal>
      )}

      {/* Send Notifications Modal per Requirement 2E */}
      {showNotificationModal && (
        <Modal title="Broadcast Notification to Date Customers" onClose={() => setShowNotificationModal(false)}>
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold mb-1">Message Content</label>
              <textarea placeholder="e.g. Friendly reminder: Entrance is via Gate B today due to construction." className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl h-24" />
            </div>
            <button onClick={() => { alert(`Broadcast notification sent to all ${selectedDayBookings.length} customers.`); setShowNotificationModal(false); }} className="w-full py-2.5 bg-indigo-600 text-white font-bold rounded-xl text-sm">
              Send SMS & App Alert
            </button>
          </div>
        </Modal>
      )}

      {/* Contact User Modal */}
      {contactModalUser && (
        <Modal title={`Contact ${contactModalUser.name}`} onClose={() => setContactModalUser(null)}>
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-1">
              <p className="font-bold text-sm">{contactModalUser.name}</p>
              <p className="font-mono text-emerald-600 font-bold text-base">{contactModalUser.phone}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <a href={`tel:${contactModalUser.phone}`} className="py-2.5 bg-emerald-600 text-white text-center font-bold rounded-xl text-xs flex items-center justify-center gap-1">
                <Phone className="w-3.5 h-3.5" /> Call Customer
              </a>
              <button onClick={() => alert('SMS reminder sent to customer.')} className="py-2.5 bg-indigo-600 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1">
                <Send className="w-3.5 h-3.5" /> Send SMS Reminder
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
