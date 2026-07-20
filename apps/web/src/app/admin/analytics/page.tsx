"use client";

import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';

const retentionData = [
  { name: 'Month 1', retention: 100 },
  { name: 'Month 2', retention: 65 },
  { name: 'Month 3', retention: 48 },
  { name: 'Month 4', retention: 38 },
  { name: 'Month 5', retention: 32 },
  { name: 'Month 6', retention: 30 },
];

const spotTypesData = [
  { name: 'Garages', value: 4500 },
  { name: 'Driveways', value: 3200 },
  { name: 'Commercial Lots', value: 1800 },
  { name: 'Street (Permit)', value: 500 },
];

const bookingVolumeData = [
  { time: '00:00', bookings: 120 },
  { time: '04:00', bookings: 40 },
  { time: '08:00', bookings: 450 },
  { time: '12:00', bookings: 320 },
  { time: '16:00', bookings: 580 },
  { time: '20:00', bookings: 280 },
];

const COLORS = ['#4f46e5', '#3b82f6', '#06b6d4', '#10b981'];

export default function AnalyticsDashboard() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Advanced Analytics</h1>
          <p className="text-slate-500 mt-1 text-lg">Deep dive into platform data and metrics.</p>
        </div>
        <div className="flex bg-white rounded-xl border border-slate-200 p-1 shadow-sm">
          <button className="px-4 py-1.5 rounded-lg text-sm font-medium bg-slate-100 text-slate-900">Driver Data</button>
          <button className="px-4 py-1.5 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-900">Provider Data</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Retention Curve */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-semibold text-slate-900 text-lg mb-6">User Retention Curve</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={retentionData} margin={{ top: 5, right: 20, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} tickFormatter={(val) => `${val}%`} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: unknown) => [`${value}%`, 'Retention']}
                />
                <Line type="monotone" dataKey="retention" stroke="#4f46e5" strokeWidth={3} dot={{r: 4, strokeWidth: 2, fill: '#fff'}} activeDot={{r: 6, fill: '#4f46e5', strokeWidth: 0}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Spot Distribution */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col">
          <h3 className="font-semibold text-slate-900 text-lg mb-6">Inventory Distribution</h3>
          <div className="flex-1 flex items-center justify-center relative">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={spotTypesData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {spotTypesData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mb-6">
              <span className="text-3xl font-bold text-slate-900">10k</span>
              <span className="text-xs text-slate-500 font-medium">Total Spots</span>
            </div>
          </div>
        </div>

        {/* Booking Volume by Time */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-semibold text-slate-900 text-lg mb-6">Average Booking Volume by Time of Day</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bookingVolumeData} margin={{ top: 5, right: 0, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: unknown) => [String(value), 'Bookings']}
                />
                <Bar dataKey="bookings" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
