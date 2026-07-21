"use client";

import { DollarSign, Download, ArrowUpRight, CreditCard } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const earningsData = [
  { name: 'Jan', earnings: 1200 },
  { name: 'Feb', earnings: 1800 },
  { name: 'Mar', earnings: 2200 },
  { name: 'Apr', earnings: 1500 },
  { name: 'May', earnings: 2600 },
  { name: 'Jun', earnings: 3200 },
  { name: 'Jul', earnings: 3100 },
];

const transactions = [
  { id: 'TXN-1234', date: 'Oct 15, 2026', driver: 'Alice Johnson', spot: 'Downtown Premium', gross: 20.00, fee: 3.00, net: 17.00, status: 'Paid' },
  { id: 'TXN-1235', date: 'Oct 15, 2026', driver: 'Michael Chen', spot: 'Quiet Residential', gross: 12.00, fee: 1.80, net: 10.20, status: 'Pending' },
  { id: 'TXN-1236', date: 'Oct 14, 2026', driver: 'Sarah Davis', spot: 'Downtown Premium', gross: 45.00, fee: 6.75, net: 38.25, status: 'Paid' },
  { id: 'TXN-1237', date: 'Oct 13, 2026', driver: 'Robert Wilson', spot: 'Quiet Residential', gross: 8.00, fee: 1.20, net: 6.80, status: 'Paid' },
];

export default function EarningsAndTransactions() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <DollarSign className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">Earnings & Transactions</h1>
            <p className="text-emerald-100/80 text-lg leading-relaxed">
              Track your revenue, view payouts, and download transaction reports.
            </p>
          </div>
          <button className="px-5 py-2.5 bg-white/10 border border-white/20 text-white rounded-xl font-medium hover:bg-white/20 transition-all flex items-center shadow-sm">
            <Download className="w-5 h-5 mr-2" />
            Download CSV
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="text-slate-500 text-sm font-medium mb-1">Today&apos;s Revenue</h3>
          <div className="flex items-end space-x-3 mb-2">
            <p className="text-4xl font-bold text-slate-900">$32.00</p>
            <span className="flex items-center text-sm font-medium text-emerald-600 mb-1"><ArrowUpRight className="w-4 h-4 mr-1" /> 14%</span>
          </div>
          <p className="text-sm text-slate-500 border-t border-slate-100 pt-3 mt-4">vs yesterday</p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="text-slate-500 text-sm font-medium mb-1">This Week</h3>
          <div className="flex items-end space-x-3 mb-2">
            <p className="text-4xl font-bold text-slate-900">$485.00</p>
            <span className="flex items-center text-sm font-medium text-emerald-600 mb-1"><ArrowUpRight className="w-4 h-4 mr-1" /> 8%</span>
          </div>
          <p className="text-sm text-slate-500 border-t border-slate-100 pt-3 mt-4">vs last week</p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow bg-gradient-to-br from-emerald-600 to-emerald-700 text-white border-none">
          <h3 className="text-emerald-100 text-sm font-medium mb-1">This Month</h3>
          <div className="flex items-end space-x-3 mb-2">
            <p className="text-4xl font-bold text-white">$2,450.00</p>
            <span className="flex items-center text-sm font-medium text-emerald-200 mb-1">Estimated</span>
          </div>
          <p className="text-sm text-emerald-200 border-t border-emerald-500/50 pt-3 mt-4">Expected payout on Nov 1</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 lg:col-span-2">
          <h3 className="font-semibold text-slate-800 mb-6">Earnings Overview</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={earningsData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} tickFormatter={(val) => `$${val}`} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: unknown) => [`$${value}`, 'Earnings']}
                  cursor={{fill: '#f8fafc'}}
                />
                <Bar dataKey="earnings" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payout Setup */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
            <CreditCard className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="font-bold text-slate-900 mb-2">No Bank Account Linked</h3>
          <p className="text-sm text-slate-500 mb-6">Connect a bank account to receive your payouts automatically every week.</p>
          <button className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-500/30 transition-all">
            Connect Bank Account
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">Recent Transactions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 font-medium">Date</th>
                <th className="px-6 py-4 font-medium">Driver</th>
                <th className="px-6 py-4 font-medium">Spot</th>
                <th className="px-6 py-4 font-medium text-right">Gross Amount</th>
                <th className="px-6 py-4 font-medium text-right">Platform Fee</th>
                <th className="px-6 py-4 font-medium text-right">Net Payout</th>
                <th className="px-6 py-4 font-medium text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((txn) => (
                <tr key={txn.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">{txn.date}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{txn.id}</div>
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-700">{txn.driver}</td>
                  <td className="px-6 py-4 text-slate-600">{txn.spot}</td>
                  <td className="px-6 py-4 text-right text-slate-700 font-medium">${txn.gross.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right text-slate-500">-${txn.fee.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right font-bold text-slate-900">${txn.net.toFixed(2)}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                      txn.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {txn.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
