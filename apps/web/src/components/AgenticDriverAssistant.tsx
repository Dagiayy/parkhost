"use client";

import { useEffect, useRef, useState } from 'react';
import {
  Sparkles, Send, MapPin, Bot, User,
  CheckCircle2, Clock, Zap, RefreshCw, Smartphone, Landmark, X,
} from 'lucide-react';
import { sendDriverAgentMessage, DriverChatMessage, AgentFacility, AgentBooking } from '@/lib/driverAgent';
import { confirmBooking } from '@/lib/bookings';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  matchedFacilities?: AgentFacility[];
  booking?: AgentBooking;
}

function timeNow() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function welcomeMessage(): ChatMessage {
  return {
    id: 'msg-welcome',
    sender: 'assistant',
    text: "Hello! I'm your ParkSpot Driver Assistant. Tell me where you need parking, when, and for how long - e.g. \"I need parking near Bole for 2 hours starting now\" - and I'll search live availability and can book it for you.",
    timestamp: timeNow(),
  };
}

// Capped so localStorage doesn't grow unbounded and the history resent to the backend
// every turn (no server-side session) stays a reasonable token cost.
const MAX_STORED_MESSAGES = 40;

function storageKey(userId: string) {
  return `parkspot_driver_chat_${userId}`;
}

interface AgenticDriverAssistantProps {
  // Called right after a chat-created booking's payment is confirmed, so a host page
  // showing its own bookings list (e.g. the driver dashboard's "Active Bookings" card)
  // can refetch instead of staying stuck on whatever it fetched before this booking
  // existed.
  onBookingConfirmed?: () => void;
}

