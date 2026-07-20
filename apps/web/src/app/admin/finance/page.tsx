"use client";

import { DollarSign, ArrowUpRight, ArrowDownRight, Download, CreditCard, Clock, CheckCircle, Search } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const payoutData = [
  { name: 'Week 1', payouts: 12000 },
  { name: 'Week 2', payouts: 15000 },
  { name: 'Week 3', payouts: 11000 },
  { name: 'Week 4', payouts: 18000 },
];

const mockTransactions = [
  { id: 'TXN-9021', provider: 'Marcus Rossi', amount: 345.50, status: 'pending', date: 'Today, 2:30 PM', method: 'Bank Transfer ending in 4921' },
  { id: 'TXN-9020', provider: 'Sarah Jenkins', amount: 1250.00, status: 'completed', date: 'Yesterday', method: 'Stripe Connect' },
  { id: 'TXN-9019', provider: 'Downtown Properties', amount: 8900.00, status: 'completed', date: 'Oct 12, 2023', method: 'Wire Transfer' },
  { id: 'TXN-9018', provider: 'Alice Johnson', amount: 45.00, status: 'failed', date: 'Oct 11, 2023', method: 'PayPal' },
];

export default function FinancialManagement() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Financial Management</h1>
          <p className="text-slate-500 mt-1 text-lg">Monitor revenue, processing fees, and provider payouts.</p>
        </div>
        <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl font-medium hover:bg-slate-50 transition-colors shadow-sm flex items-center">
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <p className="text-sm font-medium text-slate-500 mb-2">Total Processing Fees</p>
          <div className="flex items-end justify-between">
            <p className="text-2xl font-bold text-slate-900">$42,500</p>
            <span className="flex items-center text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
              <ArrowUpRight className="w-3 h-3 mr-1" /> +2.4%
            </span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <p className="text-sm font-medium text-slate-500 mb-2">Pending Payouts</p>
          <div className="flex items-end justify-between">
            <p className="text-2xl font-bold text-slate-900">$18,240</p>
            <span className="flex items-center text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-md">
              Requires Review
            </span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <p className="text-sm font-medium text-slate-500 mb-2">Refunds Issued</p>
          <div className="flex items-end justify-between">
            <p className="text-2xl font-bold text-slate-900">$3,420</p>
            <span className="flex items-center text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded-md">
              <ArrowUpRight className="w-3 h-3 mr-1" /> +0.8%
            </span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
          <p className="text-sm font-medium text-slate-500 mb-2">Net Platform Earnings</p>
          <div className="flex items-end justify-between">
            <p className="text-2xl font-bold text-indigo-600">$194,080</p>
            <span className="flex items-center text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
              <ArrowUpRight className="w-3 h-3 mr-1" /> +12%
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-semibold text-slate-900 text-lg mb-6">Provider Payout Volume (Last 30 Days)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={payoutData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPayouts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} tickFormatter={(val) => `$${val / 1000}k`} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="payouts" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorPayouts)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col">
          <h3 className="font-semibold text-slate-900 text-lg mb-6">Payout Actions</h3>
          <div className="flex-1 space-y-4">
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-bold text-amber-900">Pending Review</h4>
                <span className="bg-amber-200 text-amber-800 text-xs font-bold px-2 py-0.5 rounded-full">12</span>
              </div>
              <p className="text-sm text-amber-700 mb-4">Payouts over $5,000 require manual approval.</p>
              <button className="w-full py-2 bg-amber-600 text-white rounded-lg text-sm font-semibold hover:bg-amber-700 transition-colors">
                Review Large Payouts
              </button>
            </div>
            
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <h4 className="font-bold text-slate-900 mb-1">Process Next Batch</h4>
              <p className="text-sm text-slate-500 mb-4">Scheduled for Friday at 12:00 AM UTC</p>
              <button className="w-full py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-100 transition-colors">
                Process Early
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900 text-lg">Recent Payout Ledger</h3>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Search provider or TXN..." className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6">Transaction ID</th>
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6">Provider</th>
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6">Method</th>
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6">Date</th>
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6 text-right">Amount</th>
                <th className="font-semibold text-xs uppercase tracking-wider py-4 px-6 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mockTransactions.map((txn) => (
                <tr key={txn.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-4 px-6 text-sm font-medium text-slate-900">{txn.id}</td>
                  <td className="py-4 px-6 text-sm text-slate-600">{txn.provider}</td>
                  <td className="py-4 px-6 text-sm text-slate-500 flex items-center">
                    <CreditCard className="w-4 h-4 mr-2" />
                    {txn.method}
                  </td>
                  <td className="py-4 px-6 text-sm text-slate-500">{txn.date}</td>
                  <td className="py-4 px-6 text-sm font-bold text-slate-900 text-right">${txn.amount.toFixed(2)}</td>
                  <td className="py-4 px-6 flex justify-center">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${
                      txn.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      txn.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-red-50 text-red-700 border-red-200'
                    }`}>
                      {txn.status === 'completed' && <CheckCircle className="w-3 h-3 mr-1" />}
                      {txn.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                      {txn.status.toUpperCase()}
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
