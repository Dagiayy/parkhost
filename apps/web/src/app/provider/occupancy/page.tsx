"use client";

import { Activity, Car, Clock, ShieldAlert } from 'lucide-react';

export default function LiveOccupancy() {
  const activeSessions = [
    {
      id: 'BKG-9921',
      spot: 'Spot 1A (Garage)',
      driver: 'Alice Johnson',
      vehicle: 'Toyota Prius (Compact)',
      plate: '7ABC123',
      status: 'green',
      timeLeft: '01:45:22',
      progress: 45
    },
    {
      id: 'BKG-9922',
      spot: 'Spot 2B (Garage)',
      driver: 'Michael Chen',
      vehicle: 'Ford F-150 (Oversized)',
      plate: '9XYZ789',
      status: 'amber',
      timeLeft: '00:15:00',
      progress: 90
    },
    {
      id: 'BKG-9923',
      spot: 'Driveway Main',
      driver: 'Sarah Davis',
      vehicle: 'Tesla Model 3 (Compact)',
      plate: 'EV-LIFE',
      status: 'red',
      timeLeft: '-00:10:45',
      progress: 100,
      overstay: true
    }
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-blue-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Activity className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">Live Occupancy</h1>
            <p className="text-blue-100/80 text-lg leading-relaxed">
              Monitor active parking sessions in real-time across your locations.
            </p>
          </div>
          <div className="hidden sm:flex items-center space-x-2 bg-blue-900/50 px-4 py-2 rounded-xl border border-blue-500/30">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="text-sm font-medium text-blue-100">Live Updates</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {activeSessions.map((session) => (
          <div key={session.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow group">
            {/* Header / Status Color */}
            <div className={`p-4 border-b border-slate-100 flex justify-between items-center ${
              session.status === 'green' ? 'bg-emerald-50/50' : 
              session.status === 'amber' ? 'bg-amber-50/50' : 'bg-red-50/50'
            }`}>
              <div>
                <span className="text-xs font-bold text-slate-500">{session.id}</span>
                <h3 className="font-bold text-slate-900">{session.spot}</h3>
              </div>
              <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                session.status === 'green' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 
                session.status === 'amber' ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-red-100 text-red-700 border border-red-200 animate-pulse'
              }`}>
                {session.overstay ? 'OVERSTAYED' : 'ACTIVE'}
              </div>
            </div>

            {/* Content */}
            <div className="p-6 flex-1">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Driver</p>
                  <p className="font-semibold text-slate-900">{session.driver}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-500 mb-1">License Plate</p>
                  <p className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 tracking-wider">{session.plate}</p>
                </div>
              </div>
              
              <div className="mb-8">
                <p className="text-sm font-medium text-slate-500 mb-1">Vehicle</p>
                <p className="font-medium text-slate-800 flex items-center">
                  <Car className="w-5 h-5 mr-2 text-slate-400" />
                  {session.vehicle}
                </p>
              </div>

              {/* Timer */}
              <div className="mt-auto">
                <div className="flex justify-between items-end mb-3">
                  <span className="text-sm font-medium text-slate-500">Time Remaining</span>
                  <span className={`text-3xl font-bold flex items-center tracking-tight ${
                    session.status === 'green' ? 'text-slate-800' : 
                    session.status === 'amber' ? 'text-amber-600' : 'text-red-600'
                  }`}>
                    <Clock className="w-6 h-6 mr-2" />
                    {session.timeLeft}
                  </span>
                </div>
                {/* Progress bar */}
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ${
                      session.status === 'green' ? 'bg-emerald-500' : 
                      session.status === 'amber' ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${session.progress}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-3">
              {session.overstay ? (
                <button className="flex-1 py-2.5 bg-red-100 text-red-700 font-semibold rounded-xl hover:bg-red-200 hover:shadow-md transition-all flex items-center justify-center">
                  <ShieldAlert className="w-4 h-4 mr-2" />
                  Report Issue
                </button>
              ) : (
                <>
                  <button className="flex-1 py-2.5 bg-white border border-slate-200 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 hover:shadow-sm transition-all">
                    Details
                  </button>
                  <button className="flex-1 py-2.5 bg-blue-50 text-blue-700 font-semibold rounded-xl hover:bg-blue-100 transition-colors">
                    Message
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
