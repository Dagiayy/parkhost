"use client";

import { useState } from 'react';
import { 
  ShieldAlert, AlertOctagon, Camera, UploadCloud, 
  MessageSquare, Send, CheckCircle2, Clock, AlertTriangle 
} from 'lucide-react';

export default function IncidentsPage() {
  const [activeTab, setActiveTab] = useState<'new' | 'tracking'>('new');
  
  // Form State Mock
  const [incidentType, setIncidentType] = useState('vehicle_damage');
  const [hasPhoto, setHasPhoto] = useState(false);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-red-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <ShieldAlert className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Incident Management</h1>
          <p className="text-red-100/80 text-lg leading-relaxed">
            Report facility issues, customer disputes, and track ongoing resolutions.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        
        {/* Tabs */}
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex gap-4 items-center">
          <div className="flex bg-slate-200/50 p-1 rounded-xl w-full md:w-auto">
            <button 
              onClick={() => setActiveTab('new')}
              className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'new' ? 'bg-white text-red-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Report Incident
            </button>
            <button 
              onClick={() => setActiveTab('tracking')}
              className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'tracking' ? 'bg-white text-red-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Incident Tracker
            </button>
          </div>
        </div>

        {activeTab === 'new' && (
          <div className="p-8 max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Create New Report</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Type of Incident</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    { id: 'vehicle_damage', label: 'Vehicle Damage' },
                    { id: 'dispute', label: 'Customer Dispute' },
                    { id: 'payment', label: 'Payment Problem' },
                    { id: 'space', label: 'Unavailable Space' },
                    { id: 'security', label: 'Security Issue' },
                    { id: 'other', label: 'Other' },
                  ].map(type => (
                    <button 
                      key={type.id}
                      onClick={() => setIncidentType(type.id)}
                      className={`p-3 text-sm font-bold rounded-xl border-2 transition-all text-left ${
                        incidentType === type.id ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Related Booking ID (Optional)</label>
                  <input type="text" placeholder="e.g. BK-90210" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none uppercase font-mono" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">License Plate (Optional)</label>
                  <input type="text" placeholder="e.g. AA-12345" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none uppercase font-mono" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Description & Notes</label>
                <textarea rows={4} placeholder="Provide a detailed description of what happened..." className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 outline-none resize-none"></textarea>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Photographic Evidence</label>
                <div 
                  onClick={() => setHasPhoto(!hasPhoto)}
                  className={`w-full py-8 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all ${
                    hasPhoto ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-slate-50 border-slate-300 text-slate-500 hover:bg-slate-100 hover:border-slate-400'
                  }`}
                >
                  {hasPhoto ? (
                    <>
                      <CheckCircle2 className="w-10 h-10 mb-2" />
                      <span className="font-bold">2 Photos Attached</span>
                      <span className="text-sm mt-1">Click to manage</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-10 h-10 mb-2 opacity-50" />
                      <span className="font-bold text-slate-700">Click to upload photos</span>
                      <span className="text-sm">or drag and drop here</span>
                    </>
                  )}
                </div>
              </div>

              <div className="pt-4 flex justify-end border-t border-slate-100">
                <button className="px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-500/30 transition-all flex items-center">
                  <Send className="w-5 h-5 mr-2" />
                  Submit Report & Notify Admin
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tracking' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-sm font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="p-4 pl-6">Incident ID</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Reported By</th>
                  <th className="p-4">Date</th>
                  <th className="p-4 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { id: 'INC-2024-001', type: 'Vehicle Damage', status: 'In Progress', user: 'Maria G.', date: 'Today, 09:15 AM' },
                  { id: 'INC-2024-002', type: 'Customer Dispute', status: 'Open', user: 'John D.', date: 'Today, 11:30 AM' },
                  { id: 'INC-2024-003', type: 'Security Issue', status: 'Resolved', user: 'Admin', date: 'Yesterday, 14:00 PM' },
                ].map(inc => (
                  <tr key={inc.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 pl-6 font-mono font-bold text-slate-900">{inc.id}</td>
                    <td className="p-4 font-medium text-slate-700">{inc.type}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-md border inline-flex items-center ${
                        inc.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                        inc.status === 'In Progress' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                        'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {inc.status === 'Resolved' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                        {inc.status === 'In Progress' && <Clock className="w-3 h-3 mr-1" />}
                        {inc.status === 'Open' && <AlertTriangle className="w-3 h-3 mr-1" />}
                        {inc.status}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-slate-600">{inc.user}</td>
                    <td className="p-4 text-sm text-slate-500">{inc.date}</td>
                    <td className="p-4 pr-6 text-right">
                      <button className="text-sm font-bold text-emerald-600 hover:underline">View Details</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}
