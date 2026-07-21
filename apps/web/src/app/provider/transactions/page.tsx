"use client";

import { ReceiptText, Download } from 'lucide-react';

export default function TransactionsPage() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <ReceiptText className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">Transactions History</h1>
            <p className="text-emerald-100/80 text-lg leading-relaxed">
              Detailed ledger of all financial transactions and payouts.
            </p>
          </div>
          <button className="px-5 py-2.5 bg-white/10 border border-white/20 text-white rounded-xl font-bold hover:bg-white/20 transition-all flex items-center shadow-sm">
            <Download className="w-5 h-5 mr-2" />
            Export Data
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-12 text-center">
          <ReceiptText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-1">No Transactions Found</h3>
          <p className="text-slate-500 max-w-sm mx-auto">Your transaction history will appear here once payouts are processed.</p>
        </div>
      </div>
    </div>
  );
}
