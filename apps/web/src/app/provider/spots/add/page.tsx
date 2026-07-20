"use client";

import { UploadCloud, MapPin, ArrowLeft, Check, Clock } from 'lucide-react';
import Link from 'next/link';

export default function AddSpot() {
  return (
    <div className="max-w-4xl mx-auto pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center space-x-4 mb-8">
        <Link href="/provider/spots" className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Add New Spot</h1>
          <p className="text-slate-500">List your parking space and start earning.</p>
        </div>
      </div>

      <div className="space-y-8">
        {/* Basic Info */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-6">Basic Information</h2>
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Spot Name</label>
              <input type="text" placeholder="e.g. Downtown Premium Garage" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Address</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input type="text" placeholder="Enter full address" className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" />
              </div>
            </div>
            <div className="h-48 bg-slate-100 rounded-xl border border-slate-200 flex items-center justify-center">
              <span className="text-slate-400 font-medium flex items-center"><MapPin className="w-5 h-5 mr-2" /> Map Preview Placeholder</span>
            </div>
          </div>
        </section>

        {/* Photos */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-6">Photos</h2>
          <div className="border-2 border-dashed border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 hover:border-blue-300 transition-all cursor-pointer group">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300 shadow-sm">
              <UploadCloud className="w-8 h-8" />
            </div>
            <p className="font-medium text-slate-900 mb-1">Click to upload or drag and drop</p>
            <p className="text-sm text-slate-500 text-center">SVG, PNG, JPG or GIF (max. 5MB)</p>
          </div>
        </section>

        {/* Details & Amenities */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-6">Details & Amenities</h2>
          <div className="mb-8">
            <label className="block text-sm font-medium text-slate-700 mb-4">Spot Size</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {['Compact', 'SUV', 'Oversized'].map((size, i) => (
                <div key={size} className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${i === 1 ? 'border-blue-600 bg-blue-50 shadow-sm' : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'}`}>
                  <div className="flex justify-between items-center">
                    <span className={`font-semibold ${i === 1 ? 'text-blue-900' : 'text-slate-700'}`}>{size}</span>
                    {i === 1 && <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center"><Check className="w-3 h-3 text-white" /></div>}
                    {i !== 1 && <div className="w-5 h-5 border-2 border-slate-300 rounded-full"></div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-4">Amenities</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {['Covered', 'EV Charging', 'CCTV', 'Gated', 'Paved'].map((amenity, i) => (
                <label key={amenity} className="flex items-center space-x-3 p-3 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
                  <input type="checkbox" defaultChecked={i < 2} className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                  <span className="text-slate-700 font-medium">{amenity}</span>
                </label>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing & Hours */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-6">Pricing & Hours</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Hourly Rate ($)</label>
              <input type="number" placeholder="0.00" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Daily Maximum ($)</label>
              <input type="number" placeholder="0.00" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" />
            </div>
          </div>
          <div className="pt-6 border-t border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-medium text-slate-700">Operating Hours</label>
              <span className="text-xs font-semibold bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg border border-emerald-200">24/7 Available</span>
            </div>
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="time" defaultValue="00:00" className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" />
              </div>
              <div className="flex items-center text-slate-400 font-medium">to</div>
              <div className="flex-1 relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="time" defaultValue="23:59" className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" />
              </div>
            </div>
          </div>
        </section>

        {/* Actions */}
        <div className="flex items-center justify-end space-x-4 pt-4">
          <button className="px-6 py-2.5 text-slate-600 font-medium hover:bg-slate-200 rounded-xl transition-colors">
            Save as Draft
          </button>
          <button className="px-8 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 transition-all">
            Publish Spot
          </button>
        </div>
      </div>
    </div>
  );
}
