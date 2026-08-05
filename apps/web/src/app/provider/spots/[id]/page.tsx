"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, MapPin, Clock, Car, ShieldCheck, Camera, Moon, Accessibility,
  Umbrella, Phone, Video, Loader2, AlertCircle, Sliders, FileText, Image as ImageIcon,
} from 'lucide-react';
import { ApiError } from '@/lib/api';
import { getFacility, type Facility } from '@/lib/facilities';

const OP_STATUS_BADGES: Record<Facility['operationalStatus'], { label: string; badge: string }> = {
  ACTIVE: { label: 'Active', badge: 'bg-emerald-500/20 text-emerald-600 border-emerald-500/30' },
  FULL: { label: 'Full', badge: 'bg-amber-500/20 text-amber-600 border-amber-500/30' },
  CLOSED: { label: 'Closed', badge: 'bg-slate-500/20 text-slate-600 border-slate-500/30' },
  MAINTENANCE: { label: 'Under Maintenance', badge: 'bg-orange-500/20 text-orange-600 border-orange-500/30' },
};

function AmenityPill({ active, icon: Icon, label }: { active: boolean; icon: any; label: string }) {
  return (
    <div
      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold ${
        active
          ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300'
          : 'bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800 text-slate-400'
      }`}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </div>
  );
}

export default function FacilityFullSpecPage() {
  const params = useParams<{ id: string }>();
  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getFacility(params.id)
      .then((res) => { if (!cancelled) setFacility(res.facility); })
      .catch((err) => { if (!cancelled) setError(err instanceof ApiError ? err.message : 'Failed to load facility.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [params.id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-24 flex items-center justify-center gap-2 text-slate-400 font-semibold">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-500" /> Loading full specifications…
      </div>
    );
  }

  if (error || !facility) {
    return (
      <div className="max-w-5xl mx-auto space-y-4 py-12">
        <Link href="/provider/spots" className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-700 dark:hover:text-white">
          <ArrowLeft className="w-4 h-4" /> Back to Facility & Capacity Management
        </Link>
        <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 font-semibold">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error ?? 'Facility not found.'}</span>
        </div>
      </div>
    );
  }

  const statusBadge = OP_STATUS_BADGES[facility.operationalStatus];

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <Link href="/provider/spots" className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-700 dark:hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back to Facility & Capacity Management
      </Link>

      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <MapPin className="w-64 h-64 text-emerald-400" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase tracking-widest">
              Full Facility Specifications
            </span>
            <div className="flex items-center gap-2 mt-2">
              <h1 className="text-3xl font-black tracking-tight">{facility.name}</h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusBadge.badge}`}>{statusBadge.label}</span>
            </div>
            <p className="text-emerald-100/80 text-sm mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> {facility.address}, {facility.city} · GPS ({facility.latitude}, {facility.longitude})
            </p>
          </div>
          <Link
            href="/provider/settings"
            className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white rounded-xl text-xs font-bold transition-all flex items-center shadow-lg shadow-emerald-500/20"
          >
            Edit Facility Details
          </Link>
        </div>
      </div>

      {facility.description && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-emerald-500" /> Description
          </h3>
          <p className="text-sm text-slate-700 dark:text-slate-300">{facility.description}</p>
        </div>
      )}

      {/* Capacity */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-emerald-500" /> Capacity Configuration (Business Rule #2 Protection)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 p-4 rounded-2xl">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Facility Capacity</span>
            <p className="text-2xl font-black font-mono text-slate-900 dark:text-white mt-1">{facility.totalCapacity} Slots</p>
          </div>
          <div className="bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/50 p-4 rounded-2xl">
            <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">Reservable Capacity</span>
            <p className="text-2xl font-black font-mono text-indigo-900 dark:text-indigo-200 mt-1">
              {facility.reservableCapacity} Slots ({facility.reservableOccupied} Occupied)
            </p>
          </div>
          <div className="bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 p-4 rounded-2xl">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Walk-in Capacity</span>
            <p className="text-2xl font-black font-mono text-emerald-900 dark:text-emerald-200 mt-1">
              {facility.walkinCapacity} Slots ({facility.walkinOccupied} Occupied)
            </p>
          </div>
        </div>
      </div>

      {/* Operating details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-2 text-sm">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-emerald-500" /> Rates & Grace Period
          </h3>
          <p className="text-slate-700 dark:text-slate-300 font-semibold">
            {Number(facility.pricePerHour).toFixed(2)} ETB / hour
          </p>
          <p className="text-slate-500 dark:text-slate-400 text-xs">
            Arrival grace period: {facility.gracePeriodMinutes} minutes
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-2 text-sm">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Car className="w-3.5 h-3.5 text-emerald-500" /> Accepted Vehicle Types
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {facility.acceptedVehicleTypes.length === 0 ? (
              <span className="text-slate-400 text-xs">None specified.</span>
            ) : (
              facility.acceptedVehicleTypes.map((vt) => (
                <span key={vt} className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-xs text-slate-700 dark:text-slate-300">
                  {vt.replace('_', ' ')}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Amenities */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">Amenities & Facility Features</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          <AmenityPill active={facility.isCovered} icon={Umbrella} label="Covered" />
          <AmenityPill active={facility.hasSecurityGuard} icon={ShieldCheck} label="Security Guard" />
          <AmenityPill active={facility.hasCctv} icon={Camera} label="CCTV" />
          <AmenityPill active={facility.allowsOvernight} icon={Moon} label="Overnight Parking" />
          <AmenityPill active={facility.isAccessible} icon={Accessibility} label="Accessible" />
        </div>
      </div>

      {/* Landmarks & entrance */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-1 text-sm">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-emerald-500" /> Landmarks & Entrance Instructions
        </h3>
        <p className="text-slate-700 dark:text-slate-300">{facility.landmarks || 'No landmark instructions provided yet.'}</p>
      </div>

      {/* Rules / policy / support */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {facility.rules && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-1 text-sm">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Facility Rules</h3>
            <p className="text-slate-700 dark:text-slate-300">{facility.rules}</p>
          </div>
        )}
        {facility.cancellationPolicy && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-1 text-sm">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Cancellation Policy</h3>
            <p className="text-slate-700 dark:text-slate-300">{facility.cancellationPolicy}</p>
          </div>
        )}
        {facility.supportContact && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-1 text-sm">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-500" /> Support Contact
            </h3>
            <p className="text-slate-700 dark:text-slate-300">{facility.supportContact}</p>
          </div>
        )}
        {facility.videoEntranceUrl && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-1 text-sm">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5 text-emerald-500" /> Video Entrance Guide
            </h3>
            <a href={facility.videoEntranceUrl} target="_blank" rel="noreferrer" className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline break-all">
              {facility.videoEntranceUrl}
            </a>
          </div>
        )}
      </div>

      {/* Photos */}
      {(facility.photos.length > 0 || facility.entrancePhotos.length > 0) && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 text-emerald-500" /> Photos
          </h3>
          {facility.photos.length > 0 && (
            <div>
              <p className="text-[11px] font-bold text-slate-500 mb-2">Facility Photos</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {facility.photos.map((url, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={url} alt={`${facility.name} photo ${i + 1}`} className="w-full h-28 object-cover rounded-xl border border-slate-200 dark:border-slate-700" />
                ))}
              </div>
            </div>
          )}
          {facility.entrancePhotos.length > 0 && (
            <div>
              <p className="text-[11px] font-bold text-slate-500 mb-2">Entrance Photos</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {facility.entrancePhotos.map((url, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={url} alt={`${facility.name} entrance ${i + 1}`} className="w-full h-28 object-cover rounded-xl border border-slate-200 dark:border-slate-700" />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
