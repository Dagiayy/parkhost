"use client";

import { Star, AlertTriangle, X, Loader2, MessageSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { listMyFacilities, Facility } from '@/lib/facilities';
import { listFacilityReviews, replyToReview, Review } from '@/lib/reviews';
import { fileIncident, IncidentType } from '@/lib/incidents';
import { ApiError } from '@/lib/api';

const QUICK_REPORT_TYPES: { id: IncidentType; label: string }[] = [
  { id: 'OVERSTAY_DISAGREEMENT', label: 'Driver Overstayed' },
  { id: 'RESERVED_SPACE_UNAVAILABLE', label: 'Parked in Wrong Spot' },
  { id: 'VEHICLE_DAMAGE', label: 'Property Damage' },
  { id: 'GENERAL_DISPUTE', label: 'Other' },
];

export default function ReviewsAndSupport() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) setFacilityId(res.facilities[0].id);
      } catch (err) {
        console.error('Failed loading facilities', err);
      }
    })();
  }, []);

  const load = async () => {
    if (!facilityId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await listFacilityReviews(facilityId, { pageSize: 50 });
      setReviews(res.reviews);
      setAverageRating(res.averageRating);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facilityId]);

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12 relative">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Star className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">Reviews & Support</h1>
            <p className="text-emerald-100/80 text-lg leading-relaxed">
              Read driver feedback, reply to reviews, and report facility issues.
            </p>
          </div>
          <button
            onClick={() => setReportModalOpen(true)}
            className="px-5 py-2.5 bg-white/10 border border-white/20 text-white rounded-xl font-bold hover:bg-white/20 transition-all flex items-center shadow-sm shrink-0"
          >
            <AlertTriangle className="w-5 h-5 mr-2" />
            Report an Issue
          </button>
        </div>
      </div>

      {facilities.length > 1 && (
        <div className="card-3d bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-2">
          <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Facility:</label>
          <select
            value={facilityId}
            onChange={(e) => setFacilityId(e.target.value)}
            className="border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {facilities.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.city})</option>)}
          </select>
        </div>
      )}

      {error && <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm p-4 rounded-xl">{error}</div>}

      <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h3 className="font-bold text-slate-900 dark:text-white text-3xl tracking-tight">
              {averageRating != null ? averageRating.toFixed(1) : '—'}
            </h3>
            <div className="flex text-amber-400">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className={`w-6 h-6 ${averageRating != null && i < Math.round(averageRating) ? 'fill-current' : 'text-slate-200 dark:text-slate-700 fill-slate-200 dark:fill-slate-700'}`} />
              ))}
            </div>
            <span className="text-slate-500 dark:text-slate-400 text-sm ml-2 font-medium">({total} {total === 1 ? 'review' : 'reviews'})</span>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading reviews…
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-12 text-center">
            <Star className="w-10 h-10 text-slate-200 dark:text-slate-700 mx-auto mb-3" />
            <p className="text-slate-500 dark:text-slate-400 font-medium">No reviews yet</p>
            <p className="text-sm text-slate-400 mt-1">Reviews left by drivers after a completed booking will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {reviews.map((review) => (
              <ReviewRow key={review.id} review={review} onReplied={load} />
            ))}
          </div>
        )}
      </div>

      {reportModalOpen && <QuickReportModal onClose={() => setReportModalOpen(false)} />}
    </div>
  );
}

function ReviewRow({ review, onReplied }: { review: Review; onReplied: () => void }) {
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submitReply = async () => {
    if (replyText.trim().length < 1) return;
    setSubmitting(true);
    setErr(null);
    try {
      await replyToReview(review.id, replyText.trim());
      setReplying(false);
      setReplyText('');
      onReplied();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to send reply');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-4">
          <img
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(review.driver?.name ?? 'Driver')}&background=10B981&color=fff`}
            alt={review.driver?.name ?? 'Driver'}
            className="w-12 h-12 rounded-full ring-2 ring-white dark:ring-slate-800 shadow-sm"
          />
          <div>
            <h4 className="font-bold text-slate-900 dark:text-white">{review.driver?.name ?? 'Driver'}</h4>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{review.booking?.bookingNumber} • {new Date(review.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex text-amber-400">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-current' : 'text-slate-200 dark:text-slate-700 fill-slate-200 dark:fill-slate-700'}`} />
          ))}
        </div>
      </div>
      {review.comment && <p className="text-slate-700 dark:text-slate-300 text-sm mb-4 leading-relaxed">&quot;{review.comment}&quot;</p>}

      {review.reply ? (
        <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800 ml-8 relative shadow-inner">
          <div className="absolute -left-3 top-4 w-3 h-px bg-slate-200 dark:bg-slate-700"></div>
          <div className="absolute -left-3 -top-1 w-px h-5 bg-slate-200 dark:bg-slate-700"></div>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">Reply from {review.repliedBy?.name ?? 'you'}:</span> {review.reply}
          </p>
        </div>
      ) : replying ? (
        <div className="ml-1 space-y-2">
          {err && <p className="text-rose-600 dark:text-rose-400 text-xs font-semibold">{err}</p>}
          <textarea
            rows={2}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a reply to this driver..."
            className="w-full px-3 py-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
          />
          <div className="flex gap-2">
            <button
              onClick={submitReply}
              disabled={submitting}
              className="px-4 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5"
            >
              {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
              Send Reply
            </button>
            <button onClick={() => setReplying(false)} className="px-4 py-1.5 text-slate-600 dark:text-slate-400 text-xs font-bold rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setReplying(true)}
          className="flex items-center text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors ml-1 p-2 -ml-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
        >
          <MessageSquare className="w-4 h-4 mr-2" />
          Reply to Driver
        </button>
      )}
    </div>
  );
}

function QuickReportModal({ onClose }: { onClose: () => void }) {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [type, setType] = useState<IncidentType>('OVERSTAY_DISAGREEMENT');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) setFacilityId(res.facilities[0].id);
      } catch (err) {
        console.error('Failed loading facilities', err);
      }
    })();
  }, []);

  const submit = async () => {
    if (!facilityId || notes.trim().length < 5) {
      setError('Select a facility and enter at least 5 characters of detail.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await fileIncident({ facilityId, type, notes: notes.trim() });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/40">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center">
            <AlertTriangle className="w-5 h-5 mr-2 text-red-500" />
            Report an Issue
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-emerald-700 dark:text-emerald-400 font-bold">Report submitted.</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Track it on the Incidents page.</p>
            <button onClick={onClose} className="mt-2 px-5 py-2 font-bold bg-slate-900 dark:bg-emerald-600 text-white rounded-xl hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors">
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="p-6 space-y-4">
              {error && <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-sm p-3 rounded-lg">{error}</div>}

              {facilities.length > 1 && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Facility</label>
                  <select
                    value={facilityId}
                    onChange={(e) => setFacilityId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                  >
                    {facilities.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.city})</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">What is the problem?</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as IncidentType)}
                  className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                >
                  {QUICK_REPORT_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 mt-4">Additional Details</label>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Please provide more information..."
                  className="w-full px-4 py-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all resize-none"
                />
              </div>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex justify-end space-x-3">
              <button onClick={onClose} className="px-4 py-2 font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors">
                Cancel
              </button>
              <button
                onClick={submit}
                disabled={submitting}
                className="px-5 py-2 font-bold bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors shadow-sm shadow-red-500/20 disabled:opacity-50 flex items-center"
              >
                {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Submit Report
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