export function AgenticDriverAssistant({ onBookingConfirmed }: AgenticDriverAssistantProps = {}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [inputPrompt, setInputPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage()]);
  // Booking id -> confirmation state, keyed separately from messages so a payment
  // action updates in place without re-running the chat turn.
  const [paying, setPaying] = useState<Record<string, boolean>>({});
  const [confirmedBookings, setConfirmedBookings] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load this driver's persisted transcript once we know who they are - previously the
  // conversation (and any pending-payment booking card shown in it) reset to just the
  // welcome message on every reload, even though the underlying booking was already safe
  // in the database.
  useEffect(() => {
    if (!user?.id) return;
    try {
      const raw = localStorage.getItem(storageKey(user.id));
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) setMessages(parsed);
      }
    } catch {
      // Corrupt/old-format entry - fall back to the default welcome message.
    }
    setHistoryLoaded(true);
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !historyLoaded) return;
    const toStore = messages.length > MAX_STORED_MESSAGES ? messages.slice(messages.length - MAX_STORED_MESSAGES) : messages;
    localStorage.setItem(storageKey(user.id), JSON.stringify(toStore));
  }, [messages, user?.id, historyLoaded]);

  useEffect(() => {
    if (open) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, loading]);

  const handleQuickPrompt = (promptText: string) => {
    executeAgentQuery(promptText);
  };

  const executeAgentQuery = async (queryText: string) => {
    const text = queryText.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: timeNow(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInputPrompt('');
    setLoading(true);

    const history: DriverChatMessage[] = nextMessages.map((m) => ({
      role: m.sender,
      content: m.text,
    }));

    try {
      const result = await sendDriverAgentMessage(history);
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'assistant',
        text: result.textResponse,
        timestamp: timeNow(),
        matchedFacilities: result.matchedFacilities,
        booking: result.booking,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'The assistant is temporarily unavailable - please try again in a moment.';
      const errorMsg: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        sender: 'assistant',
        text: message,
        timestamp: timeNow(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async (booking: AgentBooking, method: 'MOBILE_MONEY' | 'BANK') => {
    setPaying((prev) => ({ ...prev, [booking.id]: true }));
    try {
      await confirmBooking(booking.id, method);
      setConfirmedBookings((prev) => ({ ...prev, [booking.id]: true }));
      onBookingConfirmed?.();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Payment failed - please try again.';
      setMessages((prev) => [
        ...prev,
        { id: `pay-err-${Date.now()}`, sender: 'assistant', text: message, timestamp: timeNow() },
      ]);
    } finally {
      setPaying((prev) => ({ ...prev, [booking.id]: false }));
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 shadow-2xl shadow-emerald-600/30 flex items-center justify-center hover:scale-105 transition-transform"
        title="ParkSpot Driver Assistant"
      >
        <Sparkles className="w-6 h-6 text-white" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-40 w-[380px] max-w-[calc(100vw-2rem)] h-[600px] max-h-[calc(100vh-3rem)] bg-slate-900/95 border border-emerald-500/30 rounded-3xl shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
              Driver Assistant <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            </h2>
            <p className="text-[10px] text-slate-400">Search &amp; book by conversation</p>
          </div>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Prompt Suggestions */}
      <div className="flex gap-1.5 text-[10px] px-3 pt-2.5 overflow-x-auto shrink-0">
        {[
          'Parking near Bole',
          'Cheapest near Kazanchis',
          'Guarded parking near Piassa',
        ].map((promptText, idx) => (
          <button
            key={idx}
            onClick={() => handleQuickPrompt(promptText)}
            className="px-2.5 py-1 bg-slate-950/80 hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-300 rounded-lg transition-all font-medium whitespace-nowrap shrink-0"
          >
            {promptText}
          </button>
        ))}
      </div>

      {/* Chat Messages Log */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} space-y-2`}
          >
            <div
              className={`max-w-[90%] p-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                msg.sender === 'user'
                  ? 'bg-emerald-600 text-white rounded-br-none shadow-md font-medium'
                  : 'bg-slate-950/90 text-slate-200 border border-white/10 rounded-bl-none'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1 opacity-75 font-mono text-[9px]">
                {msg.sender === 'user' ? (
                  <>
                    <span>You</span> <User className="w-3 h-3" />
                  </>
                ) : (
                  <>
                    <Bot className="w-3 h-3 text-emerald-400" /> <span className="text-emerald-400 font-bold">Agent</span>
                  </>
                )}
                <span>· {msg.timestamp}</span>
              </div>
              <p>{msg.text}</p>
            </div>

            {/* Facility recommendation cards */}
            {msg.matchedFacilities && msg.matchedFacilities.length > 0 && !msg.booking && (
              <div className="flex flex-col gap-2 w-full max-w-[90%]">
                {msg.matchedFacilities.map((fac) => (
                  <div
                    key={fac.id}
                    className="p-3 bg-slate-950 border border-emerald-500/30 rounded-xl space-y-2 shadow-lg hover:border-emerald-400 transition-all"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-bold text-white text-xs">{fac.name}</h4>
                      <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-md text-[9px] font-mono font-bold shrink-0">
                        {fac.availableSpaces} left
                      </span>
                    </div>

                    <p className="text-[10px] text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-500 shrink-0" /> {fac.address}
                    </p>

                    <div className="flex items-center gap-2 text-[10px] font-mono">
                      <span className="text-emerald-400 font-black">{fac.pricePerHour} ETB/hr</span>
                      {fac.distanceKm !== null && (
                        <>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-400">{fac.distanceKm} km</span>
                        </>
                      )}
                    </div>

                    <button
                      onClick={() => handleQuickPrompt(`Book ${fac.name} for me`)}
                      className="w-full py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-[10px] rounded-lg shadow-md transition-all flex items-center justify-center gap-1"
                    >
                      <Zap className="w-3 h-3 fill-current" /> Book this spot
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Booking confirmation + payment card */}
            {msg.booking && (
              <div className="w-full max-w-[90%] p-3 bg-slate-950 border border-amber-500/30 rounded-xl space-y-2 shadow-lg">
                <div className="flex items-center gap-1.5 text-amber-400 text-[10px] font-bold">
                  <Clock className="w-3.5 h-3.5" /> #{msg.booking.bookingNumber} · Pending Payment
                </div>
                <div className="text-[10px] text-slate-300 space-y-0.5">
                  <p className="font-bold text-white text-xs">{msg.booking.facilityName}</p>
                  <p>Vehicle: {msg.booking.vehiclePlate}</p>
                  <p>
                    {new Date(msg.booking.startTime).toLocaleString()} &rarr; {new Date(msg.booking.endTime).toLocaleString()}
                  </p>
                  <p className="text-emerald-400 font-black text-xs pt-0.5">{msg.booking.total} ETB total</p>
                </div>

                {confirmedBookings[msg.booking.id] ? (
                  <div className="flex items-center gap-1.5 text-emerald-400 text-[10px] font-bold pt-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Payment confirmed - Confirmed!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      disabled={paying[msg.booking.id]}
                      onClick={() => handlePay(msg.booking!, 'MOBILE_MONEY')}
                      className="py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-[9px] rounded-lg transition-all flex items-center justify-center gap-1"
                    >
                      <Smartphone className="w-3 h-3" /> Mobile Money
                    </button>
                    <button
                      disabled={paying[msg.booking.id]}
                      onClick={() => handlePay(msg.booking!, 'BANK')}
                      className="py-1.5 bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white font-bold text-[9px] rounded-lg transition-all flex items-center justify-center gap-1"
                    >
                      <Landmark className="w-3 h-3" /> Bank
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 p-3 bg-slate-950/80 border border-emerald-500/30 rounded-xl text-[10px] text-emerald-400 font-mono">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Thinking...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          executeAgentQuery(inputPrompt);
        }}
        className="flex gap-2 p-3 border-t border-white/10 shrink-0"
      >
        <input
          type="text"
          value={inputPrompt}
          onChange={(e) => setInputPrompt(e.target.value)}
          placeholder="Find and book parking..."
          className="flex-1 px-3 py-2 bg-slate-950 border border-white/10 focus:border-emerald-500 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 font-medium"
        />
        <button
          type="submit"
          disabled={loading || !inputPrompt.trim()}
          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-600/25 shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
