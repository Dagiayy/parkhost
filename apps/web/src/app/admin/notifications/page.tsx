"use client";

import { useState } from 'react';
import { 
  Bell, Smartphone, Mail, Send, Radio,
  Settings, CheckCircle, Clock, AlertTriangle,
  Users, MessageSquare, Zap
} from 'lucide-react';

const automatedTriggers = [
  { id: 'TRG-01', name: 'Booking Confirmation', channel: 'Push + SMS', status: 'Active', volume: '1,240 / day' },
  { id: 'TRG-02', name: 'Payment Receipt', channel: 'Push + Email', status: 'Active', volume: '1,240 / day' },
  { id: 'TRG-03', name: 'Session Expiration Warning (15m)', channel: 'Push + SMS', status: 'Active', volume: '850 / day' },
  { id: 'TRG-04', name: 'Cancellation Notice', channel: 'Push', status: 'Active', volume: '45 / day' },
  { id: 'TRG-05', name: 'New Operator Booking Alert', channel: 'SMS', status: 'Active', volume: '1,240 / day' },
  { id: 'TRG-06', name: 'Inactive User Campaign', channel: 'Email', status: 'Disabled (Phase 2)', volume: '0' },
];

export default function NotificationsManagement() {
  const [activeTab, setActiveTab] = useState('compose');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Notifications Center</h1>
          <p className="text-slate-500 mt-1 text-sm">Send manual announcements and manage automated communication triggers.</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-slate-100/50 p-1 rounded-xl w-fit border border-slate-200 mb-6">
        <TabButton active={activeTab === 'compose'} onClick={() => setActiveTab('compose')} icon={Send} label="Compose Message" />
        <TabButton active={activeTab === 'automated'} onClick={() => setActiveTab('automated')} icon={Zap} label="Automated Triggers" />
        <TabButton active={activeTab === 'campaigns'} onClick={() => setActiveTab('campaigns')} icon={Radio} label="Campaigns" badge="Phase 2" />
      </div>

      {activeTab === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-emerald-600" />
                New Announcement
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Target Audience</label>
                  <select className="w-full border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
                    <option>All Registered Drivers</option>
                    <option>All Parking Operators</option>
                    <option>Specific Facility Users</option>
                    <option>Custom Segment (Phase 2)</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Delivery Channels</label>
                  <div className="flex flex-wrap gap-3">
                    <ChannelToggle icon={Bell} label="Push Notification" defaultChecked />
                    <ChannelToggle icon={Smartphone} label="SMS Text" defaultChecked={false} />
                    <ChannelToggle icon={Mail} label="Email (Phase 2)" defaultChecked={false} disabled />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Message Title</label>
                  <input type="text" placeholder="e.g. Holiday Parking Discount!" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Message Body</label>
                  <textarea rows={4} placeholder="Type your message here..." className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none"></textarea>
                  <div className="flex justify-between items-center mt-1 text-[10px] text-slate-400 font-semibold">
                    <span>Supports emoji 🚀</span>
                    <span>0 / 160 characters (SMS limit)</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-6 border-t border-slate-100">
                <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-semibold text-sm rounded-lg hover:bg-slate-50 transition-colors">
                  Save as Draft
                </button>
                <button className="flex items-center gap-2 px-6 py-2 bg-emerald-600 text-white font-bold text-sm rounded-lg hover:bg-emerald-700 transition-colors shadow-sm">
                  <Send className="w-4 h-4" />
                  Send Now
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-sm p-6 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Smartphone className="w-24 h-24" />
              </div>
              <h3 className="font-bold text-slate-100 text-sm mb-4 relative z-10">Live Preview</h3>
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 relative z-10 space-y-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-6 h-6 rounded-md bg-emerald-500 flex items-center justify-center">
                    <span className="text-[10px] font-extrabold text-white">P</span>
                  </div>
                  <span className="text-xs font-semibold text-slate-300">ParkHost • Now</span>
                </div>
                <p className="text-sm font-bold text-white leading-tight">Holiday Parking Discount!</p>
                <p className="text-xs text-slate-300 leading-snug">Type your message here... 🚀</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'automated' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h3 className="font-bold text-slate-800 text-sm">System Event Triggers</h3>
            <button className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
              <Settings className="w-3.5 h-3.5" /> Configure SMTP / SMS Gateways
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-white border-b border-slate-200 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4">Trigger Event</th>
                  <th className="px-6 py-4">Channels</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Volume (Est)</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {automatedTriggers.map((trigger) => (
                  <tr key={trigger.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4 font-bold text-slate-900">{trigger.name}</td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-600">{trigger.channel}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        trigger.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        {trigger.status === 'Active' ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        {trigger.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-500">{trigger.volume}</td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-xs font-bold text-emerald-600 hover:text-emerald-700">Edit Template</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'campaigns' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center animate-in fade-in">
          <Radio className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 mb-2">Marketing Campaigns</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            Phase 2 Feature: Area-based promotions, scheduled drips, and automated inactive-user win-back campaigns will be managed here.
          </p>
          <button className="px-4 py-2 bg-slate-100 text-slate-600 font-semibold text-sm rounded-lg hover:bg-slate-200 transition-colors">
            View Roadmap
          </button>
        </div>
      )}

    </div>
  );
}

function TabButton({ active, onClick, icon: Icon, label, badge }: { active: boolean, onClick: () => void, icon: React.ElementType, label: string, badge?: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 relative ${
        active 
          ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' 
          : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
      }`}
    >
      <Icon className={`w-4 h-4 ${active ? 'text-emerald-600' : 'opacity-70'}`} />
      {label}
      {badge && (
        <span className="ml-1 text-[9px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-sm">
          {badge}
        </span>
      )}
    </button>
  );
}

function ChannelToggle({ icon: Icon, label, defaultChecked, disabled }: { icon: React.ElementType, label: string, defaultChecked?: boolean, disabled?: boolean }) {
  const [checked, setChecked] = useState(defaultChecked);
  
  return (
    <label className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
      disabled ? 'opacity-50 cursor-not-allowed bg-slate-50 border-slate-200' :
      checked ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
    }`}>
      <input 
        type="checkbox" 
        className="hidden" 
        checked={checked} 
        onChange={() => !disabled && setChecked(!checked)}
        disabled={disabled}
      />
      <Icon className={`w-4 h-4 ${checked ? 'text-emerald-600' : 'text-slate-400'}`} />
      <span className="text-xs font-bold">{label}</span>
    </label>
  );
}
