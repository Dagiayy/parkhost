"use client";

import { LifeBuoy, MessageSquare, BookOpen, ExternalLink } from 'lucide-react';

export default function SupportPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <LifeBuoy className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Help & Support</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Need assistance? We&apos;re here to help you manage your spots effectively.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-3d bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 hover:shadow-md transition-shadow cursor-pointer group">
          <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Contact Support</h3>
          <p className="text-slate-500 dark:text-slate-400 mb-4">Open a ticket with our dedicated host support team.</p>
          <div className="flex items-center text-emerald-600 dark:text-emerald-400 font-medium">
            Open Ticket <ExternalLink className="w-4 h-4 ml-1" />
          </div>
        </div>

        <div className="card-3d bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 hover:shadow-md transition-shadow cursor-pointer group">
          <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Knowledge Base</h3>
          <p className="text-slate-500 dark:text-slate-400 mb-4">Read articles, tutorials, and best practices for hosts.</p>
          <div className="flex items-center text-emerald-600 dark:text-emerald-400 font-medium">
            Browse Articles <ExternalLink className="w-4 h-4 ml-1" />
          </div>
        </div>
      </div>
    </div>
  );
}
