"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, MapPin, ArrowLeft, AlertCircle, Clock, X, ImageIcon } from 'lucide-react';
import Link from 'next/link';
import { ApiError } from '@/lib/api';
import { createFacility, uploadEntrancePhoto, uploadFacilityPhoto } from '@/lib/facilities';

const MAX_PHOTOS = 8;
const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

interface StagedPhoto {
  file: File;
  previewUrl: string;
}

/** Shared by the entrance-photo and spot-photo sections below - same constraints, different storage category. */
function PhotoPickerSection({
  title,
  description,
  photos,
  onPhotosChange,
}: {
  title: string;
  description: string;
  photos: StagedPhoto[];
  onPhotosChange: (updater: (prev: StagedPhoto[]) => StagedPhoto[]) => void;
}) {
  const [warning, setWarning] = useState<string | null>(null);

  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = ''; // allow re-selecting the same file after removing it
    if (selected.length === 0) return;

    const accepted: StagedPhoto[] = [];
    const rejected: string[] = [];
    for (const file of selected) {
      if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
        rejected.push(`${file.name} (only JPEG, PNG, or WEBP allowed)`);
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        rejected.push(`${file.name} (larger than 8MB)`);
        continue;
      }
      accepted.push({ file, previewUrl: URL.createObjectURL(file) });
    }

    onPhotosChange((prev) => {
      const combined = [...prev, ...accepted];
      if (combined.length > MAX_PHOTOS) {
        rejected.push(`${combined.length - MAX_PHOTOS} photo(s) over the ${MAX_PHOTOS}-photo limit`);
        return combined.slice(0, MAX_PHOTOS);
      }
      return combined;
    });
    setWarning(rejected.length > 0 ? `Skipped: ${rejected.join(', ')}` : null);
  }

  function removePhoto(index: number) {
    onPhotosChange((prev) => {
      const next = [...prev];
      const [removed] = next.splice(index, 1);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return next;
    });
  }

  return (
    <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
      <h2 className="text-lg font-bold text-slate-900 mb-2">{title}</h2>
      <p className="text-sm text-slate-500 mb-6">{description}</p>

      {warning && (
        <div className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-100 text-amber-700 text-sm px-4 py-3">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{warning}</span>
        </div>
      )}

      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {photos.map((photo, i) => (
            <div key={photo.previewUrl} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.previewUrl} alt={photo.file.name} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
                aria-label={`Remove ${photo.file.name}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {photos.length < MAX_PHOTOS && (
        <label className="border-2 border-dashed border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 hover:border-emerald-300 cursor-pointer transition-colors">
          <div className="w-16 h-16 bg-slate-200 text-slate-400 rounded-full flex items-center justify-center mb-4">
            {photos.length > 0 ? <ImageIcon className="w-8 h-8" /> : <UploadCloud className="w-8 h-8" />}
          </div>
          <p className="font-medium text-slate-600 mb-1">{photos.length > 0 ? 'Add more photos' : 'Click to upload photos'}</p>
          <p className="text-sm text-slate-400 text-center">You can still submit your spot without photos.</p>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleSelect}
            className="hidden"
          />
        </label>
      )}
    </section>
  );
}

export default function AddSpot() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [pricePerHour, setPricePerHour] = useState('');
  const [totalSlots, setTotalSlots] = useState('');
  const [description, setDescription] = useState('');
  const [entrancePhotos, setEntrancePhotos] = useState<StagedPhoto[]>([]);
  const [spotPhotos, setSpotPhotos] = useState<StagedPhoto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const lat = Number(latitude);
    const lng = Number(longitude);
    const price = Number(pricePerHour);
    const slots = Number(totalSlots);

    if (!title.trim() || !address.trim() || !city.trim()) {
      setError('Title, address, and city are required.');
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      setError('Latitude and longitude must be valid coordinates.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError('Hourly rate must be a positive number.');
      return;
    }
    if (!Number.isInteger(slots) || slots <= 0) {
      setError('Total slots must be a positive whole number.');
      return;
    }

    setSubmitting(true);
    try {
      // All capacity starts reservable - carving out a walk-in pool is a deliberate
      // action from the (not-yet-built) capacity split UI, not the default here.
      const { facility } = await createFacility({
        name: title.trim(),
        description: description.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        latitude: lat,
        longitude: lng,
        pricePerHour: price,
        totalCapacity: slots,
        reservableCapacity: slots,
        walkinCapacity: 0,
      });

      // Photos upload one-by-one against the facility's own id, only reachable now that
      // it exists (backend/src/lib/storage/prefixes.ts scopes the storage key by
      // facilityId). The facility record itself is already saved at this point, so an
      // upload failure here is a warning, not a reason to lose the rest of the submission.
      const failed: string[] = [];
      const totalPhotos = entrancePhotos.length + spotPhotos.length;
      let uploaded = 0;
      for (const photo of entrancePhotos) {
        uploaded++;
        setUploadStatus(`Uploading photo ${uploaded} of ${totalPhotos}…`);
        try {
          await uploadEntrancePhoto(facility.id, photo.file);
        } catch {
          failed.push(photo.file.name);
        }
      }
      for (const photo of spotPhotos) {
        uploaded++;
        setUploadStatus(`Uploading photo ${uploaded} of ${totalPhotos}…`);
        try {
          await uploadFacilityPhoto(facility.id, photo.file);
        } catch {
          failed.push(photo.file.name);
        }
      }

      if (failed.length > 0) {
        setError(`Spot created, but ${failed.length} photo(s) failed to upload: ${failed.join(', ')}. You can retry from the spot's edit page.`);
        setSubmitting(false);
        setUploadStatus(null);
        return;
      }

      router.push('/provider/spots');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      setSubmitting(false);
      setUploadStatus(null);
    }
  }

  return (
    <div className="max-w-4xl mx-auto pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center space-x-4 mb-8">
        <Link href="/provider/spots" className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-sm">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Add New Spot</h1>
          <p className="text-slate-500">Submit your parking space for review - it goes live once an admin approves it.</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Info */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-6">Basic Information</h2>
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Spot Name</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Downtown Premium Garage"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Address</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter full address"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. San Francisco"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="37.7749"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="-122.4194"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                />
              </div>
            </div>
            <div className="h-40 bg-slate-100 rounded-xl border border-slate-200 flex items-center justify-center">
              <span className="text-slate-400 font-medium flex items-center"><MapPin className="w-5 h-5 mr-2" /> Map preview coming soon</span>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Description (optional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Anything drivers or the reviewing admin should know"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>
        </section>

        {/* Entrance Photos */}
        <PhotoPickerSection
          title="Entrance Photos"
          description={`How drivers find their way in - gate, driveway, signage. Optional - up to ${MAX_PHOTOS}, JPEG/PNG/WEBP, 8MB each.`}
          photos={entrancePhotos}
          onPhotosChange={setEntrancePhotos}
        />

        {/* Spot Photos */}
        <PhotoPickerSection
          title="Spot Photos"
          description={`What the parking spot/location itself looks like, so drivers can visually confirm they've found the right place. Optional - up to ${MAX_PHOTOS}, JPEG/PNG/WEBP, 8MB each.`}
          photos={spotPhotos}
          onPhotosChange={setSpotPhotos}
        />

        {/* Pricing & Capacity */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-6">Pricing & Capacity</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Hourly Rate ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={pricePerHour}
                onChange={(e) => setPricePerHour(e.target.value)}
                placeholder="0.00"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Total Slots</label>
              <input
                type="number"
                min="1"
                step="1"
                value={totalSlots}
                onChange={(e) => setTotalSlots(e.target.value)}
                placeholder="1"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>
          <div className="pt-6 mt-6 border-t border-slate-100 flex items-start gap-2 text-sm text-slate-500">
            <Clock className="w-4 h-4 mt-0.5 shrink-0" />
            <span>Operating hours and scheduling can be set from the Availability Calendar once your spot is approved.</span>
          </div>
        </section>

        {/* Actions */}
        <div className="flex items-center justify-end space-x-4 pt-4">
          <Link href="/provider/spots" className="px-6 py-2.5 text-slate-600 font-medium hover:bg-slate-200 rounded-xl transition-colors">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-500/30 disabled:opacity-60 transition-all"
          >
            {submitting ? (uploadStatus ?? 'Submitting…') : 'Submit for Review'}
          </button>
        </div>
      </form>
    </div>
  );
}
