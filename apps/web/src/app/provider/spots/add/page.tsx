"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, ArrowLeft, AlertCircle, Clock, LogIn, LogOut, ShieldCheck, DollarSign, Settings } from 'lucide-react';
import Link from 'next/link';
import { ApiError } from '@/lib/api';
import { createFacility, uploadEntrancePhoto, uploadFacilityPhoto, OperationalStatus } from '@/lib/facilities';
import { createPriceChangeRequest } from '@/lib/pricing';
import { LocationPickerMap } from '@/components/LocationPickerMap';
import { PhotoPickerSection, StagedPhoto, MAX_PHOTOS } from '@/components/PhotoPickerSection';
import {
  OPERATIONAL_STATUSES,
  DayKey,
  DayConfig,
  defaultOperatingHours,
  buildOperatingHoursPayload,
  isValidLatLng,
  FieldLabel,
  inputClass,
  OperatingHoursEditor,
  VehicleTypeCheckboxes,
} from '@/components/FacilityFormFields';

export default function AddSpot() {
  const router = useRouter();

  // Basic Information
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [description, setDescription] = useState('');
  const [entrancePhotos, setEntrancePhotos] = useState<StagedPhoto[]>([]);
  const [spotPhotos, setSpotPhotos] = useState<StagedPhoto[]>([]);

  // Capacity Configuration
  const [totalSlots, setTotalSlots] = useState('');
  const [reservableCapacity, setReservableCapacity] = useState('');

  // Operating Details
  const [operatingHours, setOperatingHours] = useState<Record<DayKey, DayConfig>>(defaultOperatingHours);
  const [vehicleTypes, setVehicleTypes] = useState<string[]>(['SMALL_CAR', 'SEDAN', 'SUV']);

  // Entrance & Access Information
  const [entranceLat, setEntranceLat] = useState('');
  const [entranceLng, setEntranceLng] = useState('');
  const [exitLat, setExitLat] = useState('');
  const [exitLng, setExitLng] = useState('');
  const [landmarks, setLandmarks] = useState('');
  const [writtenInstructions, setWrittenInstructions] = useState('');

  // Facility Rules & Security
  const [hasSecurityGuard, setHasSecurityGuard] = useState(false);
  const [hasCctv, setHasCctv] = useState(false);
  const [otherSecurity, setOtherSecurity] = useState('');
  const [rules, setRules] = useState('');

  // Status
  const [operationalStatus, setOperationalStatus] = useState<OperationalStatus>('ACTIVE');

  // Pricing
  const [pricePerHour, setPricePerHour] = useState('');
  const [dailyRate, setDailyRate] = useState('');
  const [overnightRate, setOvernightRate] = useState('');
  const [cancellationFee, setCancellationFee] = useState('');
  const [overstayChargePerHour, setOverstayChargePerHour] = useState('');
  const [minBookingMinutes, setMinBookingMinutes] = useState('');
  const [maxBookingMinutes, setMaxBookingMinutes] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  function updateDay(day: DayKey, patch: Partial<DayConfig>) {
    setOperatingHours((prev) => ({ ...prev, [day]: { ...prev[day], ...patch } }));
  }

  // Shape convention: { entrance?: {lat,lng}, exit?: {lat,lng}, instructions?: string } -
  // entranceLocations has no fixed schema server-side (z.record(z.unknown())), so this is
  // the form's own convention; the admin detail page renders it as raw JSON.
  function buildEntranceLocationsPayload(): Record<string, unknown> | undefined {
    const entrance = entranceLat.trim() && entranceLng.trim() ? { lat: Number(entranceLat), lng: Number(entranceLng) } : undefined;
    const exit = exitLat.trim() && exitLng.trim() ? { lat: Number(exitLat), lng: Number(exitLng) } : undefined;
    const instructions = writtenInstructions.trim() || undefined;
    if (!entrance && !exit && !instructions) return undefined;
    return { ...(entrance && { entrance }), ...(exit && { exit }), ...(instructions && { instructions }) };
  }

  function buildSecurityInfoPayload(): Record<string, unknown> | undefined {
    const other = otherSecurity.trim();
    return other ? { other } : undefined;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const lat = Number(latitude);
    const lng = Number(longitude);
    const price = Number(pricePerHour);
    const total = Number(totalSlots);
    const reservable = Number(reservableCapacity);

    if (!title.trim() || !address.trim() || !city.trim()) {
      setError('Spot name, address, and city are required.');
      return;
    }
    if (!isValidLatLng(latitude, longitude)) {
      setError('Latitude and longitude must be valid coordinates.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError('Hourly rate must be a positive number.');
      return;
    }
    if (!Number.isInteger(total) || total <= 0) {
      setError('Total capacity must be a positive whole number.');
      return;
    }
    if (!Number.isInteger(reservable) || reservable < 0) {
      setError('Reservable capacity must be a non-negative whole number.');
      return;
    }
    if (reservable > total) {
      setError('Reservable capacity cannot exceed total capacity.');
      return;
    }
    const walkin = total - reservable;

    if ((entranceLat.trim() || entranceLng.trim()) && !isValidLatLng(entranceLat || '0', entranceLng || '0')) {
      setError('Entrance location needs both a valid latitude and longitude.');
      return;
    }
    if ((exitLat.trim() || exitLng.trim()) && !isValidLatLng(exitLat || '0', exitLng || '0')) {
      setError('Exit location needs both a valid latitude and longitude.');
      return;
    }

    const dailyNum = dailyRate.trim() ? Number(dailyRate) : undefined;
    const overnightNum = overnightRate.trim() ? Number(overnightRate) : undefined;
    const cancellationNum = cancellationFee.trim() ? Number(cancellationFee) : undefined;
    const overstayNum = overstayChargePerHour.trim() ? Number(overstayChargePerHour) : undefined;
    const minNum = minBookingMinutes.trim() ? Number(minBookingMinutes) : undefined;
    const maxNum = maxBookingMinutes.trim() ? Number(maxBookingMinutes) : undefined;

    if (dailyNum !== undefined && (!Number.isFinite(dailyNum) || dailyNum <= 0)) {
      setError('Daily rate must be a positive number.');
      return;
    }
    if (overnightNum !== undefined && (!Number.isFinite(overnightNum) || overnightNum <= 0)) {
      setError('Overnight rate must be a positive number.');
      return;
    }
    if (cancellationNum !== undefined && (!Number.isFinite(cancellationNum) || cancellationNum < 0)) {
      setError('Cancellation fee cannot be negative.');
      return;
    }
    if (overstayNum !== undefined && (!Number.isFinite(overstayNum) || overstayNum < 0)) {
      setError('Overstay charge cannot be negative.');
      return;
    }
    if (minNum !== undefined && (!Number.isInteger(minNum) || minNum <= 0)) {
      setError('Minimum booking duration must be a positive whole number of minutes.');
      return;
    }
    if (maxNum !== undefined && (!Number.isInteger(maxNum) || maxNum <= 0)) {
      setError('Maximum booking duration must be a positive whole number of minutes.');
      return;
    }
    if (minNum !== undefined && maxNum !== undefined && maxNum < minNum) {
      setError('Maximum booking duration must be greater than or equal to the minimum.');
      return;
    }
    const hasExtendedPricing =
      dailyNum !== undefined || overnightNum !== undefined || cancellationNum !== undefined || overstayNum !== undefined || minNum !== undefined || maxNum !== undefined;

    setSubmitting(true);
    try {
      const { facility } = await createFacility({
        name: title.trim(),
        description: description.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        latitude: lat,
        longitude: lng,
        pricePerHour: price,
        totalCapacity: total,
        reservableCapacity: reservable,
        walkinCapacity: walkin,
        landmarks: landmarks.trim() || undefined,
        rules: rules.trim() || undefined,
        acceptedVehicleTypes: vehicleTypes,
        hasSecurityGuard,
        hasCctv,
        operationalStatus,
        operatingHours: buildOperatingHoursPayload(operatingHours),
        entranceLocations: buildEntranceLocationsPayload(),
        securityInfo: buildSecurityInfoPayload(),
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

      // Extended pricing (daily/overnight/cancellation/overstay/duration limits) can never
      // be written directly by a COMPANY_ADMIN (CLAUDE.md Rule #4) - it always goes through
      // a price-change request for admin/finance approval, same as any later pricing edit.
      if (hasExtendedPricing) {
        setUploadStatus('Submitting pricing details for approval…');
        try {
          await createPriceChangeRequest(
            facility.id,
            {
              hourlyRate: price,
              overstayChargePerHour: overstayNum ?? 0,
              dailyRate: dailyNum,
              overnightRate: overnightNum,
              cancellationFee: cancellationNum,
              minBookingMinutes: minNum,
              maxBookingMinutes: maxNum,
            },
            'Initial pricing submitted with facility creation',
          );
        } catch {
          setError("Spot created, but the extended pricing request failed to submit. You can request it again from the Pricing page.");
          setSubmitting(false);
          setUploadStatus(null);
          return;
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
        {/* 1. Basic Info */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-6">Basic Information</h2>
          <div className="space-y-5">
            <div>
              <FieldLabel required>Spot Name</FieldLabel>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Piazza Central Garage"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel required>Address</FieldLabel>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter full address"
                  className={`pl-10 ${inputClass}`}
                />
              </div>
            </div>
            <div>
              <FieldLabel required>City / Neighbourhood</FieldLabel>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Addis Ababa, Bole"
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel required>Latitude</FieldLabel>
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="9.0300"
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel required>Longitude</FieldLabel>
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="38.7400"
                  className={inputClass}
                />
              </div>
            </div>

            <LocationPickerMap
              latitude={latitude}
              longitude={longitude}
              onChange={(lat, lng) => {
                setLatitude(String(lat));
                setLongitude(String(lng));
              }}
            />
            <div>
              <FieldLabel>Description (optional)</FieldLabel>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Anything drivers or the reviewing admin should know"
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* Photos */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8 space-y-6">
          <PhotoPickerSection
            title="Entrance Photos"
            description={`How drivers find their way in - gate, driveway, signage. Optional - up to ${MAX_PHOTOS}, JPEG/PNG/WEBP, 8MB each.`}
            photos={entrancePhotos}
            onPhotosChange={setEntrancePhotos}
          />
          <PhotoPickerSection
            title="Spot Photos"
            description={`What the parking spot/location itself looks like, so drivers can visually confirm they've found the right place. Optional - up to ${MAX_PHOTOS}, JPEG/PNG/WEBP, 8MB each.`}
            photos={spotPhotos}
            onPhotosChange={setSpotPhotos}
          />
        </section>

        {/* 2. Capacity Configuration */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-2">Capacity Configuration</h2>
          <p className="text-sm text-slate-500 mb-6">Reservable and walk-in capacity are always tracked separately - reserved spaces are never sold to walk-ins.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel required>Total Capacity</FieldLabel>
              <input
                type="number"
                min="1"
                step="1"
                value={totalSlots}
                onChange={(e) => setTotalSlots(e.target.value)}
                placeholder="20"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel required>Reservable Capacity</FieldLabel>
              <input
                type="number"
                min="0"
                step="1"
                value={reservableCapacity}
                onChange={(e) => setReservableCapacity(e.target.value)}
                placeholder="Spaces protected for app bookings"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Walk-in Capacity</FieldLabel>
              <input
                type="text"
                readOnly
                value={
                  totalSlots.trim() && reservableCapacity.trim() && Number.isFinite(Number(totalSlots)) && Number.isFinite(Number(reservableCapacity))
                    ? String(Number(totalSlots) - Number(reservableCapacity))
                    : '—'
                }
                className={`${inputClass} bg-slate-100 text-slate-500 cursor-not-allowed`}
              />
            </div>
          </div>
        </section>

        {/* 3. Operating Details */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2"><Clock className="w-5 h-5" /> Operating Details</h2>
          <p className="text-sm text-slate-500 mb-6">Set daily opening/closing times and which vehicle types this spot accepts.</p>

          <div className="mb-6">
            <OperatingHoursEditor value={operatingHours} onChange={updateDay} />
          </div>

          <FieldLabel>Accepted Vehicle Types</FieldLabel>
          <VehicleTypeCheckboxes value={vehicleTypes} onChange={setVehicleTypes} />
        </section>

        {/* 4. Entrance & Access Information */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2"><LogIn className="w-5 h-5" /> Entrance & Access</h2>
          <p className="text-sm text-slate-500 mb-6">Landmark-based directions matter as much as GPS in Addis Ababa - fill in whatever helps a driver actually find the gate.</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-5">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><LogIn className="w-3.5 h-3.5" /> Entrance Location</p>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" step="any" value={entranceLat} onChange={(e) => setEntranceLat(e.target.value)} placeholder="Latitude" className={inputClass} />
                <input type="number" step="any" value={entranceLng} onChange={(e) => setEntranceLng(e.target.value)} placeholder="Longitude" className={inputClass} />
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><LogOut className="w-3.5 h-3.5" /> Exit Location</p>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" step="any" value={exitLat} onChange={(e) => setExitLat(e.target.value)} placeholder="Latitude" className={inputClass} />
                <input type="number" step="any" value={exitLng} onChange={(e) => setExitLng(e.target.value)} placeholder="Longitude" className={inputClass} />
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <FieldLabel>Nearby Landmarks</FieldLabel>
              <textarea
                value={landmarks}
                onChange={(e) => setLandmarks(e.target.value)}
                rows={2}
                placeholder="e.g. Next to Piazza Church, opposite the blue Total gas station"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Written Entrance Instructions</FieldLabel>
              <textarea
                value={writtenInstructions}
                onChange={(e) => setWrittenInstructions(e.target.value)}
                rows={2}
                placeholder="e.g. Turn into the alley past the church, gate is on the left after 50m"
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* 5. Facility Rules & Security */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2"><ShieldCheck className="w-5 h-5" /> Rules & Security</h2>
          <div className="flex flex-wrap gap-3 mb-5">
            <label className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-slate-100">
              <input type="checkbox" checked={hasSecurityGuard} onChange={(e) => setHasSecurityGuard(e.target.checked)} className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
              Security guard
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-slate-100">
              <input type="checkbox" checked={hasCctv} onChange={(e) => setHasCctv(e.target.checked)} className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
              CCTV surveillance
            </label>
          </div>
          <div className="mb-5">
            <FieldLabel>Other Security Features (optional)</FieldLabel>
            <input
              type="text"
              value={otherSecurity}
              onChange={(e) => setOtherSecurity(e.target.value)}
              placeholder="e.g. Gated compound, private patrol"
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel>Facility Rules (optional)</FieldLabel>
            <textarea
              value={rules}
              onChange={(e) => setRules(e.target.value)}
              rows={3}
              placeholder="Parking restrictions, max height limitations, overnight parking policy, other rules"
              className={inputClass}
            />
          </div>
        </section>

        {/* 6. Status */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2"><Settings className="w-5 h-5" /> Status</h2>
          <p className="text-sm text-slate-500 mb-4">
            New spots always start in <span className="font-semibold">Pending Approval</span> until an admin reviews them - the status below only sets the day-to-day
            operational state (open/full/closed/maintenance) once approved.
          </p>
          <div className="max-w-xs">
            <FieldLabel>Initial Operational Status</FieldLabel>
            <select
              value={operationalStatus}
              onChange={(e) => setOperationalStatus(e.target.value as OperationalStatus)}
              className={inputClass}
            >
              {OPERATIONAL_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        </section>

        {/* 7. Pricing */}
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2"><DollarSign className="w-5 h-5" /> Pricing</h2>
          <p className="text-sm text-slate-500 mb-6">
            The hourly rate is set immediately. Daily/overnight rates, fees, and duration limits are optional and go to an admin for approval before they take effect
            (CLAUDE.md Rule #4) - leave any of them blank to decide later from the Pricing page.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <FieldLabel required>Hourly Rate (ETB)</FieldLabel>
              <input
                type="number"
                step="0.01"
                min="0"
                value={pricePerHour}
                onChange={(e) => setPricePerHour(e.target.value)}
                placeholder="0.00"
                className={inputClass}
              />
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-400 uppercase mb-4">Optional - submitted for approval</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <FieldLabel>Daily Rate (ETB)</FieldLabel>
                <input type="number" step="0.01" min="0" value={dailyRate} onChange={(e) => setDailyRate(e.target.value)} placeholder="Falls back to hourly" className={inputClass} />
              </div>
              <div>
                <FieldLabel>Overnight Rate (ETB)</FieldLabel>
                <input type="number" step="0.01" min="0" value={overnightRate} onChange={(e) => setOvernightRate(e.target.value)} placeholder="Falls back to hourly" className={inputClass} />
              </div>
              <div>
                <FieldLabel>Cancellation Fee (ETB)</FieldLabel>
                <input type="number" step="0.01" min="0" value={cancellationFee} onChange={(e) => setCancellationFee(e.target.value)} placeholder="0.00" className={inputClass} />
              </div>
              <div>
                <FieldLabel>Overstay Charge (ETB/hour)</FieldLabel>
                <input type="number" step="0.01" min="0" value={overstayChargePerHour} onChange={(e) => setOverstayChargePerHour(e.target.value)} placeholder="0.00" className={inputClass} />
              </div>
              <div>
                <FieldLabel>Minimum Booking Duration (minutes)</FieldLabel>
                <input type="number" step="1" min="1" value={minBookingMinutes} onChange={(e) => setMinBookingMinutes(e.target.value)} placeholder="30" className={inputClass} />
              </div>
              <div>
                <FieldLabel>Maximum Booking Duration (minutes)</FieldLabel>
                <input type="number" step="1" min="1" value={maxBookingMinutes} onChange={(e) => setMaxBookingMinutes(e.target.value)} placeholder="10080" className={inputClass} />
              </div>
            </div>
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
