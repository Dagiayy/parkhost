'use client';

import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export function LanguageToggle({ className = '' }: { className?: string }) {
  const { language, setLanguage } = useLanguage();

  return (
    <div className={`inline-flex items-center p-1 rounded-xl bg-slate-900/80 border border-slate-700/80 text-xs shadow-md backdrop-blur-md ${className}`}>
      <Globe className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1" />
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
          language === 'en'
            ? 'bg-emerald-500 text-white shadow-sm'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('am')}
        className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
          language === 'am'
            ? 'bg-emerald-500 text-white shadow-sm'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        አማርኛ
      </button>
    </div>
  );
}
