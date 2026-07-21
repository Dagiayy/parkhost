"use client";

import { LayoutDashboard, MapPin, Users, DollarSign, Calendar, Plus, CalendarOff, LineChart as LineChartIcon } from 'lucide-react';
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
const COLORS = ['#2563EB', '#10B981', '#F59E0B'];

export default function ProviderDashboard() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <LayoutDashboard className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Provider Dashboard</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Welcome back! Here&apos;s an overview of your parking operations and revenue.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Good morning, John!</h1>
          <p className="text-slate-500 mt-1">Here is what&apos;s happening with your spots today.</p>
        </div>
        <div className="flex items-center space-x-3">
          <Link href="/provider/calendar" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-50 hover:shadow-sm transition-all flex items-center shadow-sm">
            <CalendarOff className="w-4 h-4 mr-2" />
            Block Time
          </Link>
          <Link href="/provider/spots/add" className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700 hover:shadow-md transition-all flex items-center shadow-sm shadow-emerald-500/20">
            <Plus className="w-4 h-4 mr-2" />
            Add Spot
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard title="Active Spots" value="14" change="+2 this month" icon={MapPin} color="bg-emerald-100 text-emerald-600" />
        <KpiCard title="Currently Occupied" value="8" change="57% capacity" icon={Users} color="bg-emerald-100 text-emerald-600" />
        <KpiCard title="Today's Revenue" value="$245.00" change="+12% vs yesterday" icon={DollarSign} color="bg-emerald-100 text-emerald-600" />
        <KpiCard title="Upcoming Bookings" value="12" change="Next 48 hours" icon={Calendar} color="bg-amber-100 text-amber-600" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-semibold text-slate-800 flex items-center">
              <LineChartIcon className="w-5 h-5 mr-2 text-slate-400" />
              Revenue (Last 7 Days)
            </h3>
            <select className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-slate-600 outline-none hover:border-slate-300 transition-colors cursor-pointer">
              <option>This Week</option>
              <option>Last Week</option>
            </select>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} tickFormatter={(val) => `$${val}`} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: unknown) => [`$${value}`, 'Revenue']}
                />
                <Line type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={3} dot={{r: 4, strokeWidth: 2, fill: '#fff'}} activeDot={{r: 6, fill: '#2563EB', strokeWidth: 0}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Occupancy Donut */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-semibold text-slate-800 mb-6">Current Occupancy</h3>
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
                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center flex-col">
              <span className="text-3xl font-bold text-slate-800">57%</span>
              <span className="text-xs text-slate-500 font-medium">Capacity</span>
            </div>
          </div>
          <div className="mt-6 space-y-3">
            {occupancyData.map((item, i) => (
              <div key={item.name} className="flex items-center justify-between text-sm p-2 rounded-lg hover:bg-slate-50 transition-colors">
                <div className="flex items-center">
                  <span className="w-3 h-3 rounded-full mr-3 shadow-sm" style={{ backgroundColor: COLORS[i] }}></span>
                  <span className="text-slate-600 font-medium">{item.name}</span>
                </div>
                <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">{item.value}</span>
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
    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md hover:border-emerald-100 transition-all duration-300 group cursor-default">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${color} transition-transform group-hover:scale-110 duration-300`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      <div>
        <h3 className="text-slate-500 text-sm font-medium mb-1">{title}</h3>
        <p className="text-3xl font-bold text-slate-900">{value}</p>
      </div>
      <div className="mt-4 pt-4 border-t border-slate-100 flex items-center text-sm text-slate-500">
        <span className={change.startsWith('+') ? 'text-emerald-600 font-medium mr-2' : 'mr-2'}>
          {change.split(' ')[0]}
        </span>
        {change.split(' ').slice(1).join(' ')}
      </div>
    </div>
  );
}
