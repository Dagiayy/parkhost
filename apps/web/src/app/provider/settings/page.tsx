"use client";

import { Settings, User, Bell, Lock } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-blue-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Settings className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Account Settings</h1>
          <p className="text-blue-100/80 text-lg leading-relaxed">
            Manage your personal information, notification preferences, and security.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col md:flex-row">
        <div className="w-full md:w-64 bg-slate-50 p-6 border-r border-slate-100">
          <nav className="space-y-2">
            <button className="w-full flex items-center px-4 py-3 bg-blue-100 text-blue-700 font-semibold rounded-xl">
              <User className="w-5 h-5 mr-3" />
              Profile
            </button>
            <button className="w-full flex items-center px-4 py-3 text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 font-medium rounded-xl transition-colors">
              <Bell className="w-5 h-5 mr-3" />
              Notifications
            </button>
            <button className="w-full flex items-center px-4 py-3 text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 font-medium rounded-xl transition-colors">
              <Lock className="w-5 h-5 mr-3" />
              Security
            </button>
          </nav>
        </div>
        
        <div className="flex-1 p-8">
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
                <input type="text" defaultValue="John" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Last Name</label>
                <input type="text" defaultValue="Provider" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-2">Email Address</label>
                <input type="email" defaultValue="john@parkhost.com" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
              </div>
            </div>
            
            <div className="pt-4 flex justify-end">
              <button className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-sm hover:shadow-lg hover:shadow-blue-500/30 transition-all">
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
