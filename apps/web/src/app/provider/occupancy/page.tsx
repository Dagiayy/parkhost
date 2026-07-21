"use client";

import { Activity, Car, Clock, ShieldAlert, Plus, Minus, AlertTriangle, Users, Navigation } from 'lucide-react';
import { useState } from 'react';

export default function LiveOccupancy() {
  const [totalCapacity, setTotalCapacity] = useState(150);
  const [walkInCapacity, setWalkInCapacity] = useState(50);
  const [reservableCapacity, setReservableCapacity] = useState(100);
  
  const [occupiedWalkIn, setOccupiedWalkIn] = useState(30);
  const [occupiedReserved, setOccupiedReserved] = useState(45);
  const [unavailable, setUnavailable] = useState(5);

  const activeSessions = [
    { id: 'BKG-9921', spot: 'Spot 1A (Garage)', type: 'Reserved', driver: 'Alice Johnson', vehicle: 'Toyota Prius', plate: '7ABC123', status: 'green', timeLeft: '01:45:22', progress: 45 },
    { id: 'BKG-9922', spot: 'Spot 2B (Garage)', type: 'Reserved', driver: 'Michael Chen', vehicle: 'Ford F-150', plate: '9XYZ789', status: 'amber', timeLeft: '00:15:00', progress: 90 },
    { id: 'WLK-1104', spot: 'General (Walk-in)', type: 'Walk-in', driver: 'Unknown', vehicle: 'Honda Civic', plate: 'XYZ-1234', status: 'green', timeLeft: '03:20:00', progress: 20 },
    { id: 'BKG-9923', spot: 'Driveway Main', type: 'Reserved', driver: 'Sarah Davis', vehicle: 'Tesla Model 3', plate: 'EV-LIFE', status: 'red', timeLeft: '-00:10:45', progress: 100, overstay: true }
  ];

  const upcomingArrivals = [
    { id: 'BKG-9950', eta: 'In 15 mins', driver: 'Robert Fox', plate: 'ABC-9999' },
    { id: 'BKG-9951', eta: 'In 45 mins', driver: 'Esther Howard', plate: 'XYZ-8888' },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Activity className="w-48 h-48" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">Live Occupancy</h1>
            <p className="text-emerald-100/80 text-lg">
              Monitor active parking sessions and manage live capacity.
            </p>
          </div>
          <button className="flex items-center px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl shadow-lg transition-colors border border-red-400">
            <AlertTriangle className="w-5 h-5 mr-2" />
            MARK FACILITY FULL
          </button>
        </div>
      </div>

      {/* Capacity Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4">
          <DashboardCard title="Total Spaces" value={totalCapacity} color="blue" />
          <DashboardCard title="Available" value={totalCapacity - (occupiedWalkIn + occupiedReserved + unavailable)} color="emerald" />
          <DashboardCard title="Occupied" value={occupiedWalkIn + occupiedReserved} color="amber" />
          <DashboardCard title="Unavailable" value={unavailable} color="slate" />
          
          <DashboardCard title="Reserved Used" value={`${occupiedReserved} / ${reservableCapacity}`} color="indigo" />
          <DashboardCard title="Walk-in Used" value={`${occupiedWalkIn} / ${walkInCapacity}`} color="cyan" />
        </div>
        
        {/* Quick Capacity Adjustments */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <h3 className="font-bold text-slate-900 mb-4 text-sm uppercase tracking-wider">Adjust Capacity</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 font-medium">Walk-in</span>
              <div className="flex items-center space-x-2">
                <button onClick={() => setWalkInCapacity(w => w - 1)} className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700"><Minus className="w-4 h-4" /></button>
                <span className="w-8 text-center font-bold">{walkInCapacity}</span>
                <button onClick={() => setWalkInCapacity(w => w + 1)} className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700"><Plus className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 font-medium">Unavailable</span>
              <div className="flex items-center space-x-2">
                <button onClick={() => setUnavailable(u => Math.max(0, u - 1))} className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700"><Minus className="w-4 h-4" /></button>
                <span className="w-8 text-center font-bold">{unavailable}</span>
                <button onClick={() => setUnavailable(u => u + 1)} className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700"><Plus className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Active Sessions */}
        <div className="lg:col-span-3 space-y-6">
          <h2 className="text-xl font-bold text-slate-900 flex items-center">
            <Car className="w-6 h-6 mr-2 text-emerald-600" /> Active Sessions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeSessions.map((session) => (
              <div key={session.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow">
                <div className={`p-4 border-b border-slate-100 flex justify-between items-center ${
                  session.status === 'green' ? 'bg-emerald-50/50' : 
                  session.status === 'amber' ? 'bg-amber-50/50' : 'bg-red-50/50'
                }`}>
                  <div>
                    <span className="text-xs font-bold text-slate-500">{session.id} • {session.type}</span>
                    <h3 className="font-bold text-slate-900">{session.spot}</h3>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                    session.status === 'green' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 
                    session.status === 'amber' ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-red-100 text-red-700 border border-red-200 animate-pulse'
                  }`}>
                    {session.overstay ? 'OVERSTAYED' : 'ACTIVE'}
                  </div>
                </div>

                <div className="p-5 flex-1">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-sm font-medium text-slate-500">Driver</p>
                      <p className="font-semibold text-slate-900">{session.driver}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-slate-500">Plate</p>
                      <p className="font-mono font-bold text-slate-800 bg-slate-100 px-2 rounded border border-slate-200">{session.plate}</p>
                    </div>
                  </div>
                  
                  <div className="mt-auto pt-4 border-t border-slate-100">
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-sm font-medium text-slate-500">Time Left</span>
                      <span className={`text-xl font-bold flex items-center ${
                        session.status === 'green' ? 'text-slate-800' : 
                        session.status === 'amber' ? 'text-amber-600' : 'text-red-600'
                      }`}>
                        <Clock className="w-5 h-5 mr-1" /> {session.timeLeft}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${
                        session.status === 'green' ? 'bg-emerald-500' : 
                        session.status === 'amber' ? 'bg-amber-500' : 'bg-red-500'
                      }`} style={{ width: `${session.progress}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar: Upcoming Arrivals */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-slate-900 flex items-center">
            <Navigation className="w-6 h-6 mr-2 text-emerald-600" /> Upcoming
          </h2>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            {upcomingArrivals.map((arr, i) => (
              <div key={arr.id} className={`p-4 ${i > 0 ? 'border-t border-slate-100' : ''}`}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-slate-500">{arr.id}</span>
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">{arr.eta}</span>
                </div>
                <p className="font-semibold text-slate-900">{arr.driver}</p>
                <p className="text-sm text-slate-500 font-mono mt-1">{arr.plate}</p>
              </div>
            ))}
            {upcomingArrivals.length === 0 && (
              <div className="p-6 text-center text-slate-500">
                No upcoming arrivals.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardCard({ title, value, color }: { title: string, value: string | number, color: string }) {
  const colorMap: Record<string, string> = {
    blue: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    slate: 'bg-slate-50 text-slate-700 border-slate-200',
    indigo: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cyan: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  };

  return (
    <div className={`p-4 rounded-xl border ${colorMap[color]} shadow-sm`}>
      <h3 className="text-xs font-bold uppercase tracking-wider mb-2 opacity-80">{title}</h3>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  );
}
