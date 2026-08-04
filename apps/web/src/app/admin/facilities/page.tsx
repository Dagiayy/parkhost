"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  MapPin, Plus, Search, Filter, Settings,
  CheckCircle, XCircle, AlertTriangle, Activity,
  LayoutGrid, RefreshCw, LogIn, LogOut, ShieldCheck, DollarSign, Clock, X,
} from 'lucide-react';
import {
  Facility,
  listAdminFacilities,
  approveFacility,
  rejectFacility,
  createFacility,
  uploadEntrancePhoto,
  uploadFacilityPhoto,
  OperationalStatus,
} from '@/lib/facilities';
import { listCompanies, Company } from '@/lib/companies';
import { upsertFacilityPricing, createPriceChangeRequest } from '@/lib/pricing';
import { ApiError } from '@/lib/api';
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

export default function FacilityManagement() {
  const router = useRouter();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);

  const loadFacilities = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAdminFacilities();
      setFacilities(res.facilities);
    } catch (err: any) {
      setError(err.message ?? 'Failed to load facilities');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFacilities();
  }, []);

  const handleApprove = async (id: string) => {
    try {
      await approveFacility(id);
      await loadFacilities();
    } catch (err: any) {
      alert(err.message ?? 'Approval failed');
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Enter rejection reason:');
    if (!reason) return;
    try {
      await rejectFacility(id, reason);
      await loadFacilities();
    } catch (err: any) {
      alert(err.message ?? 'Rejection failed');
    }
  };

  const filtered = facilities.filter((f) => {
    const matchesSearch =
      f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.city.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || f.status === statusFilter || f.operationalStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalSpaces = facilities.reduce((sum, f) => sum + f.totalCapacity, 0);
  const totalOccupied = facilities.reduce((sum, f) => sum + f.reservableOccupied + f.walkinOccupied, 0);
  const pendingCount = facilities.filter((f) => f.status === 'PENDING').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Facility Management</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage parking locations, capacity pools, and admin approvals.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadFacilities}
            className="flex items-center gap-2 border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium text-sm px-3 py-2 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add New Location
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Facilities" value={facilities.length.toString()} icon={MapPin} color="text-indigo-500" bg="bg-indigo-50" />
        <KpiCard title="Total Spaces" value={totalSpaces.toLocaleString()} icon={LayoutGrid} color="text-blue-500" bg="bg-blue-50" />
        <KpiCard title="Occupied Spaces" value={totalOccupied.toLocaleString()} icon={Activity} color="text-emerald-500" bg="bg-emerald-50" />
        <KpiCard title="Pending Approvals" value={pendingCount.toString()} icon={AlertTriangle} color="text-amber-500" bg="bg-amber-50" />
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by facility name, address, or city..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium"
            >
              <option value="">All Statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending Approval</option>
              <option value="REJECTED">Rejected</option>
              <option value="FULL">Full</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      {/* Facilities Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 text-sm font-medium">Loading facilities...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          No facilities found matching your criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((facility) => (
            <FacilityCard key={facility.id} facility={facility} onApprove={handleApprove} onReject={handleReject} onView={() => router.push(`/admin/facilities/${facility.id}`)} />
          ))}
        </div>
      )}

      {showAddModal && (
        <AddFacilityModal
          onClose={() => setShowAddModal(false)}
          onCreated={async () => {
            setShowAddModal(false);
            await loadFacilities();
          }}
        />
      )}
    </div>
  );
}

function AddFacilityModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  // Assignment
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState('');
  const [companiesError, setCompaniesError] = useState<string | null>(null);

  // Basic Information
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Addis Ababa');
  const [latitude, setLatitude] = useState('9.03');
  const [longitude, setLongitude] = useState('38.74');
  const [entrancePhotos, setEntrancePhotos] = useState<StagedPhoto[]>([]);
  const [spotPhotos, setSpotPhotos] = useState<StagedPhoto[]>([]);

  // Capacity Configuration
  const [totalCapacity, setTotalCapacity] = useState('100');
  const [reservableCapacity, setReservableCapacity] = useState('70');

  // Operating Details
  const [operatingHours, setOperatingHours] = useState<Record<DayKey, DayConfig>>(defaultOperatingHours);
  const [vehicleTypes, setVehicleTypes] = useState<string[]>(['SMALL_CAR', 'SEDAN', 'SUV']);

  // Entrance & Access
  const [entranceLat, setEntranceLat] = useState('');
  const [entranceLng, setEntranceLng] = useState('');
  const [exitLat, setExitLat] = useState('');
  const [exitLng, setExitLng] = useState('');
  const [landmarks, setLandmarks] = useState('');
  const [writtenInstructions, setWrittenInstructions] = useState('');

  // Rules & Security
  const [hasSecurityGuard, setHasSecurityGuard] = useState(false);
  const [hasCctv, setHasCctv] = useState(false);
  const [otherSecurity, setOtherSecurity] = useState('');
  const [rules, setRules] = useState('');

  // Status
  const [operationalStatus, setOperationalStatus] = useState<OperationalStatus>('ACTIVE');

  // Pricing
  const [pricePerHour, setPricePerHour] = useState('20');
  const [dailyRate, setDailyRate] = useState('');
  const [overnightRate, setOvernightRate] = useState('');
  const [cancellationFee, setCancellationFee] = useState('');
  const [overstayChargePerHour, setOverstayChargePerHour] = useState('');
  const [minBookingMinutes, setMinBookingMinutes] = useState('');
  const [maxBookingMinutes, setMaxBookingMinutes] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    listCompanies()
      .then((res) => setCompanies(res.companies))
      .catch((err: any) => setCompaniesError(err.message ?? 'Failed to load operators'));
  }, []);

  function updateDay(day: DayKey, patch: Partial<DayConfig>) {
    setOperatingHours((prev) => ({ ...prev, [day]: { ...prev[day], ...patch } }));
  }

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
    const total = Number(totalCapacity);
    const reservable = Number(reservableCapacity);

    if (!name.trim() || !address.trim() || !city.trim()) {
      setError('Facility name, address, and city are required.');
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
        companyId: companyId || undefined,
        name: name.trim(),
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

      const failed: string[] = [];
      const totalPhotos = entrancePhotos.length + spotPhotos.length;
      let uploaded = 0;
      for (const photo of entrancePhotos) {
        uploaded++;
        setStatus(`Uploading photo ${uploaded} of ${totalPhotos}…`);
        try {
          await uploadEntrancePhoto(facility.id, photo.file);
        } catch {
          failed.push(photo.file.name);
        }
      }
      for (const photo of spotPhotos) {
        uploaded++;
        setStatus(`Uploading photo ${uploaded} of ${totalPhotos}…`);
        try {
          await uploadFacilityPhoto(facility.id, photo.file);
        } catch {
          failed.push(photo.file.name);
        }
      }

      if (hasExtendedPricing) {
        setStatus('Setting pricing…');
        const pricingInput = {
          hourlyRate: price,
          overstayChargePerHour: overstayNum ?? 0,
          dailyRate: dailyNum,
          overnightRate: overnightNum,
          cancellationFee: cancellationNum,
          minBookingMinutes: minNum,
          maxBookingMinutes: maxNum,
        };
        try {
          // An admin with CAN_CHANGE_PRICES (SUPER_ADMIN/FINANCE_ADMIN) can set pricing
          // directly - no self-approval needed. Any other admin role reaching this modal
          // falls back to the same price-change-request flow the provider form uses.
          await upsertFacilityPricing(facility.id, pricingInput);
        } catch (pricingErr) {
          if (pricingErr instanceof ApiError && pricingErr.status === 403) {
            try {
              await createPriceChangeRequest(facility.id, pricingInput, 'Initial pricing submitted with facility creation');
            } catch {
              setError('Facility created, but the pricing request failed to submit. You can set it from the facility detail page.');
              setSubmitting(false);
              setStatus(null);
              return;
            }
          } else {
            setError('Facility created, but pricing failed to save. You can set it from the facility detail page.');
            setSubmitting(false);
            setStatus(null);
            return;
          }
        }
      }

      if (failed.length > 0) {
        setError(`Facility created, but ${failed.length} photo(s) failed to upload: ${failed.join(', ')}. You can retry from the facility detail page.`);
        setSubmitting(false);
        setStatus(null);
        return;
      }

      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create facility');
      setSubmitting(false);
      setStatus(null);
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <h2 className="text-xl font-bold text-slate-900">Add New Facility</h2>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form id="add-facility-form" onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-7 text-sm">
          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3">
              <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Assignment */}
          <div>
            <FieldLabel required>Assigned Operator</FieldLabel>
            {companiesError ? (
              <p className="text-xs text-rose-600">{companiesError}</p>
            ) : (
              <select required value={companyId} onChange={(e) => setCompanyId(e.target.value)} className={inputClass}>
                <option value="" disabled>Select a registered operator…</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.status})</option>
                ))}
              </select>
            )}
          </div>

          {/* Basic Information */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">Basic Information</h3>
            <div className="space-y-4">
              <div>
                <FieldLabel required>Facility Name</FieldLabel>
                <input required type="text" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <FieldLabel required>Address</FieldLabel>
                <input required type="text" className={inputClass} value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <FieldLabel required>City</FieldLabel>
                  <input required type="text" className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <FieldLabel required>Latitude</FieldLabel>
                  <input required type="number" step="any" className={inputClass} value={latitude} onChange={(e) => setLatitude(e.target.value)} />
                </div>
                <div>
                  <FieldLabel required>Longitude</FieldLabel>
                  <input required type="number" step="any" className={inputClass} value={longitude} onChange={(e) => setLongitude(e.target.value)} />
                </div>
              </div>
              <div>
                <FieldLabel>Description (optional)</FieldLabel>
                <textarea rows={2} className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
            </div>
          </div>

          {/* Photos */}
          <div className="space-y-5">
            <PhotoPickerSection
              title="Entrance Photos"
              description={`How drivers find their way in. Optional - up to ${MAX_PHOTOS}.`}
              photos={entrancePhotos}
              onPhotosChange={setEntrancePhotos}
            />
            <PhotoPickerSection
              title="Spot Photos"
              description={`What the location itself looks like. Optional - up to ${MAX_PHOTOS}.`}
              photos={spotPhotos}
              onPhotosChange={setSpotPhotos}
            />
          </div>

          {/* Capacity */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-1">Capacity Configuration</h3>
            <p className="text-xs text-slate-500 mb-3">Reservable and walk-in capacity are tracked separately.</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <FieldLabel required>Total Capacity</FieldLabel>
                <input required type="number" min="1" step="1" className={inputClass} value={totalCapacity} onChange={(e) => setTotalCapacity(e.target.value)} />
              </div>
              <div>
                <FieldLabel required>Reservable</FieldLabel>
                <input required type="number" min="0" step="1" className={inputClass} value={reservableCapacity} onChange={(e) => setReservableCapacity(e.target.value)} />
              </div>
              <div>
                <FieldLabel>Walk-in</FieldLabel>
                <input
                  type="text"
                  readOnly
                  className={`${inputClass} bg-slate-100 text-slate-500 cursor-not-allowed`}
                  value={
                    totalCapacity.trim() && reservableCapacity.trim() && Number.isFinite(Number(totalCapacity)) && Number.isFinite(Number(reservableCapacity))
                      ? String(Number(totalCapacity) - Number(reservableCapacity))
                      : '—'
                  }
                />
              </div>
            </div>
          </div>

          {/* Operating Details */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><Clock className="w-4 h-4" /> Operating Details</h3>
            <div className="mb-4">
              <OperatingHoursEditor value={operatingHours} onChange={updateDay} />
            </div>
            <FieldLabel>Accepted Vehicle Types</FieldLabel>
            <VehicleTypeCheckboxes value={vehicleTypes} onChange={setVehicleTypes} />
          </div>

          {/* Entrance & Access */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><LogIn className="w-4 h-4" /> Entrance & Access</h3>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><LogIn className="w-3.5 h-3.5" /> Entrance</p>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="any" value={entranceLat} onChange={(e) => setEntranceLat(e.target.value)} placeholder="Lat" className={inputClass} />
                  <input type="number" step="any" value={entranceLng} onChange={(e) => setEntranceLng(e.target.value)} placeholder="Lng" className={inputClass} />
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase mb-2 flex items-center gap-1"><LogOut className="w-3.5 h-3.5" /> Exit</p>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="any" value={exitLat} onChange={(e) => setExitLat(e.target.value)} placeholder="Lat" className={inputClass} />
                  <input type="number" step="any" value={exitLng} onChange={(e) => setExitLng(e.target.value)} placeholder="Lng" className={inputClass} />
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <FieldLabel>Nearby Landmarks</FieldLabel>
                <textarea rows={2} className={inputClass} value={landmarks} onChange={(e) => setLandmarks(e.target.value)} />
              </div>
              <div>
                <FieldLabel>Written Entrance Instructions</FieldLabel>
                <textarea rows={2} className={inputClass} value={writtenInstructions} onChange={(e) => setWrittenInstructions(e.target.value)} />
              </div>
            </div>
          </div>

          {/* Rules & Security */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Rules & Security</h3>
            <div className="flex flex-wrap gap-3 mb-4">
              <label className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-slate-100">
                <input type="checkbox" checked={hasSecurityGuard} onChange={(e) => setHasSecurityGuard(e.target.checked)} className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                Security guard
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-slate-100">
                <input type="checkbox" checked={hasCctv} onChange={(e) => setHasCctv(e.target.checked)} className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                CCTV surveillance
              </label>
            </div>
            <div className="mb-4">
              <FieldLabel>Other Security Features (optional)</FieldLabel>
              <input type="text" className={inputClass} value={otherSecurity} onChange={(e) => setOtherSecurity(e.target.value)} />
            </div>
            <div>
              <FieldLabel>Facility Rules (optional)</FieldLabel>
              <textarea rows={2} className={inputClass} value={rules} onChange={(e) => setRules(e.target.value)} placeholder="Restrictions, height limits, overnight policy, other rules" />
            </div>
          </div>

          {/* Status */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><Settings className="w-4 h-4" /> Status</h3>
            <p className="text-xs text-slate-500 mb-3">New facilities always start Pending Approval - this only sets the operational state once approved.</p>
            <select value={operationalStatus} onChange={(e) => setOperationalStatus(e.target.value as OperationalStatus)} className={inputClass}>
              {OPERATIONAL_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          {/* Pricing */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><DollarSign className="w-4 h-4" /> Pricing</h3>
            <div className="mb-4">
              <FieldLabel required>Hourly Rate (ETB)</FieldLabel>
              <input required type="number" step="0.01" min="0" className={inputClass} value={pricePerHour} onChange={(e) => setPricePerHour(e.target.value)} />
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase mb-3">Optional</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Daily Rate (ETB)</FieldLabel>
                <input type="number" step="0.01" min="0" className={inputClass} value={dailyRate} onChange={(e) => setDailyRate(e.target.value)} placeholder="Falls back to hourly" />
              </div>
              <div>
                <FieldLabel>Overnight Rate (ETB)</FieldLabel>
                <input type="number" step="0.01" min="0" className={inputClass} value={overnightRate} onChange={(e) => setOvernightRate(e.target.value)} placeholder="Falls back to hourly" />
              </div>
              <div>
                <FieldLabel>Cancellation Fee (ETB)</FieldLabel>
                <input type="number" step="0.01" min="0" className={inputClass} value={cancellationFee} onChange={(e) => setCancellationFee(e.target.value)} />
              </div>
              <div>
                <FieldLabel>Overstay Charge (ETB/hr)</FieldLabel>
                <input type="number" step="0.01" min="0" className={inputClass} value={overstayChargePerHour} onChange={(e) => setOverstayChargePerHour(e.target.value)} />
              </div>
              <div>
                <FieldLabel>Min Booking (minutes)</FieldLabel>
                <input type="number" step="1" min="1" className={inputClass} value={minBookingMinutes} onChange={(e) => setMinBookingMinutes(e.target.value)} placeholder="30" />
              </div>
              <div>
                <FieldLabel>Max Booking (minutes)</FieldLabel>
                <input type="number" step="1" min="1" className={inputClass} value={maxBookingMinutes} onChange={(e) => setMaxBookingMinutes(e.target.value)} placeholder="10080" />
              </div>
            </div>
          </div>
        </form>

        <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-100 shrink-0">
          <button type="button" onClick={onClose} className="px-4 py-2 text-slate-600 border rounded-lg hover:bg-slate-50">
            Cancel
          </button>
          <button
            type="submit"
            form="add-facility-form"
            disabled={submitting}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg disabled:opacity-60"
          >
            {submitting ? (status ?? 'Creating…') : 'Create Location'}
          </button>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, icon: Icon, color, bg }: { title: string; value: string; icon: React.ElementType; color: string; bg: string }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 flex items-center gap-4 hover:border-slate-300 transition-colors">
      <div className={`p-3 rounded-xl ${bg} ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-2xl font-extrabold text-slate-900 tracking-tight">{value}</p>
        <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider">{title}</h3>
      </div>
    </div>
  );
}

function FacilityCard({ facility, onApprove, onReject, onView }: { facility: Facility; onApprove: (id: string) => void; onReject: (id: string) => void; onView: () => void }) {
  const totalOccupied = facility.reservableOccupied + facility.walkinOccupied;
  const occPct = Math.round((totalOccupied / (facility.totalCapacity || 1)) * 100);

  return (
    <div onClick={onView} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 hover:border-emerald-200 transition-all cursor-pointer">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-bold text-slate-900 text-lg leading-tight">{facility.name}</h3>
          <p className="text-slate-500 text-xs mt-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {facility.address}, {facility.city}
          </p>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-bold tracking-wide uppercase ${
            facility.status === 'APPROVED'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : facility.status === 'PENDING'
              ? 'bg-amber-50 text-amber-700 border border-amber-200'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}
        >
          {facility.status}
        </span>
      </div>

      <div className="space-y-1.5 pt-2">
        <div className="flex justify-between text-xs font-medium text-slate-600">
          <span>Occupancy</span>
          <span className="font-bold text-slate-900">{totalOccupied} / {facility.totalCapacity} ({occPct}%)</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              occPct > 90 ? 'bg-rose-500' : occPct > 70 ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.min(occPct, 100)}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-100">
        <div>
          <span className="text-slate-500 block">Reservable:</span>
          <span className="font-bold text-slate-800">{facility.reservableOccupied} / {facility.reservableCapacity}</span>
        </div>
        <div>
          <span className="text-slate-500 block">Walk-in:</span>
          <span className="font-bold text-slate-800">{facility.walkinOccupied} / {facility.walkinCapacity}</span>
        </div>
      </div>

      <div className="flex justify-between items-center text-xs pt-1">
        <span className="font-bold text-emerald-700 text-sm">{facility.pricePerHour} ETB / hr</span>
        <span className="text-slate-400">{facility.provider?.name ?? 'Provider'}</span>
      </div>

      {facility.status === 'PENDING' && (
        <div className="flex gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={(e) => { e.stopPropagation(); onApprove(facility.id); }}
            className="flex-1 flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-2 rounded-lg transition-colors"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            Approve
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onReject(facility.id); }}
            className="flex-1 flex items-center justify-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs py-2 rounded-lg transition-colors border border-rose-200"
          >
            <XCircle className="w-3.5 h-3.5" />
            Reject
          </button>
        </div>
      )}
    </div>
  );
}
