"use client";

import { 
  Users, MapPin, CalendarCheck, TrendingUp, DollarSign, Activity, 
  AlertCircle, ArrowUpRight, FileText, 
  CheckCircle, XCircle, AlertOctagon, BarChart2, PieChart as PieChartIcon, LayoutGrid, Sparkles
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line
} from 'recharts';

const revenueData = [
  { name: 'Mon', revenue: 4000, bookings: 240 },
  { name: 'Tue', revenue: 3000, bookings: 139 },
  { name: 'Wed', revenue: 2000, bookings: 980 },
  { name: 'Thu', revenue: 2780, bookings: 390 },
  { name: 'Fri', revenue: 1890, bookings: 480 },
  { name: 'Sat', revenue: 2390, bookings: 380 },
  { name: 'Sun', revenue: 3490, bookings: 430 },
];

const occupancyData = [
  { time: '00:00', occupancy: 20 },
  { time: '04:00', occupancy: 15 },
  { time: '08:00', occupancy: 85 },
  { time: '12:00', occupancy: 95 },
  { time: '16:00', occupancy: 90 },
  { time: '20:00', occupancy: 40 },
];

export default function AdminOverview() {
  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12 text-slate-100">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase tracking-widest">
              Live Governance
            </span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">Super Admin Command Center</h1>
          <p className="text-slate-400 mt-1 text-sm">Real-time platform infrastructure, bookings, and operator governance.</p>
        </div>
        <div className="flex gap-3">
          <select className="bg-slate-900 border border-slate-800 text-slate-200 text-xs font-semibold rounded-xl px-4 py-2.5 outline-none focus:border-emerald-500">
            <option>Today</option>
            <option>This Week</option>
            <option>This Month</option>
          </select>
          <button className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> System Audit Report
          </button>
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Registered Drivers" value="24,592" trend="+12%" icon={Users} color="bg-indigo-500" />
        <KpiCard title="Active Parking Facilities" value="1,204" trend="+3%" icon={MapPin} color="bg-emerald-500" />
        <KpiCard title="Available Parking Spaces" value="8,430" trend="-5%" icon={LayoutGrid} color="bg-amber-500" />
        <KpiCard title="Bookings Today" value="3,291" trend="+24%" icon={CalendarCheck} color="bg-teal-500" />
        <KpiCard title="Active Sessions" value="1,842" trend="Live" icon={Activity} color="bg-rose-500" />
        <KpiCard title="Revenue (Today)" value="14,230 ETB" trend="+18%" icon={DollarSign} color="bg-emerald-600" />
        <KpiCard title="Revenue (Weekly)" value="89,400 ETB" trend="+5%" icon={TrendingUp} color="bg-indigo-600" />
        <KpiCard title="Revenue (Monthly)" value="342,000 ETB" trend="+12%" icon={BarChart2} color="bg-sky-600" />
      </div>

      {/* Action Items */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <AlertCard 
          title="Pending Facility Approvals" 
          count={12} 
          icon={FileText} 
          color="text-amber-400" 
          bg="bg-amber-500/10 border-amber-500/20" 
        />
        <AlertCard 
          title="Rule #9 Refund Requests Queue" 
          count={5} 
          icon={AlertOctagon} 
          color="text-rose-400" 
          bg="bg-rose-500/10 border-rose-500/20" 
        />
        <AlertCard 
          title="Offline Gate Sync Queues" 
          count={3} 
          icon={XCircle} 
          color="text-slate-400" 
          bg="bg-slate-800/50 border-slate-700/50" 
        />
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-100 text-sm">Revenue & Booking Growth</h3>
            <span className="text-[10px] font-extrabold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full uppercase tracking-wider">
              Last 7 Days
            </span>
          </div>
          <div className="h-72 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155', color: '#fff' }} />
                <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                <Area yAxisId="right" type="monotone" dataKey="bookings" stroke="#6366f1" strokeWidth={2} strokeDasharray="4 4" fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-100 text-sm">Occupancy Heatmap (Average)</h3>
            <span className="text-[10px] font-extrabold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full uppercase tracking-wider">
              City Center
            </span>
          </div>
          <div className="h-72 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={occupancyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} tickFormatter={(val) => `${val}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155', color: '#fff' }} />
                <Line type="monotone" dataKey="occupancy" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4, fill: '#f59e0b', strokeWidth: 2, stroke: '#fff' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, trend, icon: Icon, color }: { title: string, value: string, trend: string, icon: React.ElementType, color: string }) {
  const isPositive = trend.startsWith('+');
  const isNeutral = trend === 'Live';
  
  return (
    <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl rounded-2xl p-5 shadow-lg flex flex-col justify-between hover:border-emerald-500/40 transition-all cursor-default group relative overflow-hidden">
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider ${
          isNeutral ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse' : 
          isPositive ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
        }`}>
          {trend}
        </span>
      </div>
      <div className="relative z-10">
        <p className="text-2xl font-black text-white font-mono tracking-tight">{value}</p>
        <h3 className="text-slate-400 text-xs font-semibold mt-1">{title}</h3>
      </div>
    </div>
  );
}

function AlertCard({ title, count, icon: Icon, color, bg }: { title: string, count: number, icon: React.ElementType, color: string, bg: string }) {
  return (
    <div className={`rounded-2xl p-5 border ${bg} backdrop-blur-xl flex items-center justify-between cursor-pointer hover:border-white/20 transition-all group shadow-md`}>
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-xl bg-slate-950/60 ${color} shadow-inner`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <h3 className={`font-black text-2xl ${color}`}>{count} <span className="text-xs font-bold opacity-80 uppercase tracking-wider">Requests</span></h3>
          <p className="text-xs text-slate-200 font-semibold">{title}</p>
        </div>
      </div>
      <ArrowUpRight className={`w-5 h-5 ${color} opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all`} />
    </div>
  );
}
