"use client";

import { useEffect, useState } from 'react';
import { Search, Filter, MapPin, RefreshCw, Sparkles, Navigation } from 'lucide-react';
import { searchFacilities, Facility, SearchFacilitiesResult } from '@/lib/facilities';

export default function LiveMap() {
  const [searchQuery, setSearchQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState(10);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [isCovered, setIsCovered] = useState(false);
  const [results, setResults] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const res: SearchFacilitiesResult = await searchFacilities({
        q: searchQuery.trim() || undefined,
        radiusKm,
        availableOnly: availableOnly ? true : undefined,
        openNow: openNow ? true : undefined,
        isCovered: isCovered ? true : undefined,
        lat: 9.03, // Default Addis Ababa coordinates
        lng: 38.74,
      });
      setResults(res.facilities);
    } catch (err) {
      console.error('Search failed', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleSearch();
  }, [availableOnly, openNow, isCovered, radiusKm]);

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col md:flex-row gap-6 animate-in fade-in duration-500 text-slate-100">
      {/* Map Graphic Viewport */}
      <div className="flex-1 bg-slate-900 rounded-3xl border border-slate-800 shadow-2xl relative overflow-hidden group">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-30 transition-transform duration-1000 group-hover:scale-105"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=2000&auto=format&fit=crop)' }}
        />
        <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]" />

        {/* Map Controls & Floating Search Bar */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none z-10">
          <div className="bg-slate-900/90 backdrop-blur-xl p-2 rounded-2xl shadow-xl flex items-center space-x-2 pointer-events-auto border border-slate-800">
            <Search className="w-4 h-4 text-emerald-400 ml-2" />
            <input 
              type="text" 
              placeholder="Search landmark, city, or address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="bg-transparent border-none outline-none text-xs w-64 px-2 font-medium text-white placeholder:text-slate-500"
            />
            <button
              onClick={handleSearch}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-md hover:from-emerald-400 hover:to-teal-400 transition-all"
            >
              Search
            </button>
          </div>
          
          <div className="flex flex-col space-y-2 pointer-events-auto">
            <button
              onClick={handleSearch}
              className="w-10 h-10 bg-slate-900/90 backdrop-blur-xl rounded-2xl shadow-xl flex items-center justify-center border border-slate-800 text-slate-300 hover:text-white transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Live Facility Map Pin Markers */}
        <div className="absolute inset-0 p-12 overflow-hidden pointer-events-none">
          {results.slice(0, 8).map((fac, idx) => {
            const topPct = 25 + (idx * 15) % 60;
            const leftPct = 20 + (idx * 22) % 65;
            const totalOcc = fac.reservableOccupied + fac.walkinOccupied;
            const isFull = totalOcc >= fac.totalCapacity;
            return (
              <div
                key={fac.id}
                className="absolute pointer-events-auto cursor-pointer group/pin"
                style={{ top: `${topPct}%`, left: `${leftPct}%` }}
              >
                <span className="relative flex h-6 w-6">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isFull ? 'bg-rose-400' : 'bg-emerald-400'}`} />
                  <span className={`relative inline-flex rounded-full h-6 w-6 border-2 border-slate-900 shadow-md items-center justify-center ${isFull ? 'bg-rose-500' : 'bg-emerald-500'}`}>
                    <MapPin className="w-3.5 h-3.5 text-white" />
                  </span>
                </span>
                <div className="hidden group-hover/pin:block absolute bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-xl whitespace-nowrap shadow-2xl border border-slate-800 z-20">
                  {fac.name} ({fac.reservableCapacity - fac.reservableOccupied} available)
                </div>
              </div>
            );
          })}
        </div>

        {/* Map Legend */}
        <div className="absolute bottom-4 left-4 bg-slate-900/90 backdrop-blur-xl p-3.5 rounded-2xl shadow-xl border border-slate-800 text-xs font-semibold space-y-2 pointer-events-auto z-10">
          <div className="flex items-center text-slate-300">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-2 shadow-sm shadow-emerald-500/50" /> Available Facilities ({results.length} found)
          </div>
          <div className="flex items-center text-slate-300">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 mr-2 shadow-sm shadow-rose-500/50" /> Full / Suspended
          </div>
        </div>
      </div>

      {/* Sidebar Search Filters & Results List */}
      <div className="w-full md:w-96 bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl rounded-3xl shadow-xl p-5 flex flex-col h-full overflow-y-auto">
        <div className="flex items-center justify-between mb-4 border-b border-slate-800/80 pb-3">
          <h2 className="font-bold text-white text-base flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" /> PostGIS Discovery
          </h2>
          <Filter className="w-4 h-4 text-slate-400" />
        </div>

        <div className="space-y-4 text-xs font-semibold border-b border-slate-800/80 pb-4 mb-4">
          <div>
            <div className="flex justify-between text-slate-400 mb-1">
              <span>Radius Range</span>
              <span className="font-mono text-emerald-400 font-bold">{radiusKm} km</span>
            </div>
            <input
              type="range"
              min="1"
              max="50"
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="w-full accent-emerald-500 bg-slate-950 rounded-lg"
            />
          </div>

          <div className="space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer text-slate-300">
              <span>Available Spaces Only</span>
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer text-slate-300">
              <span>Open Now</span>
              <input
                type="checkbox"
                checked={openNow}
                onChange={(e) => setOpenNow(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer text-slate-300">
              <span>Covered Garage</span>
              <input
                type="checkbox"
                checked={isCovered}
                onChange={(e) => setIsCovered(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
              />
            </label>
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 space-y-3">
          <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
            Facilities Found ({results.length})
          </h3>
          {loading ? (
            <div className="text-center py-8 text-slate-500 text-xs">Executing PostGIS query...</div>
          ) : results.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs font-semibold">No facilities match your search criteria.</div>
          ) : (
            results.map((fac) => (
              <div key={fac.id} className="p-3.5 bg-slate-950/60 hover:bg-slate-800/80 border border-slate-800/80 rounded-2xl transition-all space-y-1.5">
                <div className="flex justify-between items-start">
                  <h4 className="font-bold text-white text-sm">{fac.name}</h4>
                  <span className="font-mono font-bold text-emerald-400 text-xs">{fac.pricePerHour} ETB/hr</span>
                </div>
                <p className="text-slate-400 text-xs">{fac.address}, {fac.city}</p>
                <div className="flex gap-2 pt-1 text-[10px] text-slate-400 font-semibold">
                  <span className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                    {fac.reservableCapacity - fac.reservableOccupied} spots open
                  </span>
                  {fac.isCovered && (
                    <span className="bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded-md">Covered</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
