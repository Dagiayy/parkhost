"use client";

import { useState } from 'react';
import { Search, AlertCircle, MessageSquare, CheckCircle, ShieldAlert, ArrowRight, Camera } from 'lucide-react';

const mockTickets = [
  { id: 'TKT-1042', status: 'open', priority: 'high', type: 'Overstay', driver: 'Evan Wright', provider: 'Downtown Properties LLC', date: '10 mins ago', title: 'Vehicle blocking my spot past booking time' },
  { id: 'TKT-1041', status: 'open', priority: 'medium', type: 'Refund Request', driver: 'Sarah Connor', provider: 'Marcus Rossi', date: '2 hours ago', title: 'Spot was occupied upon arrival' },
  { id: 'TKT-1039', status: 'pending', priority: 'low', type: 'Damage Claim', driver: 'Alice Johnson', provider: 'Secure Garage Inc', date: '1 day ago', title: 'Scratch on door while parked' },
  { id: 'TKT-1022', status: 'resolved', priority: 'high', type: 'Payment Dispute', driver: 'John Doe', provider: 'Jane Smith', date: '3 days ago', title: 'Charged twice for extension' },
];

export default function DisputeResolution() {
  const [selectedTicket, setSelectedTicket] = useState(mockTickets[0]);

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-8rem)] flex flex-col md:flex-row gap-6 animate-in fade-in duration-500">
      
      {/* Left List Pane */}
      <div className="w-full md:w-[350px] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full shrink-0">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <h2 className="font-bold text-slate-900 text-lg mb-4">Support Tickets</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search ID, name, issue..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow"
            />
          </div>
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 hide-scrollbar">
            <button className="flex-none px-3 py-1.5 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-lg border border-indigo-100">Open (12)</button>
            <button className="flex-none px-3 py-1.5 bg-white text-slate-600 text-xs font-medium rounded-lg border border-slate-200 hover:bg-slate-50">Pending (5)</button>
            <button className="flex-none px-3 py-1.5 bg-white text-slate-600 text-xs font-medium rounded-lg border border-slate-200 hover:bg-slate-50">Resolved</button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {mockTickets.map((ticket) => (
            <div 
              key={ticket.id}
              onClick={() => setSelectedTicket(ticket)}
              className={`p-4 rounded-xl cursor-pointer transition-all border ${
                selectedTicket.id === ticket.id 
                  ? 'bg-indigo-50/50 border-indigo-200 shadow-sm' 
                  : 'bg-white border-slate-100 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold text-slate-500">{ticket.id}</span>
                <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full ${
                  ticket.status === 'open' ? 'bg-red-100 text-red-700' : 
                  ticket.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {ticket.status}
                </span>
              </div>
              <h3 className="font-semibold text-slate-900 text-sm leading-tight mb-2">{ticket.title}</h3>
              <div className="flex justify-between items-center text-xs text-slate-500">
                <span className="font-medium text-slate-700">{ticket.type}</span>
                <span>{ticket.date}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Detail Pane */}
      <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative">
        {/* Ticket Header */}
        <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-start">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <span className="text-sm font-bold text-slate-500">{selectedTicket.id}</span>
              <span className="px-2.5 py-1 bg-slate-200 text-slate-700 text-xs font-semibold rounded-md">{selectedTicket.type}</span>
              {selectedTicket.priority === 'high' && (
                <span className="flex items-center text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded-md">
                  <AlertCircle className="w-3 h-3 mr-1" /> High Priority
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-slate-900">{selectedTicket.title}</h1>
          </div>
          
          <div className="flex gap-2">
            <button className="px-4 py-2 bg-white text-slate-700 font-medium rounded-xl shadow-sm border border-slate-200 hover:bg-slate-50 transition-colors">
              Assign to me
            </button>
            <button className="px-4 py-2 bg-emerald-600 text-white font-medium rounded-xl shadow-md shadow-emerald-500/20 hover:bg-emerald-700 transition-colors">
              Resolve Ticket
            </button>
          </div>
        </div>

        {/* Info Cards */}
        <div className="p-6 grid grid-cols-2 gap-4 border-b border-slate-100">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Driver (Complainant)</p>
              <p className="font-semibold text-slate-900">{selectedTicket.driver}</p>
            </div>
            <button className="text-indigo-600 text-sm font-medium hover:underline flex items-center">View <ArrowRight className="w-3 h-3 ml-1"/></button>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Provider</p>
              <p className="font-semibold text-slate-900">{selectedTicket.provider}</p>
            </div>
            <button className="text-indigo-600 text-sm font-medium hover:underline flex items-center">View <ArrowRight className="w-3 h-3 ml-1"/></button>
          </div>
        </div>

        {/* Conversation Thread */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50 space-y-6">
          <div className="flex max-w-2xl">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0 mr-3">
              {selectedTicket.driver.charAt(0)}
            </div>
            <div>
              <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-200 shadow-sm">
                <p className="text-sm font-semibold text-slate-900 mb-1">{selectedTicket.driver} <span className="text-xs font-normal text-slate-500 ml-2">Yesterday, 2:30 PM</span></p>
                <p className="text-slate-700 text-sm leading-relaxed">
                  I arrived at the spot but there is already a white Honda Civic parked here. I paid for this spot and now I&apos;m blocking traffic trying to figure out what to do. Please help ASAP or issue a refund.
                </p>
                
                {/* Evidence Attachment */}
                <div className="mt-3 flex items-center p-2 border border-slate-100 rounded-lg bg-slate-50 w-max cursor-pointer hover:bg-slate-100">
                  <Camera className="w-4 h-4 text-slate-500 mr-2" />
                  <span className="text-xs font-medium text-slate-700">evidence_photo_1.jpg</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex max-w-2xl">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center shrink-0 mr-3">
              {selectedTicket.provider.charAt(0)}
            </div>
            <div>
              <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-200 shadow-sm">
                <p className="text-sm font-semibold text-slate-900 mb-1">{selectedTicket.provider} <span className="text-xs font-normal text-slate-500 ml-2">Yesterday, 2:45 PM</span></p>
                <p className="text-slate-700 text-sm leading-relaxed">
                  I am so sorry about this! The previous booking overstayed their time. I am trying to contact them right now to move their vehicle.
                </p>
              </div>
            </div>
          </div>

          {/* Admin Internal Note */}
          <div className="flex max-w-2xl mx-auto items-center justify-center">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start w-full max-w-md shadow-sm">
              <ShieldAlert className="w-4 h-4 text-amber-600 mt-0.5 mr-2 shrink-0" />
              <p className="text-xs text-amber-800 font-medium">
                Internal Note (System): Previous booking (BKG-9922) ended at 2:00 PM. Automated overstay penalty has been applied to BKG-9922.
              </p>
            </div>
          </div>
        </div>

        {/* Reply Box */}
        <div className="p-4 bg-white border-t border-slate-200">
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl overflow-hidden focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition-all">
            <textarea 
              rows={2} 
              placeholder="Reply to customer or add internal note..."
              className="flex-1 bg-transparent border-none focus:ring-0 p-3 text-sm resize-none"
            ></textarea>
            <div className="px-3 flex flex-col gap-2 border-l border-slate-200 bg-white h-full justify-center">
              <button className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
                <MessageSquare className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex justify-between items-center mt-3 px-1">
            <div className="flex items-center space-x-4">
              <label className="flex items-center text-xs font-medium text-slate-600 cursor-pointer">
                <input type="checkbox" className="mr-2 rounded text-indigo-600 focus:ring-indigo-500" />
                Mark as Internal Note
              </label>
            </div>
            <div className="flex space-x-2">
              <button className="text-xs font-semibold text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors">Apply Penalty</button>
              <button className="text-xs font-semibold text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors">Issue Full Refund</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
