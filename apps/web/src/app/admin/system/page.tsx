"use client";

import { Activity, Server, Database, Globe, CheckCircle, AlertTriangle, ShieldAlert, Clock } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const uptimeData = [
  { time: '00:00', latency: 45 },
  { time: '04:00', latency: 42 },
  { time: '08:00', latency: 85 },
  { time: '12:00', latency: 120 },
  { time: '16:00', latency: 110 },
  { time: '20:00', latency: 60 },
];

const mockLogs = [
  { id: 'ERR-592', service: 'Payment Gateway', message: 'Stripe API timeout during capture', type: 'error', time: '5 mins ago' },
  { id: 'WRN-112', service: 'Maps API', message: 'High latency detected in routing matrix', type: 'warning', time: '18 mins ago' },
  { id: 'INF-442', service: 'Auth Service', message: 'Automated token rotation completed', type: 'info', time: '1 hour ago' },
  { id: 'ERR-591', service: 'Database', message: 'Deadlock found when trying to get lock', type: 'error', time: '2 hours ago' },
];

export default function SystemMonitoring() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">System Health</h1>
          <p className="text-slate-500 mt-1 text-lg">Monitor API status, logs, and service uptime.</p>
        </div>
        <div className="flex items-center bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl border border-emerald-100 font-medium">
          <span className="relative flex h-3 w-3 mr-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
          All Systems Operational
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm p-4 rounded-xl">
        This page is a UI mockup — the backend has no infrastructure-metrics endpoint yet (only a trivial <code className="font-mono text-xs">GET /health</code>). Real error tracking goes to Sentry server-side (<code className="font-mono text-xs">backend/src/lib/errorTracking.ts</code>) but isn&apos;t queryable from this dashboard. All numbers below are illustrative, not live.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <ServiceCard name="Payment Gateway" status="operational" uptime="99.99%" icon={DollarSignIcon} />
        <ServiceCard name="Maps & Routing API" status="degraded" uptime="98.50%" icon={Globe} />
        <ServiceCard name="SMS / Notifications" status="operational" uptime="100%" icon={MessageIcon} />
        <ServiceCard name="Core Database" status="operational" uptime="99.95%" icon={Database} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Latency Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-semibold text-slate-900 text-lg">Global API Latency (ms)</h3>
            <span className="text-sm text-slate-500">Avg: 77ms</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={uptimeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorLatency" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: unknown) => [`${value}ms`, 'Latency']}
                />
                <Area type="step" dataKey="latency" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorLatency)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Server Resources */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col">
          <h3 className="font-semibold text-slate-900 text-lg mb-6 flex items-center">
            <Server className="w-5 h-5 mr-2 text-slate-400" /> Server Resources
          </h3>
          <div className="flex-1 space-y-6">
            <div>
              <div className="flex justify-between text-sm font-medium mb-2">
                <span className="text-slate-700">CPU Usage</span>
                <span className="text-slate-900">45%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full" style={{ width: '45%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm font-medium mb-2">
                <span className="text-slate-700">Memory (RAM)</span>
                <span className="text-slate-900">12.4 / 16 GB</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 rounded-full" style={{ width: '78%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm font-medium mb-2">
                <span className="text-slate-700">Storage</span>
                <span className="text-slate-900">230 / 500 GB</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: '46%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* System Logs */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900 text-lg">Recent Error Logs</h3>
          <button className="text-sm font-medium text-indigo-600 hover:text-indigo-700">View All Logs</button>
        </div>
        <div className="divide-y divide-slate-100">
          {mockLogs.map((log) => (
            <div key={log.id} className="p-4 hover:bg-slate-50 transition-colors flex items-start">
              <div className="mt-0.5 mr-4">
                {log.type === 'error' && <ShieldAlert className="w-5 h-5 text-red-500" />}
                {log.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
                {log.type === 'info' && <Activity className="w-5 h-5 text-blue-500" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-semibold text-slate-900 text-sm">
                    {log.service} <span className="ml-2 font-mono text-xs font-normal text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">{log.id}</span>
                  </h4>
                  <span className="text-xs font-medium text-slate-500 flex items-center">
                    <Clock className="w-3 h-3 mr-1" /> {log.time}
                  </span>
                </div>
                <p className="text-sm text-slate-600">{log.message}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ServiceCard({ name, status, uptime, icon: Icon }: { name: string, status: string, uptime: string, icon: React.ElementType }) {
  const isOperational = status === 'operational';
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col">
      <div className="flex justify-between items-start mb-4">
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
          <Icon className="w-5 h-5 text-slate-600" />
        </div>
        <div className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
          isOperational ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
        }`}>
          {status}
        </div>
      </div>
      <h4 className="font-semibold text-slate-900 mb-1">{name}</h4>
      <div className="flex justify-between items-center mt-auto pt-4 border-t border-slate-50">
        <span className="text-xs font-medium text-slate-500">Uptime (30d)</span>
        <span className="text-sm font-bold text-slate-900">{uptime}</span>
      </div>
    </div>
  );
}

function DollarSignIcon(props: React.ComponentProps<'svg'>) {
  return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
}
function MessageIcon(props: React.ComponentProps<'svg'>) {
  return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
}
