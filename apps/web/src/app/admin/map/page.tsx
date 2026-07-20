"use client";

import { useState } from 'react';
import { Search, Filter, Car, MapPin, Layers, Navigation, Users } from 'lucide-react';

export default function LiveMap() {
  const [activeFilter, setActiveFilter] = useState('all');

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col md:flex-row gap-6 animate-in fade-in duration-500">
      {/* Map Area */}
      <div className="flex-1 bg-slate-900 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden group">
        {/* Mock Map Background */}
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-60 transition-transform duration-1000 group-hover:scale-105"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=2000&auto=format&fit=crop)' }}
        />
        <div className="absolute inset-0 bg-slate-900/40 mix-blend-multiply" />

        {/* Map Controls */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none">
          <div className="bg-white/90 backdrop-blur-md p-2 rounded-xl shadow-lg flex items-center space-x-2 pointer-events-auto border border-white/20">
            <Search className="w-5 h-5 text-slate-500 ml-2" />
            <input 
              type="text" 
              placeholder="Search city or location..."
              className="bg-transparent border-none outline-none text-sm w-48 px-2 font-medium"
            />
          </div>
          
          <div className="flex flex-col space-y-2 pointer-events-auto">
            <button className="w-10 h-10 bg-white/90 backdrop-blur-md rounded-xl shadow-lg flex items-center justify-center border border-white/20 hover:bg-white transition-colors text-slate-700">
              <Layers className="w-5 h-5" />
            </button>
            <button className="w-10 h-10 bg-white/90 backdrop-blur-md rounded-xl shadow-lg flex items-center justify-center border border-white/20 hover:bg-white transition-colors text-slate-700">
              <Navigation className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mock Map Markers (Pulsing Dots) */}
        <div className="absolute top-[30%] left-[40%]">
          <span className="relative flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-blue-500 border-2 border-white shadow-md"></span>
          </span>
        </div>
        <div className="absolute top-[50%] left-[60%]">
          <span className="relative flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-blue-500 border-2 border-white shadow-md"></span>
          </span>
        </div>
        <div className="absolute top-[45%] left-[35%]">
          <span className="relative flex h-4 w-4">
            <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white shadow-md"></span>
          </span>
        </div>
        <div className="absolute top-[20%] left-[55%]">
          <span className="relative flex h-4 w-4">
            <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white shadow-md"></span>
          </span>
        </div>
        <div className="absolute top-[70%] left-[45%]">
          <span className="relative flex h-4 w-4">
            <span className="relative inline-flex rounded-full h-4 w-4 bg-amber-500 border-2 border-white shadow-md"></span>
          </span>
        </div>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-md p-3 rounded-xl shadow-lg border border-white/20 text-xs font-medium space-y-2 pointer-events-auto">
          <div className="flex items-center text-slate-700">
            <span className="w-3 h-3 rounded-full bg-blue-500 mr-2 border border-white shadow-sm"></span> Active Drivers
          </div>
          <div className="flex items-center text-slate-700">
            <span className="w-3 h-3 rounded-full bg-emerald-500 mr-2 border border-white shadow-sm"></span> Available Spots
          </div>
          <div className="flex items-center text-slate-700">
            <span className="w-3 h-3 rounded-full bg-amber-500 mr-2 border border-white shadow-sm"></span> Occupied Spots
          </div>
        </div>
      </div>

      {/* Sidebar Filters */}
      <div className="w-full md:w-80 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col h-full overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-bold text-slate-900 text-lg">Map Filters</h2>
          <Filter className="w-5 h-5 text-slate-400" />
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">View Layer</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <button 
                onClick={() => setActiveFilter('all')}
                className={`py-2 px-3 rounded-lg font-medium transition-colors border ${
                  activeFilter === 'all' ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                All Entities
              </button>
              <button 
                onClick={() => setActiveFilter('heatmap')}
                className={`py-2 px-3 rounded-lg font-medium transition-colors border flex items-center justify-center ${
                  activeFilter === 'heatmap' ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Heatmap
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Toggles</h3>
            <div className="space-y-3">
              <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mr-3">
                    <Car className="w-4 h-4" />
                  </div>
                  Active Drivers
                </div>
                <div className="relative inline-flex h-5 w-9 items-center rounded-full bg-blue-500">
                  <span className="inline-block h-4 w-4 translate-x-4 rounded-full bg-white transition shadow-sm"></span>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mr-3">
                    <MapPin className="w-4 h-4" />
                  </div>
                  Available Spots
                </div>
                <div className="relative inline-flex h-5 w-9 items-center rounded-full bg-emerald-500">
                  <span className="inline-block h-4 w-4 translate-x-4 rounded-full bg-white transition shadow-sm"></span>
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mr-3">
                    <Users className="w-4 h-4" />
                  </div>
                  Occupied Spots
                </div>
                <div className="relative inline-flex h-5 w-9 items-center rounded-full bg-amber-500">
                  <span className="inline-block h-4 w-4 translate-x-4 rounded-full bg-white transition shadow-sm"></span>
                </div>
              </label>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Live Statistics</h3>
            <div className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-sm text-slate-500 font-medium">High Demand Zones</p>
                <p className="font-bold text-slate-900 mt-1">Downtown, Financial District</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <p className="text-sm text-slate-500 font-medium">Low Availability</p>
                <p className="font-bold text-slate-900 mt-1 text-red-600">Mission Bay (8% left)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
