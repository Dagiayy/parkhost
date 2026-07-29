"use client";

import { useEffect, useState } from 'react';
import { Search, Filter, Car, MapPin, Layers, Navigation, Users, RefreshCw, Shield, Zap } from 'lucide-react';
import { searchFacilities, Facility, SearchFacilitiesResult } from '@/lib/facilities';

export default function LiveMap() {
  const [searchQuery, setSearchQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState(5);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [isCovered, setIsCovered] = useState(false);
  const [results, setResults] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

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
      setTotalCount(res.total);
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
    <div className="h-[calc(100vh-8rem)] flex flex-col md:flex-row gap-6 animate-in fade-in duration-500">
      {/* Map Area */}
      <div className="flex-1 bg-slate-900 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden group">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-40 transition-transform duration-1000 group-hover:scale-105"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=2000&auto=format&fit=crop)' }}
        />
        <div className="absolute inset-0 bg-slate-900/50 mix-blend-multiply" />

        {/* Map Controls & Search Bar */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-none z-10">
          <div className="bg-white/95 backdrop-blur-md p-2 rounded-xl shadow-lg flex items-center space-x-2 pointer-events-auto border border-white/20">
            <Search className="w-5 h-5 text-slate-500 ml-2" />
            <input 
              type="text" 
              placeholder="Search by landmark, city, or address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="bg-transparent border-none outline-none text-sm w-64 px-2 font-medium text-slate-800"
            />
            <button
              onClick={handleSearch}
              className="bg-emerald-600 text-white font-semibold text-xs px-3 py-1.5 rounded-lg hover:bg-emerald-700 transition-colors"
            >
              Search
            </button>
          </div>
          
          <div className="flex flex-col space-y-2 pointer-events-auto">
            <button
              onClick={handleSearch}
              className="w-10 h-10 bg-white/90 backdrop-blur-md rounded-xl shadow-lg flex items-center justify-center border border-white/20 hover:bg-white transition-colors text-slate-700"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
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
                  <span className={`relative inline-flex rounded-full h-6 w-6 border-2 border-white shadow-md items-center justify-center ${isFull ? 'bg-rose-500' : 'bg-emerald-500'}`}>
                    <MapPin className="w-3.5 h-3.5 text-white" />
                  </span>
                </span>
                <div className="hidden group-hover/pin:block absolute bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg whitespace-nowrap shadow-xl z-20">
                  {fac.name} ({fac.reservableCapacity - fac.reservableOccupied} available)
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-md p-3 rounded-xl shadow-lg border border-white/20 text-xs font-medium space-y-2 pointer-events-auto z-10">
          <div className="flex items-center text-slate-700">
            <span className="w-3 h-3 rounded-full bg-emerald-500 mr-2 border border-white shadow-sm" /> Available Parking ({results.length} found)
          </div>
          <div className="flex items-center text-slate-700">
            <span className="w-3 h-3 rounded-full bg-rose-500 mr-2 border border-white shadow-sm" /> Full / Closed Locations
          </div>
        </div>
      </div>

      {/* Sidebar Search Filters & Results List */}
      <div className="w-full md:w-96 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col h-full overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900 text-lg">Discovery Filters</h2>
          <Filter className="w-5 h-5 text-slate-400" />
        </div>

        <div className="space-y-4 text-xs font-medium border-b border-slate-100 pb-4 mb-4">
          <div>
            <label className="block text-slate-500 uppercase tracking-wider font-bold mb-1">Search Radius ({radiusKm} km)</label>
            <input
              type="range"
              min="1"
              max="50"
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="w-full accent-emerald-600"
            />
          </div>

          <div className="space-y-2">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-700">Available Spaces Only</span>
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-700">Open Now</span>
              <input
                type="checkbox"
                checked={openNow}
                onChange={(e) => setOpenNow(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-700">Covered Parking</span>
              <input
                type="checkbox"
                checked={isCovered}
                onChange={(e) => setIsCovered(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
            </label>
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Results ({results.length})
          </h3>
          {loading ? (
            <div className="text-center py-8 text-slate-400 text-xs">Searching facilities...</div>
          ) : results.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs">No facilities match your search criteria.</div>
          ) : (
            results.map((fac) => (
              <div key={fac.id} className="p-3 bg-slate-50 hover:bg-emerald-50/50 border border-slate-100 rounded-xl transition-colors">
                <div className="flex justify-between items-start">
                  <h4 className="font-bold text-slate-900 text-sm">{fac.name}</h4>
                  <span className="font-bold text-emerald-700 text-xs">{fac.pricePerHour} ETB/hr</span>
                </div>
                <p className="text-slate-500 text-xs mt-0.5">{fac.address}, {fac.city}</p>
                <div className="flex gap-2 mt-2 text-[11px] text-slate-600">
                  <span className="bg-white px-2 py-0.5 rounded border border-slate-200">
                    {fac.reservableCapacity - fac.reservableOccupied} spots open
                  </span>
                  {fac.isCovered && (
                    <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">Covered</span>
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
