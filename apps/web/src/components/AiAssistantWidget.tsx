'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, MessageSquare, Send, X, Bot, Check, ArrowRight, Table, BarChart2, Calendar, MapPin } from 'lucide-react';
import { queryAiAssistant, AiQueryResult } from '@/lib/ai';

interface AiAssistantWidgetProps {
  role?: 'driver' | 'provider' | 'admin';
  onApplyFilters?: (filters: any) => void;
  onApplyTime?: (time: any) => void;
}

export function AiAssistantWidget({ role = 'driver', onApplyFilters, onApplyTime }: AiAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<{ sender: 'user' | 'ai'; content: string; result?: AiQueryResult }[]>([
    {
      sender: 'ai',
      content: `Hello! I am your AI Assistant. Ask me anything like:\n• "Find me parking near Bole Airport under 100 birr"\n• "I need parking from 8 AM to 5 PM tomorrow"\n• "How much revenue did we make this week?"\n• "Show operators with more than 20 complaints"`,
    },
  ]);

  // Keyboard shortcut Cmd + K or Ctrl + K to toggle widget
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSend = async (customPrompt?: string) => {
    const textToSend = customPrompt || prompt;
    if (!textToSend.trim() || loading) return;

    const userMsg = textToSend.trim();
    if (!customPrompt) setPrompt('');

    setMessages((prev) => [...prev, { sender: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const res = await queryAiAssistant(userMsg, role);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          content: res.textResponse,
          result: res,
        },
      ]);

      // Trigger automatic callbacks if available
      if (res.intent === 'PARSED_SEARCH' && res.searchFilter && onApplyFilters) {
        onApplyFilters(res.searchFilter);
      }
      if (res.intent === 'PARSED_BOOKING_TIME' && res.bookingTime && onApplyTime) {
        onApplyTime(res.bookingTime);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          content: 'Sorry, I encountered an issue parsing your request. Please try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Sparkles Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 hover:from-emerald-400 hover:to-indigo-500 text-white font-medium rounded-full shadow-[0_0_30px_rgba(16,185,129,0.35)] transition-all duration-300 hover:scale-105 group border border-white/20"
      >
        <Sparkles className="w-5 h-5 text-amber-300 animate-pulse group-hover:rotate-12 transition-transform" />
        <span className="text-sm font-semibold tracking-wide">AI Assistant</span>
        <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] font-mono bg-black/30 rounded border border-white/20">
          ⌘K
        </kbd>
      </button>

      {/* Glassmorphic Modal / Side Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end p-0 sm:p-6 bg-black/60 backdrop-blur-md transition-all animate-fadeIn">
          <div className="w-full sm:w-[480px] h-[90vh] sm:h-[680px] bg-slate-900/95 border border-slate-700/80 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden backdrop-blur-2xl">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 rounded-xl border border-emerald-500/30 text-emerald-400">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    Smart AI Co-Pilot
                    <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-500/10 rounded-full border border-emerald-500/20">
                      Live
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">Ask in plain language • Real-time intent parser</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Suggestion Pills */}
            <div className="px-4 py-2.5 bg-slate-950/40 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
              <button
                onClick={() => handleSend('Find me parking near Bole Airport under 100 birr')}
                className="shrink-0 px-3 py-1.5 bg-slate-800/80 hover:bg-emerald-600/30 hover:border-emerald-500/50 text-slate-300 hover:text-emerald-300 rounded-full border border-slate-700/70 transition-all flex items-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                Bole Airport under 100 ETB
              </button>
              <button
                onClick={() => handleSend('I need parking from 8 AM to 5 PM tomorrow')}
                className="shrink-0 px-3 py-1.5 bg-slate-800/80 hover:bg-indigo-600/30 hover:border-indigo-500/50 text-slate-300 hover:text-indigo-300 rounded-full border border-slate-700/70 transition-all flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                Tomorrow 8 AM - 5 PM
              </button>
              <button
                onClick={() => handleSend('How much revenue did we make this week?')}
                className="shrink-0 px-3 py-1.5 bg-slate-800/80 hover:bg-teal-600/30 hover:border-teal-500/50 text-slate-300 hover:text-teal-300 rounded-full border border-slate-700/70 transition-all flex items-center gap-1.5"
              >
                <BarChart2 className="w-3.5 h-3.5 text-teal-400" />
                Weekly Revenue
              </button>
              <button
                onClick={() => handleSend('Show operators with more than 20 complaints')}
                className="shrink-0 px-3 py-1.5 bg-slate-800/80 hover:bg-amber-600/30 hover:border-amber-500/50 text-slate-300 hover:text-amber-300 rounded-full border border-slate-700/70 transition-all flex items-center gap-1.5"
              >
                <Table className="w-3.5 h-3.5 text-amber-400" />
                Operators with &gt;20 Complaints
              </button>
            </div>

            {/* Chat Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 text-sm scrollbar-thin scrollbar-thumb-slate-700">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.sender === 'ai' && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0 text-white font-bold shadow-md">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl p-4 space-y-3 ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg rounded-tr-none'
                        : 'bg-slate-800/90 text-slate-200 border border-slate-700/70 shadow-md rounded-tl-none'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>

                    {/* Rich AI Result Cards */}
                    {msg.result && msg.result.intent === 'PARSED_SEARCH' && msg.result.searchFilter && (
                      <div className="mt-3 p-3 bg-slate-900/90 rounded-xl border border-emerald-500/30 space-y-2 text-xs">
                        <div className="font-semibold text-emerald-400 flex items-center gap-1.5">
                          <Check className="w-4 h-4" /> Search Filters Auto-Populated
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-slate-300">
                          <div><span className="text-slate-400">Location:</span> {msg.result.searchFilter.location}</div>
                          <div><span className="text-slate-400">Max Price:</span> {msg.result.searchFilter.maxPrice} ETB</div>
                          <div><span className="text-slate-400">Vehicle:</span> {msg.result.searchFilter.vehicleType}</div>
                          <div><span className="text-slate-400">Sort By:</span> {msg.result.searchFilter.sortBy}</div>
                        </div>
                      </div>
                    )}

                    {msg.result && msg.result.intent === 'PARSED_BOOKING_TIME' && msg.result.bookingTime && (
                      <div className="mt-3 p-3 bg-slate-900/90 rounded-xl border border-indigo-500/30 space-y-2 text-xs">
                        <div className="font-semibold text-indigo-400 flex items-center gap-1.5">
                          <Calendar className="w-4 h-4" /> Reservation Schedule Auto-Filled
                        </div>
                        <div className="space-y-1 text-slate-300">
                          <div><span className="text-slate-400">Arrival:</span> {msg.result.bookingTime.arrivalFormatted}</div>
                          <div><span className="text-slate-400">Departure:</span> {msg.result.bookingTime.departureFormatted}</div>
                        </div>
                      </div>
                    )}

                    {msg.result && msg.result.intent === 'MANAGER_REPORT' && msg.result.managerReport && (
                      <div className="mt-3 p-3.5 bg-slate-900/90 rounded-xl border border-teal-500/30 space-y-2 text-xs">
                        <div className="font-bold text-teal-300 text-sm">{msg.result.managerReport.title}</div>
                        <div className="text-slate-400">{msg.result.managerReport.period}</div>
                        <div className="grid grid-cols-3 gap-2 py-2">
                          <div className="bg-slate-800/80 p-2 rounded-lg text-center">
                            <div className="text-slate-400 text-[10px]">Total Revenue</div>
                            <div className="font-bold text-emerald-400 text-sm">{msg.result.managerReport.totalRevenue.toLocaleString()} {msg.result.managerReport.currency}</div>
                          </div>
                          <div className="bg-slate-800/80 p-2 rounded-lg text-center">
                            <div className="text-slate-400 text-[10px]">Bookings</div>
                            <div className="font-bold text-white text-sm">{msg.result.managerReport.totalBookings}</div>
                          </div>
                          <div className="bg-slate-800/80 p-2 rounded-lg text-center">
                            <div className="text-slate-400 text-[10px]">Occupancy</div>
                            <div className="font-bold text-indigo-400 text-sm">{msg.result.managerReport.occupancyRate}%</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {msg.result && msg.result.intent === 'ADMIN_SQL' && msg.result.adminSqlQuery && (
                      <div className="mt-3 p-3 bg-slate-900/90 rounded-xl border border-amber-500/30 space-y-2 text-xs">
                        <div className="font-mono text-[11px] bg-slate-950 p-2 rounded text-amber-300 overflow-x-auto whitespace-pre">
                          {msg.result.adminSqlQuery.sql}
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-[11px] text-slate-300">
                            <thead className="bg-slate-800 text-slate-400 uppercase">
                              <tr>
                                {msg.result.adminSqlQuery.columns.map((col, cIdx) => (
                                  <th key={cIdx} className="px-2 py-1">{col}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {msg.result.adminSqlQuery.results.map((row, rIdx) => (
                                <tr key={rIdx} className="border-t border-slate-800">
                                  {Object.values(row).map((val, vIdx) => (
                                    <td key={vIdx} className="px-2 py-1">{String(val)}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex gap-3 items-center text-slate-400 text-xs italic">
                  <div className="w-7 h-7 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 animate-spin">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  Thinking & parsing intent...
                </div>
              )}
            </div>

            {/* Input Bar */}
            <div className="p-3 sm:p-4 bg-slate-900/90 border-t border-slate-800 flex items-center gap-2">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask anything (e.g. Find parking near Bole under 100 ETB)..."
                className="flex-1 bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
              />
              <button
                onClick={() => handleSend()}
                disabled={!prompt.trim() || loading}
                className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-medium rounded-xl disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-md shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
