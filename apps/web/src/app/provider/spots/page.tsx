"use client";

import { Plus, Search, Filter, MapPin, MoreVertical, Edit2, Copy, PauseCircle } from 'lucide-react';
import Link from 'next/link';

export default function SpotManagement() {
  const filters = ['Compact', 'SUV', 'Oversized', 'Covered', 'EV Charging', 'Gated', 'CCTV'];
  
  const spots = [
    {
      id: 1,
      title: 'Downtown Premium Garage',
      address: '123 Main St, San Francisco, CA',
      type: 'Garage',
      price: '$4.50/hr',
      status: 'Active',
      image: 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&q=80&w=400',
      amenities: ['Covered', 'EV Charging', 'CCTV']
    },
    {
      id: 2,
      title: 'Quiet Residential Driveway',
      address: '456 Oak Ave, San Francisco, CA',
      type: 'Driveway',
      price: '$2.00/hr',
      status: 'Paused',
      image: 'https://images.unsplash.com/photo-1604061986761-d9d0cc41b0d1?auto=format&fit=crop&q=80&w=400',
      amenities: ['SUV Friendly']
    }
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-blue-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <MapPin className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">My Parking Spots</h1>
            <p className="text-blue-100/80 text-lg leading-relaxed">
              Manage your active listings, edit details, or add new spots.
            </p>
          </div>
          <Link href="/provider/spots/add" className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-500 hover:shadow-lg hover:shadow-blue-500/30 transition-all flex items-center whitespace-nowrap">
            <Plus className="w-5 h-5 mr-2" />
            Add New Spot
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Search by name or address..." className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
          </div>
          <button className="flex items-center justify-center px-4 py-2 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-100 transition-colors font-medium">
            <Filter className="w-4 h-4 mr-2" />
            Filters
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {filters.map((f, i) => (
            <button key={f} className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${i === 1 ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {spots.map(spot => (
          <div key={spot.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden group hover:shadow-md transition-shadow">
            <div className="relative h-48">
              <img src={spot.image} alt={spot.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
              <div className="absolute top-4 left-4">
                <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm backdrop-blur-md ${spot.status === 'Active' ? 'bg-emerald-500/90 text-white' : 'bg-slate-800/90 text-white'}`}>
                  {spot.status}
                </span>
              </div>
              <div className="absolute top-4 right-4">
                <button className="p-1.5 bg-white/90 backdrop-blur-md rounded-lg text-slate-600 hover:text-blue-600 transition-colors shadow-sm">
                  <MoreVertical className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-5">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg text-slate-900 line-clamp-1">{spot.title}</h3>
                <span className="font-bold text-blue-600 ml-2">{spot.price}</span>
              </div>
              <div className="flex items-center text-slate-500 text-sm mb-4">
                <MapPin className="w-4 h-4 mr-1 shrink-0" />
                <span className="line-clamp-1">{spot.address}</span>
              </div>
              <div className="flex flex-wrap gap-2 mb-6">
                <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-medium">{spot.type}</span>
                {spot.amenities.map(a => (
                  <span key={a} className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-medium">{a}</span>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
                <button className="flex flex-col items-center justify-center p-2 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-blue-600 transition-colors">
                  <Edit2 className="w-4 h-4 mb-1" />
                  <span className="text-xs font-medium">Edit</span>
                </button>
                <button className="flex flex-col items-center justify-center p-2 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-blue-600 transition-colors">
                  <Copy className="w-4 h-4 mb-1" />
                  <span className="text-xs font-medium">Duplicate</span>
                </button>
                <button className="flex flex-col items-center justify-center p-2 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-amber-600 transition-colors">
                  <PauseCircle className="w-4 h-4 mb-1" />
                  <span className="text-xs font-medium">{spot.status === 'Active' ? 'Pause' : 'Resume'}</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
