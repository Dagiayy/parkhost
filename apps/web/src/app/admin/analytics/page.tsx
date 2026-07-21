"use client";

import { useState } from 'react';
import { 
  PieChart as PieChartIcon, BarChart2, TrendingUp, Download, 
  Calendar, MapPin, DollarSign, Activity, FileText, CheckCircle,
  XCircle, AlertTriangle, RefreshCcw, CreditCard, Banknote, Clock
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Legend, PieChart, Pie, Cell, LineChart, Line
} from 'recharts';

const revenueData = [
  { date: 'Jul 15', revenue: 4200, bookings: 320 },
  { date: 'Jul 16', revenue: 3800, bookings: 290 },
  { date: 'Jul 17', revenue: 5100, bookings: 410 },
  { date: 'Jul 18', revenue: 4900, bookings: 380 },
  { date: 'Jul 19', revenue: 6200, bookings: 510 },
  { date: 'Jul 20', revenue: 8400, bookings: 680 },
  { date: 'Jul 21', revenue: 7800, bookings: 650 },
];

const facilityRevenueData = [
  { name: 'Downtown Plaza', revenue: 15400 },
  { name: 'Airport Term A', revenue: 12200 },
  { name: 'Stadium West', revenue: 8500 },
  { name: 'Central Station', revenue: 4300 },
];

const paymentSplitData = [
  { name: 'Digital', value: 75 },
  { name: 'Cash', value: 25 },
];

const COLORS = ['#10b981', '#f59e0b', '#6366f1', '#ec4899'];

export default function AnalyticsDashboard() {
  const [dateRange, setDateRange] = useState('7d');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Reports & Analytics</h1>
          <p className="text-slate-500 mt-1 text-sm">Comprehensive insights into bookings, revenue, and platform operations.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <select 
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2 outline-none focus:border-emerald-500 bg-white shadow-sm font-medium"
          >
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="ytd">Year to Date</option>
          </select>
          <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Operational KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <MiniStat label="Cancel Rate" value="4.2%" icon={XCircle} color="text-rose-500" />
        <MiniStat label="No-Show Rate" value="1.8%" icon={AlertTriangle} color="text-amber-500" />
        <MiniStat label="Refund Rate" value="0.9%" icon={RefreshCcw} color="text-slate-500" />
        <MiniStat label="Avg Duration" value="3.5h" icon={Clock} color="text-blue-500" />
        <MiniStat label="Digital Pay" value="75%" icon={CreditCard} color="text-indigo-500" />
        <MiniStat label="Cash Pay" value="25%" icon={Banknote} color="text-emerald-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-2">
        {/* Main Revenue & Bookings Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              Revenue & Bookings Trend
            </h3>
          </div>
          <div className="h-80 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevAnalytics" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} dy={10} />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} tickFormatter={(val) => `$${val/1000}k`} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRevAnalytics)" name="Revenue" />
                <Line yAxisId="right" type="monotone" dataKey="bookings" stroke="#6366f1" strokeWidth={3} dot={{r: 4}} name="Bookings" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Split Pie Chart */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col items-center justify-center">
          <h3 className="font-bold text-slate-800 text-sm w-full mb-2">Payment Method Split</h3>
          <div className="h-64 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentSplitData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {paymentSplitData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : '#10b981'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-extrabold text-slate-800">75%</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Digital</span>
            </div>
          </div>
          <div className="flex gap-6 mt-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
              <span className="text-xs font-semibold text-slate-600">Digital</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
              <span className="text-xs font-semibold text-slate-600">Cash</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Facility (Bar Chart) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h3 className="font-bold text-slate-800 text-sm mb-6 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-500" />
            Revenue by Facility
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={facilityRevenueData} layout="vertical" margin={{ top: 0, right: 0, left: 30, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f8fafc" />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} tickFormatter={(val) => `$${val/1000}k`} />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 11, fontWeight: 600}} />
                <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="revenue" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={24}>
                  {facilityRevenueData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Most Popular Locations List */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Activity className="w-4 h-4 text-purple-500" />
              Top Locations (Occupancy)
            </h3>
          </div>
          <div className="space-y-4 flex-1">
            <LocationRow name="Downtown Plaza Garage" val="94%" trend="+2%" color="bg-emerald-500" />
            <LocationRow name="Airport Terminal A" val="88%" trend="-1%" color="bg-emerald-400" />
            <LocationRow name="Shopping District Mall" val="76%" trend="+5%" color="bg-amber-400" />
            <LocationRow name="Stadium West Lot" val="42%" trend="-12%" color="bg-rose-400" />
            <LocationRow name="Central Station P1" val="38%" trend="+1%" color="bg-rose-500" />
          </div>
        </div>
      </div>

    </div>
  );
}

function MiniStat({ label, value, icon: Icon, color }: { label: string, value: string, icon: React.ElementType, color: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3 hover:border-slate-300 transition-colors">
      <div className={`p-2 rounded-lg bg-slate-50 ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-lg font-bold text-slate-900 leading-none mb-1">{value}</p>
        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
      </div>
    </div>
  );
}

function LocationRow({ name, val, trend, color }: { name: string, val: string, trend: string, color: string }) {
  const isPositive = trend.startsWith('+');
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
      <div className="flex items-center gap-3 w-1/2">
        <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 flex-shrink-0">
          <MapPin className="w-4 h-4" />
        </div>
        <span className="text-sm font-bold text-slate-700 truncate">{name}</span>
      </div>
      <div className="flex-1 px-4 flex items-center gap-2">
        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
          <div className={`h-full ${color}`} style={{ width: val }}></div>
        </div>
      </div>
      <div className="text-right w-16">
        <p className="text-sm font-extrabold text-slate-900">{val}</p>
        <p className={`text-[9px] font-bold uppercase tracking-wider ${isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>{trend}</p>
      </div>
    </div>
  );
}
