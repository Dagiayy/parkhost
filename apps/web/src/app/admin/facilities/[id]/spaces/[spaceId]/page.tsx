"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Car, Camera, DollarSign, Clock, Ruler, Trash2 } from 'lucide-react';
import { getParkingSpaceDetail, updateParkingSpace, deactivateParkingSpace, ParkingSpaceDetail, ParkingSpaceStatus } from '@/lib/parkingSpaces';

const STATUS_STYLE: Record<string, string> = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  OCCUPIED: 'bg-rose-50 text-rose-700 border-rose-200',
  RESERVED: 'bg-amber-50 text-amber-700 border-amber-200',
  UNAVAILABLE: 'bg-slate-100 text-slate-500 border-slate-200',
};

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-bold text-slate-400 uppercase">{label}</p>
      <p className="text-sm font-semibold text-slate-800">{value ?? '—'}</p>
    </div>
  );
}

export default function ParkingSpaceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const facilityId = params.id as string;
  const spaceId = params.spaceId as string;

  const [detail, setDetail] = useState<ParkingSpaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    getParkingSpaceDetail(spaceId)
      .then(setDetail)
      .catch((err) => setError(err.message ?? 'Failed to load'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [spaceId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleStatusChange = async (status: ParkingSpaceStatus) => {
    try {
      await updateParkingSpace(spaceId, { status });
      load();
    } catch (err: any) {
      alert(err.message ?? 'Failed to update status');
    }
  };

  const handleDeactivate = async () => {
    if (!confirm('Deactivate this parking space? It will stop being assignable at check-in.')) return;
    try {
      await deactivateParkingSpace(spaceId);
      router.push(`/admin/facilities/${facilityId}/spaces`);
    } catch (err: any) {
      alert(err.message ?? 'Failed to deactivate');
    }
  };

  if (loading) return <div className="max-w-4xl mx-auto py-24 text-center text-slate-400 text-sm font-medium">Loading space…</div>;
  if (error || !detail) return (
    <div className="max-w-4xl mx-auto py-24 text-center">
      <p className="text-rose-600 text-sm font-medium mb-4">{error ?? 'Space not found'}</p>
      <button onClick={() => router.back()} className="text-slate-500 hover:text-slate-700 text-sm">← Go back</button>
    </div>
  );

  const { space, currentOccupant, sensorIntegration, analytics } = detail;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500 pb-16">
      <button onClick={() => router.push(`/admin/facilities/${facilityId}/spaces`)} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to Spaces
      </button>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">Space {space.spaceNumber}</h1>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase border ${STATUS_STYLE[space.status]}`}>{space.status}</span>
            </div>
            <p className="text-slate-500 text-sm mt-1">{[space.floor, space.zone].filter(Boolean).join(' · ') || 'No location set'} · {space.category.replace('_', ' ')}{space.isCovered ? ' · Covered' : ' · Uncovered'}</p>
          </div>
          <button onClick={handleDeactivate} className="flex items-center gap-1.5 text-rose-600 hover:bg-rose-50 text-xs font-semibold px-3 py-1.5 rounded-lg border border-rose-200">
            <Trash2 className="w-3.5 h-3.5" /> Deactivate
          </button>
        </div>

        <div className="flex gap-2 mt-4">
          {(['AVAILABLE', 'UNAVAILABLE'] as ParkingSpaceStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => handleStatusChange(s)}
              disabled={space.status === s}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Mark {s === 'AVAILABLE' ? 'Available' : 'Unavailable (maintenance)'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2"><Ruler className="w-4 h-4 text-slate-400" /> Physical Attributes</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Field label="Max Height" value={space.maxHeightCm ? `${space.maxHeightCm} cm` : 'No limit set'} />
          <Field label="Max Length" value={space.maxLengthCm ? `${space.maxLengthCm} cm` : 'No limit set'} />
          <Field label="Covered" value={space.isCovered ? 'Yes' : 'No'} />
          <Field label="Category" value={space.category.replace('_', ' ')} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2"><Car className="w-4 h-4 text-slate-400" /> Current Occupant & Session</h2>
        {currentOccupant ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Field label="Plate Number" value={currentOccupant.plateNumber} />
            <Field label="Vehicle Type" value={currentOccupant.vehicleType} />
            <Field label="Checked In" value={new Date(currentOccupant.checkedInAt).toLocaleString()} />
            <Field label="Expected Departure" value={currentOccupant.expectedDeparture ? new Date(currentOccupant.expectedDeparture).toLocaleString() : 'Walk-in - no fixed end time'} />
            <Field label="Attendant" value={currentOccupant.attendant?.name} />
            <Field label="Booking" value={currentOccupant.bookingNumber ?? 'Walk-in (no booking)'} />
          </div>
        ) : (
          <p className="text-sm text-slate-400">This space is currently empty - no vehicle checked in.</p>
        )}
        <div className="pt-2 border-t border-slate-100">
          <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Upcoming Reservation</p>
          <p className="text-xs text-slate-400">Not applicable - reservations hold facility-level capacity, not a pre-assigned bay. A space is only ever linked to a specific booking once an attendant assigns it at check-in.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2"><Camera className="w-4 h-4 text-slate-400" /> Sensor / Camera Integration</h2>
        <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-xs text-slate-500">
          <span className="font-bold text-slate-600">{sensorIntegration.status.replace('_', ' ')}</span> — {sensorIntegration.note}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2"><DollarSign className="w-4 h-4 text-slate-400" /> Performance & Analytics</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
            <p className="text-lg font-extrabold text-slate-900">{analytics.revenueTotal.toLocaleString()} ETB</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Revenue</p>
          </div>
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
            <p className="text-lg font-extrabold text-slate-900">{analytics.totalSessions}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Historical Sessions</p>
          </div>
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
            <p className="text-lg font-extrabold text-slate-900">{Math.round(analytics.totalOccupiedMinutes / 60)}h</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Total Occupied Time</p>
          </div>
          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
            <p className="text-lg font-extrabold text-slate-900">{analytics.avgDurationMinutes} min</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase">Avg Parking Duration</p>
          </div>
        </div>
        {analytics.totalSessions === 0 && (
          <p className="text-xs text-slate-400 flex items-center gap-1"><Clock className="w-3 h-3" /> No vehicles have ever been checked into this space yet - these figures will populate once attendants start assigning it at check-in.</p>
        )}
      </div>
    </div>
  );
}
