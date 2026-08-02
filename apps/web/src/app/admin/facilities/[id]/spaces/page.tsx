"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Plus, MapPin } from 'lucide-react';
import { getFacility, Facility } from '@/lib/facilities';
import { listParkingSpaces, createParkingSpace, ParkingSpace, ParkingSpaceCategory, CreateParkingSpaceInput } from '@/lib/parkingSpaces';

const STATUS_STYLE: Record<string, string> = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  OCCUPIED: 'bg-rose-50 text-rose-700 border-rose-200',
  RESERVED: 'bg-amber-50 text-amber-700 border-amber-200',
  UNAVAILABLE: 'bg-slate-100 text-slate-500 border-slate-200',
};

export default function FacilitySpacesPage() {
  const params = useParams();
  const router = useRouter();
  const facilityId = params.id as string;

  const [facility, setFacility] = useState<Facility | null>(null);
  const [spaces, setSpaces] = useState<ParkingSpace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<CreateParkingSpaceInput>({ spaceNumber: '', category: 'STANDARD', isCovered: false });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [f, s] = await Promise.all([getFacility(facilityId), listParkingSpaces(facilityId)]);
      setFacility(f.facility);
      setSpaces(s.spaces);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [facilityId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createParkingSpace(facilityId, form);
      setForm({ spaceNumber: '', category: 'STANDARD', isCovered: false });
      setShowAdd(false);
      await load();
    } catch (err: any) {
      alert(err.message ?? 'Failed to create space');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-500 pb-16">
      <button onClick={() => router.push(`/admin/facilities/${facilityId}`)} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm font-medium">
        <ArrowLeft className="w-4 h-4" /> Back to {facility?.name ?? 'Facility'}
      </button>

      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Individual Parking Spaces</h1>
          <p className="text-slate-500 text-sm mt-1">Per-bay tracking - optional. Attendants may assign a space at check-in for real occupancy/revenue data.</p>
        </div>
        <button onClick={() => setShowAdd((v) => !v)} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg">
          <Plus className="w-4 h-4" /> Add Space
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Space Number</label>
            <input required className="w-full border rounded-lg p-2 text-sm" value={form.spaceNumber} onChange={(e) => setForm({ ...form, spaceNumber: e.target.value })} placeholder="A-12" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Floor</label>
            <input className="w-full border rounded-lg p-2 text-sm" value={form.floor ?? ''} onChange={(e) => setForm({ ...form, floor: e.target.value })} placeholder="Ground" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Zone</label>
            <input className="w-full border rounded-lg p-2 text-sm" value={form.zone ?? ''} onChange={(e) => setForm({ ...form, zone: e.target.value })} placeholder="A" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
            <select className="w-full border rounded-lg p-2 text-sm" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ParkingSpaceCategory })}>
              <option value="STANDARD">Standard</option>
              <option value="ACCESSIBLE">Accessible</option>
              <option value="MOTORCYCLE">Motorcycle</option>
              <option value="TRUCK_BUS">Truck/Bus</option>
              <option value="EV_CHARGING">EV Charging</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={form.isCovered} onChange={(e) => setForm({ ...form, isCovered: e.target.checked })} /> Covered
          </label>
          <button disabled={submitting} type="submit" className="bg-slate-800 text-white text-sm font-semibold px-4 py-2 rounded-lg">{submitting ? 'Saving…' : 'Create Space'}</button>
        </form>
      )}

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">{error}</div>}

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-sm font-medium">Loading…</div>
      ) : spaces.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          No individual spaces configured yet. This is optional - facility-level capacity tracking works without it.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {spaces.map((s) => (
            <button
              key={s.id}
              onClick={() => router.push(`/admin/facilities/${facilityId}/spaces/${s.id}`)}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 text-left hover:border-indigo-300 transition-all"
            >
              <div className="flex justify-between items-start">
                <span className="font-bold text-slate-900 text-lg">{s.spaceNumber}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${STATUS_STYLE[s.status]}`}>{s.status}</span>
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> {[s.floor, s.zone].filter(Boolean).join(' · ') || 'No location set'}
              </p>
              <p className="text-xs text-slate-400 mt-1">{s.category.replace('_', ' ')}{s.isCovered ? ' · Covered' : ''}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
