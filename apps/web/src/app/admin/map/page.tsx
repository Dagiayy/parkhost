"use client";

import { useEffect, useState } from 'react';
import { Search, Filter, MapPin, RefreshCw, Sparkles, Navigation } from 'lucide-react';
import { searchFacilities, FacilitySearchResult, SearchFacilitiesResult } from '@/lib/facilities';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

export default function LiveMap() {
  const { t } = useLanguage();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [searchQuery, setSearchQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState(10);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [isCovered, setIsCovered] = useState(false);
  const [results, setResults] = useState<FacilitySearchResult[]>([]);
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
    <div className={`h-[calc(100vh-8rem)] flex flex-col md:flex-row gap-6 animate-in fade-in duration-500 ${
      isDark ? 'text-slate-100' : 'text-slate-900'
    }`}>
      {/* Map Graphic Viewport */}
      <div className={`flex-1 rounded-3xl border shadow-2xl relative overflow-hidden group ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-30 transition-transform duration-1000 group-hover:scale-105"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=2000&auto=format&fit=crop)' }}
        />
        <div className={`absolute inset-0 backdrop-blur-[2px] ${isDark ? 'bg-slate-950/60' : 'bg-slate-50/40'}`} />

        {/* Map Controls & Floating Search Bar */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none z-10">
          <div className={`p-2 rounded-2xl shadow-xl flex items-center space-x-2 pointer-events-auto border backdrop-blur-xl ${
            isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white/90 border-slate-200'
          }`}>
            <Search className="w-4 h-4 text-emerald-500 ml-2" />
            <input 
              type="text" 
              placeholder="Search landmark, city, or address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="bg-transparent border-none outline-none text-xs w-64 px-2 font-medium placeholder:text-slate-500"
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
              className={`w-10 h-10 backdrop-blur-xl rounded-2xl shadow-xl flex items-center justify-center border transition-colors ${
                isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white' : 'bg-white/90 border-slate-200 text-slate-700 hover:text-slate-900'
              }`}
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
            const availableCount = fac.availableReservableSpaces ?? ((fac as any).reservableCapacity - ((fac as any).reservableOccupied || 0));
            const isFull = availableCount <= 0;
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
                  {fac.name} ({availableCount} available)
                </div>
              </div>
            );
          })}
        </div>

        {/* Map Legend */}
        <div className={`absolute bottom-4 left-4 backdrop-blur-xl p-3.5 rounded-2xl shadow-xl border text-xs font-semibold space-y-2 pointer-events-auto z-10 ${
          isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-white/90 border-slate-200 text-slate-700'
        }`}>
          <div className="flex items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-2 shadow-sm shadow-emerald-500/50" /> Available Facilities ({results.length} found)
          </div>
          <div className="flex items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 mr-2 shadow-sm shadow-rose-500/50" /> Full / Suspended
          </div>
        </div>
      </div>

      {/* Sidebar Search Filters & Results List */}
      <div className={`w-full md:w-96 backdrop-blur-xl rounded-3xl border shadow-xl p-5 flex flex-col h-full overflow-y-auto ${
        isDark ? 'bg-slate-900/80 border-slate-800/80' : 'bg-white border-slate-200'
      }`}>
        <div className="flex items-center justify-between mb-4 border-b border-slate-800/80 pb-3">
          <h2 className={`font-bold text-base flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <Sparkles className="w-4 h-4 text-emerald-500" /> PostGIS Discovery
          </h2>
          <Filter className="w-4 h-4 text-slate-400" />
        </div>

        <div className="space-y-4 text-xs font-semibold border-b border-slate-800/80 pb-4 mb-4">
          <div>
            <div className="flex justify-between text-slate-400 mb-1">
              <span>Radius Range</span>
              <span className="font-mono text-emerald-500 font-bold">{radiusKm} km</span>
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
            <label className="flex items-center justify-between cursor-pointer">
              <span>Available Spaces Only</span>
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Open Now</span>
              <input
                type="checkbox"
                checked={openNow}
                onChange={(e) => setOpenNow(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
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
            <div className="text-center py-8 text-slate-400 text-xs">Executing PostGIS query...</div>
          ) : results.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs font-semibold">No facilities match your search criteria.</div>
          ) : (
            results.map((fac) => {
              const availableCount = fac.availableReservableSpaces ?? ((fac as any).reservableCapacity - ((fac as any).reservableOccupied || 0));
              const price = fac.estimatedPricePerHour ?? (fac as any).pricePerHour ?? 50;
              const isCoveredGarage = fac.amenities?.isCovered ?? (fac as any).isCovered;

              return (
                <div key={fac.id} className={`p-3.5 border rounded-2xl transition-all space-y-1.5 ${
                  isDark ? 'bg-slate-950/60 hover:bg-slate-800/80 border-slate-800/80' : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                }`}>
                  <div className="flex justify-between items-start">
                    <h4 className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{fac.name}</h4>
                    <span className="font-mono font-bold text-emerald-500 text-xs">{price} ETB/hr</span>
                  </div>
                  <p className="text-slate-500 text-xs">{fac.address}, {fac.city}</p>
                  <div className="flex gap-2 pt-1 text-[10px] text-slate-400 font-semibold">
                    <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                      {availableCount} spots open
                    </span>
                    {isCoveredGarage && (
                      <span className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded-md">Covered</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
