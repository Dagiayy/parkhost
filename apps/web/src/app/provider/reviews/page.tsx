"use client";

import { Star, MessageSquare, AlertTriangle, ChevronDown } from 'lucide-react';
import { useState } from 'react';

const reviews = [
  {
    id: 1,
    driver: 'Jessica W.',
    avatar: 'https://ui-avatars.com/api/?name=Jessica+W&background=10B981&color=fff',
    date: 'Oct 12, 2026',
    spot: 'Downtown Premium Garage',
    rating: 5,
    comment: 'Perfect spot! Super easy to find and incredibly secure. Will definitely book again when I am in the area.',
    reply: null
  },
  {
    id: 2,
    driver: 'David K.',
    avatar: 'https://ui-avatars.com/api/?name=David+K&background=F59E0B&color=fff',
    date: 'Oct 10, 2026',
    spot: 'Quiet Residential Driveway',
    rating: 4,
    comment: 'Good spot, but the driveway was a bit narrower than expected for my SUV. Otherwise great.',
    reply: 'Thanks for the feedback David! I will update the listing to explicitly mention it is best suited for compact/mid-size vehicles.'
  },
  {
    id: 3,
    driver: 'Emma S.',
    avatar: 'https://ui-avatars.com/api/?name=Emma+S&background=3B82F6&color=fff',
    date: 'Oct 05, 2026',
    spot: 'Downtown Premium Garage',
    rating: 5,
    comment: 'Great value for downtown parking. Very clean.',
    reply: null
  }
];

export default function ReviewsAndSupport() {
  const [reportModalOpen, setReportModalOpen] = useState(false);

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12 relative">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Star className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">Reviews & Support</h1>
            <p className="text-emerald-100/80 text-lg leading-relaxed">
              Read driver feedback, reply to reviews, and manage support issues.
            </p>
          </div>
          <button 
            onClick={() => setReportModalOpen(true)}
            className="px-5 py-2.5 bg-white/10 border border-white/20 text-white rounded-xl font-bold hover:bg-white/20 transition-all flex items-center shadow-sm"
          >
            <AlertTriangle className="w-5 h-5 mr-2" />
            Report an Issue
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h3 className="font-bold text-slate-900 text-3xl tracking-tight">4.8</h3>
            <div className="flex text-amber-400">
              <Star className="w-6 h-6 fill-current" />
              <Star className="w-6 h-6 fill-current" />
              <Star className="w-6 h-6 fill-current" />
              <Star className="w-6 h-6 fill-current" />
              <Star className="w-6 h-6 fill-current text-slate-200" />
            </div>
            <span className="text-slate-500 text-sm ml-2 font-medium">(124 reviews)</span>
          </div>
          <button className="flex items-center text-sm font-medium text-slate-600 hover:text-slate-900 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors">
            Most Recent <ChevronDown className="w-4 h-4 ml-1" />
          </button>
        </div>
        
        <div className="divide-y divide-slate-100">
          {reviews.map((review) => (
            <div key={review.id} className="p-6 hover:bg-slate-50/50 transition-colors">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <img src={review.avatar} alt={review.driver} className="w-12 h-12 rounded-full ring-2 ring-white shadow-sm" />
                  <div>
                    <h4 className="font-bold text-slate-900">{review.driver}</h4>
                    <p className="text-xs font-medium text-slate-500">{review.spot} • {review.date}</p>
                  </div>
                </div>
                <div className="flex text-amber-400">
                  {Array.from({length: 5}).map((_, i) => (
                    <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-current' : 'text-slate-200 fill-slate-200'}`} />
                  ))}
                </div>
              </div>
              <p className="text-slate-700 text-sm mb-4 leading-relaxed">&quot;{review.comment}&quot;</p>
              
              {review.reply ? (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 ml-8 relative shadow-inner">
                  <div className="absolute -left-3 top-4 w-3 h-px bg-slate-200"></div>
                  <div className="absolute -left-3 -top-1 w-px h-5 bg-slate-200"></div>
                  <p className="text-sm text-slate-700"><span className="font-semibold text-slate-900">Your reply:</span> {review.reply}</p>
                </div>
              ) : (
                <button className="flex items-center text-sm font-semibold text-emerald-600 hover:text-emerald-700 transition-colors ml-1 p-2 -ml-2 rounded-lg hover:bg-emerald-50">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Reply to Driver
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Report Issue Modal */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-lg text-slate-900 flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2 text-red-500" />
                Report an Issue
              </h3>
              <button onClick={() => setReportModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded-lg transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">What is the problem?</label>
                <select className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all shadow-sm">
                  <option>Driver Overstayed</option>
                  <option>Parked in Wrong Spot</option>
                  <option>Property Damage</option>
                  <option>Other</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2 mt-4">Additional Details</label>
                <textarea rows={4} placeholder="Please provide more information..." className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all shadow-sm resize-none"></textarea>
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
              <button onClick={() => setReportModalOpen(false)} className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-200 rounded-xl transition-colors">
                Cancel
              </button>
              <button onClick={() => setReportModalOpen(false)} className="px-5 py-2 font-bold bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors shadow-sm shadow-red-500/20">
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
