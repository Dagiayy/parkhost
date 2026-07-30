"use client";

import { LayoutDashboard, MapPin, Users, DollarSign, Calendar, Plus, CalendarOff, LineChart as LineChartIcon, Sparkles } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Link from 'next/link';

const revenueData = [
  { name: 'Mon', revenue: 120 },
  { name: 'Tue', revenue: 180 },
  { name: 'Wed', revenue: 150 },
  { name: 'Thu', revenue: 220 },
  { name: 'Fri', revenue: 380 },
  { name: 'Sat', revenue: 450 },
  { name: 'Sun', revenue: 390 },
];

const occupancyData = [
  { name: 'Occupied', value: 8 },
  { name: 'Available', value: 4 },
  { name: 'Reserved', value: 2 },
];
const COLORS = ['#10B981', '#6366F1', '#F59E0B'];

export default function ProviderDashboard() {
  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12 text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase tracking-widest">
              Operator Console
            </span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">Facility Operations Command</h1>
          <p className="text-slate-400 mt-1 text-sm">Monitor live occupancy, gate entries, and facility earnings.</p>
        </div>
        <div className="flex items-center space-x-3">
          <Link href="/provider/calendar" className="px-4 py-2.5 bg-slate-900 border border-slate-800 text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-800 transition-all flex items-center shadow-sm">
            <CalendarOff className="w-4 h-4 mr-2 text-slate-400" />
            Block Time
          </Link>
          <Link href="/provider/spots/add" className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white rounded-xl text-xs font-bold transition-all flex items-center shadow-lg shadow-emerald-500/20">
            <Plus className="w-4 h-4 mr-2" />
            Add Facility Spot
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Active Facilities" value="14" change="+2 this month" icon={MapPin} color="bg-emerald-500" />
        <KpiCard title="Currently Occupied" value="8" change="57% capacity" icon={Users} color="bg-indigo-500" />
        <KpiCard title="Today's Revenue" value="245.00 ETB" change="+12% vs yesterday" icon={DollarSign} color="bg-teal-500" />
        <KpiCard title="Upcoming Bookings" value="12" change="Next 48 hours" icon={Calendar} color="bg-amber-500" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-100 flex items-center text-sm">
              <LineChartIcon className="w-4 h-4 mr-2 text-emerald-400" />
              Revenue Trend (Last 7 Days)
            </h3>
            <select className="bg-slate-950 border border-slate-800 text-slate-300 text-xs font-semibold rounded-xl px-3 py-1.5 outline-none">
              <option>This Week</option>
              <option>Last Week</option>
            </select>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155', color: '#fff' }} />
                <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} dot={{r: 4, strokeWidth: 2, fill: '#fff'}} activeDot={{r: 6, fill: '#10b981', strokeWidth: 0}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Occupancy Donut */}
        <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
          <h3 className="font-bold text-slate-100 text-sm mb-6">Current Occupancy</h3>
          <div className="h-48 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={occupancyData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {occupancyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', border: '1px solid #334155', color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
              <span className="text-3xl font-black text-white font-mono">57%</span>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Capacity</span>
            </div>
          </div>
          <div className="mt-6 space-y-2">
            {occupancyData.map((item, i) => (
              <div key={item.name} className="flex items-center justify-between text-xs p-2 rounded-xl bg-slate-950/60 border border-slate-800/50">
                <div className="flex items-center">
                  <span className="w-2.5 h-2.5 rounded-full mr-2.5" style={{ backgroundColor: COLORS[i] }}></span>
                  <span className="text-slate-300 font-semibold">{item.name}</span>
                </div>
                <span className="font-mono font-bold text-white bg-slate-800 px-2 py-0.5 rounded">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, change, icon: Icon, color }: { title: string, value: string, change: string, icon: React.ElementType, color: string }) {
  return (
    <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl rounded-2xl p-5 shadow-lg flex flex-col justify-between hover:border-emerald-500/40 transition-all cursor-default group relative overflow-hidden">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-2.5 rounded-xl ${color} text-white shadow-md group-hover:scale-105 transition-transform`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <div>
        <p className="text-2xl font-black text-white font-mono tracking-tight">{value}</p>
        <h3 className="text-slate-400 text-xs font-semibold mt-1">{title}</h3>
      </div>
      <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center text-xs text-slate-400">
        <span className={change.startsWith('+') ? 'text-emerald-400 font-bold mr-1.5' : 'mr-1.5 text-slate-300 font-semibold'}>
          {change.split(' ')[0]}
        </span>
        {change.split(' ').slice(1).join(' ')}
      </div>
    </div>
  );
}
