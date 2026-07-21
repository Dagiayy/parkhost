"use client";

import { ChevronLeft, ChevronRight, Clock, Car, CalendarDays } from 'lucide-react';
import { useState } from 'react';

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 9, 1)); // Oct 2026
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date(2026, 9, 15));
  const [view, setView] = useState<'month' | 'week'>('month');
  
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <CalendarDays className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Availability Calendar</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Manage your spot availability and view upcoming bookings across your properties.
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main Calendar Area */}
        <div className="flex-1 bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-slate-900">October 2026</h1>
              <div className="flex items-center space-x-2">
                <button className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                  <ChevronLeft className="w-4 h-4 text-slate-600" />
                </button>
                <button className="px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors shadow-sm">
                  Today
                </button>
                <button className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                  <ChevronRight className="w-4 h-4 text-slate-600" />
                </button>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 sm:space-x-4 bg-slate-50 p-1 rounded-xl border border-slate-200">
              {['Month', 'Week', 'Day'].map(v => (
                <button 
                  key={v}
                  onClick={() => setView(v as 'month' | 'week')}
                  className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all ${view.toLowerCase() === v.toLowerCase() ? 'bg-white shadow-sm text-slate-900 border border-slate-100' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          
          {/* Real-time Toggle */}
          <div className="bg-emerald-50 border-b border-emerald-100 p-3 flex items-center justify-center space-x-3 text-sm font-medium text-emerald-800">
            <span>Accepting Real-Time Bookings</span>
            <div className="w-10 h-6 bg-emerald-600 rounded-full relative cursor-pointer shadow-inner">
              <div className="w-4 h-4 bg-white rounded-full absolute right-1 top-1 shadow-sm"></div>
            </div>
          </div>

          {/* Calendar Grid (Mock) */}
          <div className="flex-1 overflow-auto p-4 sm:p-6">
            <div className="grid grid-cols-7 gap-2 sm:gap-4 h-full">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                <div key={day} className="text-center text-sm font-semibold text-slate-500 pb-2 border-b border-slate-100">{day}</div>
              ))}
              {/* Empty slots for offset */}
              <div></div><div></div><div></div>
              {/* Days */}
              {Array.from({length: 31}).map((_, i) => (
                <div key={i} className="min-h-[100px] border border-slate-100 rounded-xl p-2 hover:border-emerald-300 hover:shadow-sm transition-all cursor-pointer group">
                  <span className={`text-sm font-medium ${i+1 === 15 ? 'bg-emerald-600 text-white w-7 h-7 rounded-full flex items-center justify-center shadow-sm shadow-emerald-500/30' : 'text-slate-700 w-7 h-7 flex items-center justify-center'}`}>{i + 1}</span>
                  {/* Mock Events */}
                  {i === 14 && (
                    <div className="mt-2 text-xs bg-emerald-100 text-emerald-800 p-1.5 rounded-md truncate font-medium border border-emerald-200 hover:bg-emerald-200 transition-colors">
                      12:00 - Smith (SUV)
                    </div>
                  )}
                  {i === 14 && (
                    <div className="mt-1 text-xs bg-emerald-100 text-emerald-800 p-1.5 rounded-md truncate font-medium border border-emerald-200 hover:bg-emerald-200 transition-colors">
                      15:00 - Doe (Compact)
                    </div>
                  )}
                  {i === 18 && (
                    <div className="mt-2 text-xs bg-slate-100 text-slate-500 p-1.5 rounded-md truncate font-medium border border-slate-200">
                      Blocked
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Side Panel (Details) */}
        <div className="w-80 bg-white rounded-2xl border border-slate-100 shadow-sm hidden lg:flex flex-col overflow-hidden shrink-0">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Oct 15, 2026</h2>
            <p className="text-sm text-emerald-600 font-medium mt-1">2 Active Bookings</p>
          </div>
          <div className="flex-1 p-6 space-y-6 overflow-auto">
            {/* Booking Card */}
            <div className="border border-slate-200 rounded-xl p-4 hover:border-emerald-300 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer group">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-2 py-1 rounded-md border border-emerald-200">Confirmed</span>
                <span className="text-sm font-bold text-slate-900">$18.00</span>
              </div>
              <h3 className="font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">John Smith</h3>
              <p className="text-sm text-slate-500 flex items-center mt-2"><Clock className="w-3 h-3 mr-1.5 text-slate-400" /> 12:00 PM - 4:00 PM</p>
              <p className="text-sm text-slate-500 flex items-center mt-1"><Car className="w-3 h-3 mr-1.5 text-slate-400" /> Tesla Model Y (SUV)</p>
            </div>
            
            <button className="w-full py-3 bg-white border-2 border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm">
              Block Entire Day
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
