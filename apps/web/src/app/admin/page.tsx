"use client";

import { 
  Users, Car, MapPin, CalendarCheck, TrendingUp, DollarSign, Activity, 
  AlertCircle, ArrowUpRight, ArrowDownRight, Zap, FileText, LayoutGrid, 
  CheckCircle, Clock, XCircle, AlertOctagon, BarChart2, PieChart as PieChartIcon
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
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Super Admin Dashboard</h1>
          <p className="text-slate-500 mt-1 text-sm">Real-time platform overview and analytics.</p>
        </div>
        <div className="flex gap-2">
          <select className="bg-white border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2 outline-none focus:border-emerald-500">
            <option>Today</option>
            <option>This Week</option>
            <option>This Month</option>
            <option>This Year</option>
          </select>
          <button className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            Generate Report
          </button>
        </div>
      </div>

      {/* Primary KPIs (MVP) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Registered Drivers" value="24,592" trend="+12%" icon={Users} color="bg-blue-500" />
        <KpiCard title="Active Parking Facilities" value="1,204" trend="+3%" icon={MapPin} color="bg-emerald-500" />
        <KpiCard title="Available Parking Spaces" value="8,430" trend="-5%" icon={LayoutGrid} color="bg-amber-500" />
        <KpiCard title="Bookings Today" value="3,291" trend="+24%" icon={CalendarCheck} color="bg-purple-500" />
        <KpiCard title="Active Parking Sessions" value="1,842" trend="Live" icon={Activity} color="bg-rose-500 animate-pulse" />
        <KpiCard title="Revenue (Today)" value="$14,230" trend="+18%" icon={DollarSign} color="bg-emerald-600" />
        <KpiCard title="Revenue (Weekly)" value="$89,400" trend="+5%" icon={TrendingUp} color="bg-indigo-500" />
        <KpiCard title="Revenue (Monthly)" value="$342,000" trend="+12%" icon={BarChart2} color="bg-sky-500" />
      </div>

      {/* Alerts & Action Items (MVP) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <AlertCard 
          title="Pending Facility Applications" 
          count={12} 
          icon={FileText} 
          color="text-amber-600" 
          bg="bg-amber-50 border-amber-200" 
        />
        <AlertCard 
          title="Open Complaints & Disputes" 
          count={5} 
          icon={AlertOctagon} 
          color="text-rose-600" 
          bg="bg-rose-50 border-rose-200" 
        />
        <AlertCard 
          title="Locations Currently Offline" 
          count={3} 
          icon={XCircle} 
          color="text-slate-600" 
          bg="bg-slate-50 border-slate-200" 
        />
      </div>

      {/* Main Charts (Phase 2: Revenue Trends & Booking Growth) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-sm">Revenue & Booking Trends</h3>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full">Last 7 Days</span>
          </div>
          <div className="h-72 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} tickFormatter={(val) => `$${val/1000}k`} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                <Area yAxisId="right" type="monotone" dataKey="bookings" stroke="#6366f1" strokeWidth={2} strokeDasharray="4 4" fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-sm">Occupancy by Time (Average)</h3>
            <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-3 py-1 rounded-full">City Center</span>
          </div>
          <div className="h-72 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={occupancyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} tickFormatter={(val) => `${val}%`} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Line type="monotone" dataKey="occupancy" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4, fill: '#f59e0b', strokeWidth: 2, stroke: '#fff' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Booking Stats & Operational Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatBox title="Completed Bookings" value="142,391" subtext="92% Success Rate" icon={CheckCircle} color="text-emerald-500" />
        <StatBox title="Cancelled Bookings" value="8,402" subtext="5% Cancel Rate" icon={XCircle} color="text-slate-500" />
        <StatBox title="Failed Bookings" value="1,204" subtext="System or Payment Errors" icon={AlertCircle} color="text-rose-500" />
        <StatBox title="Average Booking Value" value="$4.80" subtext="+0.20 from last month" icon={DollarSign} color="text-indigo-500" />
      </div>

      {/* Customer Insights (Phase 2) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col justify-center items-center hover:border-purple-200 transition-colors">
          <PieChartIcon className="w-12 h-12 text-purple-500 mb-4" />
          <h3 className="font-bold text-slate-800 text-lg mb-1">Customer Retention</h3>
          <p className="text-4xl font-extrabold text-slate-900 mb-2">78%</p>
          <p className="text-sm text-slate-500 text-center font-medium">Of users book again within 30 days of their first session.</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col justify-center items-center hover:border-blue-200 transition-colors">
          <Users className="w-12 h-12 text-blue-500 mb-4" />
          <h3 className="font-bold text-slate-800 text-lg mb-1">New vs Returning</h3>
          <div className="w-full flex h-4 rounded-full overflow-hidden mt-6 mb-3 shadow-inner">
            <div className="bg-blue-500 h-full" style={{ width: '35%' }}></div>
            <div className="bg-indigo-500 h-full" style={{ width: '65%' }}></div>
          </div>
          <div className="flex justify-between w-full text-xs font-bold uppercase tracking-wider">
            <span className="text-blue-600">New (35%)</span>
            <span className="text-indigo-600">Returning (65%)</span>
          </div>
        </div>
        
        {/* Most Used Locations (Phase 2) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 overflow-hidden flex flex-col hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 text-sm">Most-Used Locations</h3>
            <ArrowUpRight className="w-4 h-4 text-slate-400" />
          </div>
          <div className="space-y-4 flex-1 overflow-y-auto pr-2">
            <LocationRow name="Downtown Plaza Garage" bookings="1,204/wk" trend="+5%" />
            <LocationRow name="Airport Terminal A" bookings="980/wk" trend="+12%" />
            <LocationRow name="Central Station P1" bookings="850/wk" trend="-2%" />
            <LocationRow name="Shopping District Mall" bookings="720/wk" trend="+8%" />
          </div>
        </div>
      </div>

      {/* Recent Activity Feed (MVP) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-bold text-slate-800 text-sm">Recent Platform Activity</h3>
          <button className="text-xs font-bold text-emerald-600 hover:text-emerald-700 transition-colors uppercase tracking-wider">
            View All
          </button>
        </div>
        <div className="space-y-3">
          <ActivityRow type="booking" title="New Booking Created" desc="Betty A. booked Downtown Plaza for 2 hours." time="2 mins ago" />
          <ActivityRow type="payment" title="Large Payment Processed" desc="Corporate account 'TechCorp' paid $1,200 for monthly passes." time="15 mins ago" />
          <ActivityRow type="dispute" title="New Dispute Opened" desc="Driver reported unauthorized vehicle in reserved spot." time="1 hour ago" />
          <ActivityRow type="facility" title="Facility Status Changed" desc="Airport Terminal A is now marked as FULL." time="2 hours ago" />
          <ActivityRow type="operator" title="New Operator Registered" desc="'SecurePark LLC' submitted application for review." time="3 hours ago" />
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, trend, icon: Icon, color }: { title: string, value: string, trend: string, icon: React.ElementType, color: string }) {
  const isPositive = trend.startsWith('+');
  const isNeutral = trend === 'Live';
  
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between hover:border-emerald-200 hover:shadow-md transition-all cursor-default group relative overflow-hidden">
      <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full ${color} opacity-5 group-hover:opacity-10 transition-opacity`}></div>
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center text-white shadow-sm group-hover:scale-110 group-hover:rotate-3 transition-transform`}>
          <Icon className="w-6 h-6" />
        </div>
        <span className={`text-[11px] font-bold px-2 py-1 rounded-md tracking-wide ${
          isNeutral ? 'bg-rose-100 text-rose-700 border border-rose-200' : 
          isPositive ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-amber-50 text-amber-700 border border-amber-100'
        }`}>
          {trend}
        </span>
      </div>
      <div className="relative z-10">
        <p className="text-3xl font-extrabold text-slate-900 tracking-tight">{value}</p>
        <h3 className="text-slate-500 text-xs font-semibold mt-1">{title}</h3>
      </div>
    </div>
  );
}

function AlertCard({ title, count, icon: Icon, color, bg }: { title: string, count: number, icon: React.ElementType, color: string, bg: string }) {
  return (
    <div className={`rounded-xl p-5 border ${bg} flex items-center justify-between cursor-pointer hover:shadow-md transition-all group`}>
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-xl bg-white/60 backdrop-blur-sm ${color} group-hover:scale-110 transition-transform shadow-sm`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <h3 className={`font-bold text-xl ${color}`}>{count} <span className="text-sm font-semibold opacity-80">Action Items</span></h3>
          <p className="text-sm text-slate-700 font-semibold">{title}</p>
        </div>
      </div>
      <ArrowUpRight className={`w-5 h-5 ${color} opacity-40 group-hover:opacity-100 transition-opacity`} />
    </div>
  );
}

function StatBox({ title, value, subtext, icon: Icon, color }: { title: string, value: string, subtext: string, icon: React.ElementType, color: string }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 flex items-center gap-4 hover:border-slate-300 transition-colors group">
      <div className={`p-4 rounded-xl bg-slate-50 ${color} group-hover:scale-110 transition-transform`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        <p className="text-xs font-bold text-slate-600 mb-0.5">{title}</p>
        <p className="text-[10px] font-semibold text-slate-400">{subtext}</p>
      </div>
    </div>
  );
}

function LocationRow({ name, bookings, trend }: { name: string, bookings: string, trend: string }) {
  const isPositive = trend.startsWith('+');
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0 group cursor-default">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
          <MapPin className="w-5 h-5" />
        </div>
        <span className="text-sm font-bold text-slate-700 group-hover:text-emerald-700 transition-colors">{name}</span>
      </div>
      <div className="text-right">
        <p className="text-sm font-extrabold text-slate-900">{bookings}</p>
        <p className={`text-[10px] font-bold uppercase tracking-wider ${isPositive ? 'text-emerald-500' : 'text-amber-500'}`}>{trend}</p>
      </div>
    </div>
  );
}

function ActivityRow({ type, title, desc, time }: { type: string, title: string, desc: string, time: string }) {
  const getIcon = () => {
    switch (type) {
      case 'booking': return <CalendarCheck className="w-5 h-5 text-purple-600" />;
      case 'payment': return <DollarSign className="w-5 h-5 text-emerald-600" />;
      case 'dispute': return <AlertOctagon className="w-5 h-5 text-rose-600" />;
      case 'facility': return <MapPin className="w-5 h-5 text-blue-600" />;
      case 'operator': return <Users className="w-5 h-5 text-indigo-600" />;
      default: return <Activity className="w-5 h-5 text-slate-600" />;
    }
  };

  const getBg = () => {
    switch (type) {
      case 'booking': return 'bg-purple-50 border-purple-100';
      case 'payment': return 'bg-emerald-50 border-emerald-100';
      case 'dispute': return 'bg-rose-50 border-rose-100';
      case 'facility': return 'bg-blue-50 border-blue-100';
      case 'operator': return 'bg-indigo-50 border-indigo-100';
      default: return 'bg-slate-50 border-slate-100';
    }
  };

  return (
    <div className="flex gap-4 p-4 rounded-xl border border-transparent hover:border-slate-200 hover:bg-slate-50 transition-all cursor-pointer group">
      <div className={`w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center border group-hover:scale-105 transition-transform ${getBg()}`}>
        {getIcon()}
      </div>
      <div className="flex-1">
        <div className="flex justify-between items-start">
          <h4 className="text-sm font-bold text-slate-800">{title}</h4>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-sm whitespace-nowrap ml-2">{time}</span>
        </div>
        <p className="text-sm font-medium text-slate-500 mt-1">{desc}</p>
      </div>
    </div>
  );
}
