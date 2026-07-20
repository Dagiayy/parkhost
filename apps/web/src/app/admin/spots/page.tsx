"use client";

import { useState } from 'react';
import { Search, MapPin, CheckCircle, XCircle, Clock, ShieldAlert, Filter } from 'lucide-react';

const mockApprovals = [
  {
    id: 'LST-8921',
    owner: 'Sarah Jenkins',
    title: 'Premium Secure Garage',
    address: '123 Tech Blvd, San Francisco, CA',
    type: 'Garage',
    price: 8.50,
    status: 'pending',
    date: '2 hours ago',
    image: 'https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?q=80&w=400&auto=format&fit=crop',
    amenities: ['CCTV', 'Covered', 'EV Charging']
  },
  {
    id: 'LST-8922',
    owner: 'Marcus Rossi',
    title: 'Wide Driveway Near Stadium',
    address: '45 Stadium Way, San Francisco, CA',
    type: 'Driveway',
    price: 4.00,
    status: 'pending',
    date: '5 hours ago',
    image: 'https://images.unsplash.com/photo-1604061986761-d9d0cc41b0d1?q=80&w=400&auto=format&fit=crop',
    amenities: ['Lit', 'Paved']
  },
  {
    id: 'LST-8923',
    owner: 'Downtown Properties LLC',
    title: 'Commercial Lot B',
    address: '800 Market St, San Francisco, CA',
    type: 'Lot',
    price: 6.00,
    status: 'flagged',
    date: '1 day ago',
    image: 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?q=80&w=400&auto=format&fit=crop',
    amenities: ['Unpaved', 'Security']
  }
];

export default function SpotApprovals() {
  const [selectedSpot, setSelectedSpot] = useState(mockApprovals[0]);

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-8rem)] flex flex-col md:flex-row gap-6 animate-in fade-in duration-500">
      
      {/* Left List Pane */}
      <div className="w-full md:w-1/3 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <h2 className="font-bold text-slate-900 text-lg mb-4">Pending Approvals</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by ID or owner..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow"
            />
          </div>
          <div className="flex gap-2 mt-3">
            <button className="flex-1 py-1.5 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-lg border border-indigo-100">All (12)</button>
            <button className="flex-1 py-1.5 bg-white text-slate-600 text-xs font-medium rounded-lg border border-slate-200 hover:bg-slate-50">Flagged (2)</button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {mockApprovals.map((spot) => (
            <div 
              key={spot.id}
              onClick={() => setSelectedSpot(spot)}
              className={`p-3 rounded-xl cursor-pointer transition-all border ${
                selectedSpot.id === spot.id 
                  ? 'bg-indigo-50/50 border-indigo-200 shadow-sm' 
                  : 'bg-white border-slate-100 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold text-slate-500">{spot.id}</span>
                <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full ${
                  spot.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                }`}>
                  {spot.status}
                </span>
              </div>
              <h3 className="font-semibold text-slate-900 text-sm truncate">{spot.title}</h3>
              <p className="text-xs text-slate-500 mt-1 truncate">{spot.owner}</p>
              <div className="flex items-center text-xs text-slate-400 mt-2">
                <Clock className="w-3 h-3 mr-1" />
                {spot.date}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Detail Pane */}
      <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-y-auto relative">
        <div className="absolute top-4 right-4 flex gap-2 z-10">
          <button className="px-4 py-2 bg-white text-slate-700 font-medium rounded-xl shadow-md border border-slate-200 hover:bg-slate-50 flex items-center transition-colors">
            <Clock className="w-4 h-4 mr-2" />
            Request Changes
          </button>
          <button className="px-4 py-2 bg-red-600 text-white font-medium rounded-xl shadow-md shadow-red-500/20 hover:bg-red-700 flex items-center transition-colors">
            <XCircle className="w-4 h-4 mr-2" />
            Reject
          </button>
          <button className="px-6 py-2 bg-emerald-600 text-white font-bold rounded-xl shadow-md shadow-emerald-500/20 hover:bg-emerald-700 flex items-center transition-colors">
            <CheckCircle className="w-4 h-4 mr-2" />
            Approve Listing
          </button>
        </div>

        <div className="h-64 w-full relative">
          <img src={selectedSpot.image} alt={selectedSpot.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent" />
          <div className="absolute bottom-6 left-6 text-white">
            <div className="flex items-center space-x-2 mb-2">
              <span className="bg-indigo-600 text-xs font-bold px-2 py-1 rounded-md">{selectedSpot.type}</span>
              <span className="bg-emerald-500 text-xs font-bold px-2 py-1 rounded-md">${selectedSpot.price}/hr</span>
            </div>
            <h1 className="text-3xl font-bold">{selectedSpot.title}</h1>
            <p className="flex items-center text-slate-200 mt-2">
              <MapPin className="w-4 h-4 mr-1" />
              {selectedSpot.address}
            </p>
          </div>
        </div>

        <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <section>
              <h3 className="text-lg font-bold text-slate-900 mb-4">Spot Details</h3>
              <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 grid grid-cols-2 gap-y-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Dimensions</p>
                  <p className="font-semibold text-slate-900">Standard (9ft x 18ft)</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500">Access Type</p>
                  <p className="font-semibold text-slate-900">24/7 Remote Access</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500">Vehicle Limit</p>
                  <p className="font-semibold text-slate-900">SUVs & Trucks allowed</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500">Instructions</p>
                  <p className="font-semibold text-slate-900">Gate code provided on booking</p>
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-lg font-bold text-slate-900 mb-4">Amenities Provided</h3>
              <div className="flex flex-wrap gap-2">
                {selectedSpot.amenities.map(amenity => (
                  <span key={amenity} className="bg-indigo-50 text-indigo-700 font-medium px-3 py-1.5 rounded-lg border border-indigo-100 text-sm">
                    {amenity}
                  </span>
                ))}
              </div>
            </section>

            <section>
              <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
                <ShieldAlert className="w-5 h-5 mr-2 text-amber-500" />
                Trust & Safety Flags
              </h3>
              {selectedSpot.status === 'flagged' ? (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl">
                  <p className="text-red-800 font-medium text-sm">System detected similar address registered by another provider. Please verify documentation manually.</p>
                </div>
              ) : (
                <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl">
                  <p className="text-emerald-800 font-medium text-sm">Automated checks passed. ID verified and address matches public records.</p>
                </div>
              )}
            </section>
          </div>

          <div>
            <section className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Provider Info</h3>
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-xl mr-3">
                  {selectedSpot.owner.charAt(0)}
                </div>
                <div>
                  <p className="font-bold text-slate-900">{selectedSpot.owner}</p>
                  <p className="text-sm text-slate-500">Joined Oct 2023</p>
                </div>
              </div>
              <div className="space-y-3 pt-4 border-t border-slate-200 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Listings</span>
                  <span className="font-semibold text-slate-900">3</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Provider Rating</span>
                  <span className="font-semibold text-slate-900">4.8/5.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Identity Status</span>
                  <span className="font-semibold text-emerald-600">Verified</span>
                </div>
              </div>
              <button className="w-full mt-6 py-2 bg-white border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors">
                View Full Profile
              </button>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
