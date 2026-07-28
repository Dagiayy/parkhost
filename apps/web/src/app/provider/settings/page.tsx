"use client";

import { useState } from 'react';
import { Settings, User, Bell, Lock, Building, MapPin, Clock, Info, Wrench, AlertTriangle, Image as ImageIcon } from 'lucide-react';
import { ActiveSessionsPanel } from '@/components/ActiveSessionsPanel';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'facility' | 'security'>('profile');

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Settings className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Account Settings</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Manage your personal information, notification preferences, and facility details.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col md:flex-row">
        <div className="w-full md:w-64 bg-slate-50 p-6 border-r border-slate-100">
          <nav className="space-y-2">
            <button 
              onClick={() => setActiveTab('profile')}
              className={`w-full flex items-center px-4 py-3 font-semibold rounded-xl transition-colors ${
                activeTab === 'profile' 
                  ? 'bg-emerald-100 text-emerald-700' 
                  : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900'
              }`}
            >
              <User className="w-5 h-5 mr-3" />
              Profile
            </button>
            <button 
              onClick={() => setActiveTab('facility')}
              className={`w-full flex items-center px-4 py-3 font-semibold rounded-xl transition-colors ${
                activeTab === 'facility' 
                  ? 'bg-emerald-100 text-emerald-700' 
                  : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900'
              }`}
            >
              <Building className="w-5 h-5 mr-3" />
              Facility Setup
            </button>
            <button className="w-full flex items-center px-4 py-3 text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 font-medium rounded-xl transition-colors">
              <Bell className="w-5 h-5 mr-3" />
              Notifications
            </button>
            <button
              onClick={() => setActiveTab('security')}
              className={`w-full flex items-center px-4 py-3 font-semibold rounded-xl transition-colors ${
                activeTab === 'security'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900'
              }`}
            >
              <Lock className="w-5 h-5 mr-3" />
              Security
            </button>
          </nav>
        </div>

        <div className="flex-1 p-8">
          {activeTab === 'profile' && <ProfileSection />}
          {activeTab === 'facility' && <FacilitySection />}
          {activeTab === 'security' && <ActiveSessionsPanel />}
        </div>
      </div>
    </div>
  );
}

function ProfileSection() {
  return (
    <>
      <h2 className="text-xl font-bold text-slate-900 mb-6">Profile Information</h2>
      <div className="space-y-6">
        <div className="flex items-center space-x-6">
          <img src="https://ui-avatars.com/api/?name=John+Provider&background=2563EB&color=fff&size=128" alt="Avatar" className="w-24 h-24 rounded-full border-4 border-slate-100 shadow-sm" />
          <button className="px-4 py-2 border border-slate-200 rounded-xl font-medium text-slate-700 hover:bg-slate-50 transition-colors">
            Change Photo
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">First Name</label>
            <input type="text" defaultValue="John" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Last Name</label>
            <input type="text" defaultValue="Provider" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-2">Email Address</label>
            <input type="email" defaultValue="john@parkhost.com" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
          </div>
        </div>
        
        <div className="pt-4 flex justify-end">
          <button className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 shadow-sm hover:shadow-lg hover:shadow-emerald-500/30 transition-all">
            Save Changes
          </button>
        </div>
      </div>
    </>
  );
}

function FacilitySection() {
  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-900">Facility Setup</h2>
        <div className="flex space-x-2">
          <button className="flex items-center px-3 py-1.5 bg-red-50 text-red-700 text-sm font-bold rounded-lg hover:bg-red-100 transition-colors border border-red-100">
            <AlertTriangle className="w-4 h-4 mr-1.5" />
            Close Facility
          </button>
        </div>
      </div>

      <div className="space-y-8">
        {/* Basic Info */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-800 flex items-center">
            <MapPin className="w-5 h-5 mr-2 text-slate-400" /> General Details
          </h3>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Facility Name</label>
              <input type="text" defaultValue="Downtown Parking Lot 4B" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
              <input type="text" defaultValue="123 5th Avenue, New York, NY" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Entrance Instructions</label>
              <textarea rows={2} defaultValue="Drive through the main gate on 5th Avenue and take the ramp down." className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"></textarea>
            </div>
          </div>
        </div>

        {/* Operating Hours & Photos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 flex items-center">
              <Clock className="w-5 h-5 mr-2 text-slate-400" /> Operating Hours
            </h3>
            <div>
              <select className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500">
                <option>24 / 7 (Always Open)</option>
                <option>Custom Hours</option>
                <option>Weekdays Only</option>
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 flex items-center">
              <ImageIcon className="w-5 h-5 mr-2 text-slate-400" /> Entrance Photo
            </h3>
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 flex flex-col items-center justify-center bg-slate-50 text-slate-500 hover:bg-slate-100 hover:border-slate-400 transition-colors cursor-pointer">
              <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
              <span className="text-sm font-medium">Upload Image</span>
            </div>
          </div>
        </div>

        {/* Capacity */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-800 flex items-center">
            <Info className="w-5 h-5 mr-2 text-slate-400" /> Capacity & Limits
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Total Capacity</label>
              <input type="number" defaultValue="150" className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg outline-none font-bold text-lg" />
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Reservable</label>
              <input type="number" defaultValue="100" className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg outline-none font-bold text-lg text-emerald-700" />
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Walk-in</label>
              <input type="number" defaultValue="50" className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg outline-none font-bold text-lg text-emerald-700" />
            </div>
          </div>
        </div>

        {/* Vehicle Types */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-800">Accepted Vehicles</h3>
          <div className="flex flex-wrap gap-3">
            {['Standard Car', 'Compact', 'SUV', 'Minivan', 'Motorcycle', 'EV Charging'].map((type, i) => (
              <label key={type} className="flex items-center space-x-2 bg-slate-50 px-3 py-2 border border-slate-200 rounded-lg cursor-pointer hover:bg-emerald-50 hover:border-emerald-200 transition-colors">
                <input type="checkbox" defaultChecked={i < 4} className="rounded text-emerald-600 focus:ring-emerald-500" />
                <span className="text-sm font-medium text-slate-700">{type}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="pt-4 flex justify-between items-center border-t border-slate-100">
          <button className="flex items-center text-slate-500 hover:text-slate-700 font-medium transition-colors">
            <Wrench className="w-4 h-4 mr-2" />
            Report Maintenance Issue
          </button>
          <button className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 shadow-sm hover:shadow-lg transition-all">
            Save Facility Settings
          </button>
        </div>
      </div>
    </>
  );
}
