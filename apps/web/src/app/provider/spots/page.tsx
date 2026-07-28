"use client";

import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, MapPin, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { ApiError } from '@/lib/api';
import { listMyFacilities, type Facility } from '@/lib/facilities';

const STATUS_STYLES: Record<Facility['status'], { label: string; badge: string; icon: typeof Clock }> = {
  PENDING: { label: 'Pending Review', badge: 'bg-amber-100 text-amber-700', icon: Clock },
  APPROVED: { label: 'Active', badge: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
  REJECTED: { label: 'Rejected', badge: 'bg-red-100 text-red-700', icon: XCircle },
  SUSPENDED: { label: 'Suspended', badge: 'bg-slate-200 text-slate-700', icon: AlertCircle },
};

export default function SpotManagement() {
  const [spots, setSpots] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const data = await listMyFacilities();
        setSpots(data.facilities);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load your parking spots.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filteredSpots = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return spots;
    return spots.filter(
      (spot) => spot.name.toLowerCase().includes(q) || spot.address.toLowerCase().includes(q) || spot.city.toLowerCase().includes(q),
    );
  }, [spots, search]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <MapPin className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">My Parking Spots</h1>
            <p className="text-emerald-100/80 text-lg leading-relaxed">
              Track your submissions and their review status.
            </p>
          </div>
          <Link href="/provider/spots/add" className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-500 hover:shadow-lg hover:shadow-emerald-500/30 transition-all flex items-center whitespace-nowrap">
            <Plus className="w-5 h-5 mr-2" />
            Add New Spot
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or address..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="text-center text-slate-400 py-16">Loading your spots…</div>
      ) : filteredSpots.length === 0 ? (
        <div className="text-center bg-white rounded-2xl border border-slate-100 shadow-sm py-16">
          <p className="text-slate-500 font-medium">
            {spots.length === 0 ? "You haven't listed any parking spots yet." : 'No spots match your search.'}
          </p>
          {spots.length === 0 && (
            <Link href="/provider/spots/add" className="inline-flex items-center mt-4 px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-colors">
              <Plus className="w-4 h-4 mr-2" />
              Add your first spot
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredSpots.map((spot) => {
            const statusInfo = STATUS_STYLES[spot.status];
            const StatusIcon = statusInfo.icon;
            return (
              <div key={spot.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                <div className="p-5">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg text-slate-900 line-clamp-1">{spot.name}</h3>
                    <span className="font-bold text-emerald-600 ml-2 whitespace-nowrap">${Number(spot.pricePerHour).toFixed(2)}/hr</span>
                  </div>
                  <div className="flex items-center text-slate-500 text-sm mb-3">
                    <MapPin className="w-4 h-4 mr-1 shrink-0" />
                    <span className="line-clamp-1">{spot.address}, {spot.city}</span>
                  </div>
                  <div className="flex items-center gap-2 mb-4">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${statusInfo.badge}`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {statusInfo.label}
                    </span>
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-medium">
                      {spot.totalCapacity} {spot.totalCapacity === 1 ? 'slot' : 'slots'}
                    </span>
                  </div>
                  {spot.status === 'REJECTED' && spot.rejectionReason && (
                    <div className="bg-red-50 border-l-4 border-red-400 p-3 rounded-r-lg text-sm text-red-700">
                      {spot.rejectionReason}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
