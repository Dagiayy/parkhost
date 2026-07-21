"use client";

import { useState } from 'react';
import { 
  DollarSign, Save, Clock, MapPin, 
  Percent, AlertTriangle, Building2, Calendar,
  ShieldCheck, ArrowRight, Tags, Zap
} from 'lucide-react';

export default function PricingManagement() {
  const [activeTab, setActiveTab] = useState('global');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Pricing & Commissions</h1>
          <p className="text-slate-500 mt-1 text-sm">Configure platform rates, constraints, and operator commission structures.</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            Discard Changes
          </button>
          <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Save className="w-4 h-4" />
            Save Configuration
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-slate-100/50 p-1 rounded-xl w-fit border border-slate-200 mb-6">
        <TabButton active={activeTab === 'global'} onClick={() => setActiveTab('global')} icon={DollarSign} label="Global Defaults" />
        <TabButton active={activeTab === 'constraints'} onClick={() => setActiveTab('constraints')} icon={Clock} label="Booking Rules & Fees" />
        <TabButton active={activeTab === 'facilities'} onClick={() => setActiveTab('facilities')} icon={MapPin} label="Facility Overrides" />
        <TabButton active={activeTab === 'advanced'} onClick={() => setActiveTab('advanced')} icon={Zap} label="Dynamic Pricing" badge="Phase 2" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Configuration Area */}
        <div className="lg:col-span-2 space-y-6">
          
          {activeTab === 'global' && (
            <div className="animate-in fade-in space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                  <DollarSign className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-bold text-slate-800 text-sm">Base Parking Rates</h3>
                </div>
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <InputGroup label="Hourly Rate" prefix="$" defaultValue="2.00" helpText="Applied per hour of active parking." />
                  <InputGroup label="Daily Max Rate" prefix="$" defaultValue="15.00" helpText="Maximum charge for a 24-hour period." />
                  <InputGroup label="Overnight Rate" prefix="$" defaultValue="10.00" helpText="Flat rate applied from 10 PM to 6 AM." />
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                  <Percent className="w-5 h-5 text-indigo-600" />
                  <h3 className="font-bold text-slate-800 text-sm">Platform Commissions</h3>
                </div>
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <InputGroup label="Default Commission" suffix="%" defaultValue="15" helpText="Standard platform take rate per booking." />
                  <InputGroup label="Corporate Rate" suffix="%" defaultValue="12" helpText="Reduced take rate for enterprise accounts." />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'constraints' && (
            <div className="animate-in fade-in space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <h3 className="font-bold text-slate-800 text-sm">Duration Constraints</h3>
                </div>
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <InputGroup label="Minimum Booking" suffix="Mins" defaultValue="30" helpText="Shortest allowed reservation." />
                  <InputGroup label="Maximum Booking" suffix="Days" defaultValue="30" helpText="Longest allowed reservation." />
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                  <h3 className="font-bold text-slate-800 text-sm">Penalties & Fees</h3>
                </div>
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <InputGroup label="Cancellation Fee" prefix="$" defaultValue="2.50" helpText="Charged if cancelled after grace period." />
                  <InputGroup label="Overstay Charge" prefix="$ / hr" defaultValue="5.00" helpText="Penalty rate per hour overstayed." />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'facilities' && (
            <div className="animate-in fade-in bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-center">
              <MapPin className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-700 mb-2">Facility-Specific Overrides</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                Apply custom hourly rates, commissions, and fees to specific parking locations that differ from the global defaults.
              </p>
              <button className="px-4 py-2 bg-emerald-600 text-white font-semibold text-sm rounded-lg hover:bg-emerald-700 transition-colors">
                Configure Specific Location
              </button>
            </div>
          )}

          {activeTab === 'advanced' && (
            <div className="animate-in fade-in space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700 px-2 py-1 rounded-md">Phase 2 Preview</span>
                </div>
                <Zap className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-slate-700 mb-2">Dynamic Pricing Engine</h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                  Configure algorithms to automatically adjust prices based on real-time occupancy, peak hours, weekends, and holidays.
                </p>
                <div className="flex flex-wrap justify-center gap-2 max-w-lg mx-auto">
                  <Badge text="Peak-Hour Multipliers" />
                  <Badge text="Occupancy Surge Pricing" />
                  <Badge text="Weekend Rates" />
                  <Badge text="Event Pricing" />
                  <Badge text="Promotional Codes" />
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Sidebar Summary Area */}
        <div className="space-y-6">
          <div className="bg-emerald-50 rounded-xl border border-emerald-100 shadow-sm p-5">
            <div className="flex items-start gap-3 mb-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Active Configuration</h3>
                <p className="text-xs text-slate-600 mt-1">Changes are saved instantly upon submission. The active ruleset applies immediately to all new bookings.</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 text-sm mb-4">Quick Links</h3>
            <div className="space-y-2">
              <QuickLink text="View Operator Agreements" icon={Building2} />
              <QuickLink text="Manage Discount Codes" icon={Tags} badge="New" />
              <QuickLink text="Holiday Calendar" icon={Calendar} />
            </div>
          </div>
        </div>
      </div>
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

function InputGroup({ label, prefix, suffix, defaultValue, helpText }: { label: string, prefix?: string, suffix?: string, defaultValue: string, helpText: string }) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-700 mb-1.5">{label}</label>
      <div className="relative flex items-center">
        {prefix && <span className="absolute left-3 text-slate-400 text-sm font-semibold">{prefix}</span>}
        <input 
          type="text" 
          defaultValue={defaultValue}
          className={`w-full py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-shadow ${prefix ? 'pl-8' : 'pl-3'} ${suffix ? 'pr-12' : 'pr-3'}`}
        />
        {suffix && <span className="absolute right-3 text-slate-400 text-sm font-semibold">{suffix}</span>}
      </div>
      <p className="text-[10px] text-slate-400 mt-1.5 font-medium">{helpText}</p>
    </div>
  );
}

function Badge({ text }: { text: string }) {
  return (
    <span className="bg-slate-100 text-slate-600 text-xs font-semibold px-3 py-1.5 rounded-full border border-slate-200">
      {text}
    </span>
  );
}

function QuickLink({ text, icon: Icon, badge }: { text: string, icon: React.ElementType, badge?: string }) {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors group border border-transparent hover:border-slate-100">
      <div className="flex items-center gap-3 text-slate-600 group-hover:text-emerald-700 transition-colors">
        <Icon className="w-4 h-4 opacity-70" />
        <span className="text-sm font-bold">{text}</span>
        {badge && <span className="text-[9px] font-extrabold uppercase bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded-sm">{badge}</span>}
      </div>
      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-500 transition-colors" />
    </div>
  );
}
