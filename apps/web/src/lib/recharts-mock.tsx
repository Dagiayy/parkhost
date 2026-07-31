import React from 'react';

export const ResponsiveContainer = ({ children }: { children: React.ReactNode }) => (
  <div className="w-full h-full min-h-[200px] flex items-center justify-center bg-slate-950/40 rounded-2xl border border-slate-800/80 p-4">
    {children}
  </div>
);

export const AreaChart = ({ children }: { children?: React.ReactNode }) => (
  <div className="w-full h-full flex items-center justify-center text-xs font-mono text-emerald-400">
    <svg className="w-full h-full text-emerald-500/80" viewBox="0 0 400 200" fill="none" stroke="currentColor">
      <path d="M 0 150 Q 100 80, 200 120 T 400 40 L 400 200 L 0 200 Z" fill="rgba(16, 185, 129, 0.15)" stroke="#10b981" strokeWidth="3" />
    </svg>
    {children}
  </div>
);

export const LineChart = ({ children }: { children?: React.ReactNode }) => (
  <div className="w-full h-full flex items-center justify-center text-xs font-mono text-indigo-400">
    <svg className="w-full h-full text-indigo-500/80" viewBox="0 0 400 200" fill="none" stroke="currentColor">
      <path d="M 0 160 L 80 100 L 160 130 L 240 60 L 320 90 L 400 20" stroke="#6366f1" strokeWidth="3" />
    </svg>
    {children}
  </div>
);

export const PieChart = ({ children }: { children?: React.ReactNode }) => (
  <div className="w-full h-full flex items-center justify-center">
    <svg className="w-32 h-32" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="40" stroke="#10b981" strokeWidth="15" fill="none" strokeDasharray="180 250" />
      <circle cx="50" cy="50" r="40" stroke="#6366f1" strokeWidth="15" fill="none" strokeDasharray="60 250" strokeDashoffset="-180" />
      <circle cx="50" cy="50" r="40" stroke="#f59e0b" strokeWidth="15" fill="none" strokeDasharray="30 250" strokeDashoffset="-240" />
    </svg>
    {children}
  </div>
);

export const Area = () => null;
export const Line = () => null;
export const Pie = () => null;
export const Cell = () => null;
export const XAxis = () => null;
export const YAxis = () => null;
export const CartesianGrid = () => null;
export const Tooltip = () => null;
export const Legend = () => null;
