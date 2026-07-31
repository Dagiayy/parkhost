"use client";

import { useEffect, useState } from 'react';
import {
  MapPin, Plus, Search, Filter, Settings,
  CheckCircle, XCircle, AlertTriangle, Activity,
  LayoutGrid, RefreshCw, X, ShieldCheck, Camera, Moon, Accessibility, Umbrella, Clock, Car
} from 'lucide-react';
import {
  Facility,
  listAdminFacilities,
  approveFacility,
  rejectFacility,
  createFacility,
  CreateFacilityInput,
} from '@/lib/facilities';

export default function FacilityManagement() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [viewing, setViewing] = useState<Facility | null>(null);

  // New facility form state
  const [newFacility, setNewFacility] = useState<CreateFacilityInput>({
    name: '',
    description: '',
    address: '',
    city: 'Addis Ababa',
    latitude: 9.03,
    longitude: 38.74,
    pricePerHour: 20,
    totalCapacity: 100,
    reservableCapacity: 70,
    walkinCapacity: 30,
  });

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

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createFacility(newFacility);
      setShowAddModal(false);
      await loadFacilities();
    } catch (err: any) {
      alert(err.message ?? 'Failed to create facility');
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
  const fullCount = facilities.filter((f) => f.operationalStatus === 'FULL').length;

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
            <FacilityCard key={facility.id} facility={facility} onApprove={handleApprove} onReject={handleReject} onView={() => setViewing(facility)} />
          ))}
        </div>
      )}

      {/* Create Facility Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <h2 className="text-xl font-bold text-slate-900">Add New Facility</h2>
            <form onSubmit={handleCreateSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Facility Name</label>
                <input
                  required
                  type="text"
                  className="w-full border rounded-lg p-2.5"
                  value={newFacility.name}
                  onChange={(e) => setNewFacility({ ...newFacility, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <input
                  required
                  type="text"
                  className="w-full border rounded-lg p-2.5"
                  value={newFacility.address}
                  onChange={(e) => setNewFacility({ ...newFacility, address: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    required
                    type="text"
                    className="w-full border rounded-lg p-2.5"
                    value={newFacility.city}
                    onChange={(e) => setNewFacility({ ...newFacility, city: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hourly Rate (ETB)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    className="w-full border rounded-lg p-2.5"
                    value={newFacility.pricePerHour}
                    onChange={(e) => setNewFacility({ ...newFacility, pricePerHour: parseFloat(e.target.value) })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Capacity</label>
                  <input
                    required
                    type="number"
                    className="w-full border rounded-lg p-2"
                    value={newFacility.totalCapacity}
                    onChange={(e) => setNewFacility({ ...newFacility, totalCapacity: parseInt(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Reservable</label>
                  <input
                    required
                    type="number"
                    className="w-full border rounded-lg p-2"
                    value={newFacility.reservableCapacity}
                    onChange={(e) => setNewFacility({ ...newFacility, reservableCapacity: parseInt(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Walk-in</label>
                  <input
                    required
                    type="number"
                    className="w-full border rounded-lg p-2"
                    value={newFacility.walkinCapacity}
                    onChange={(e) => setNewFacility({ ...newFacility, walkinCapacity: parseInt(e.target.value) })}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-slate-600 border rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg"
                >
                  Create Location
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewing && <FacilityDetailModal facility={viewing} onClose={() => setViewing(null)} />}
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

function FacilityDetailModal({ facility, onClose }: { facility: Facility; onClose: () => void }) {
  const totalOccupied = facility.reservableOccupied + facility.walkinOccupied;
  const amenities = [
    { label: 'Covered', active: facility.isCovered, icon: Umbrella },
    { label: 'Security Guard', active: facility.hasSecurityGuard, icon: ShieldCheck },
    { label: 'CCTV', active: facility.hasCctv, icon: Camera },
    { label: 'Overnight Parking', active: facility.allowsOvernight, icon: Moon },
    { label: 'Accessible', active: facility.isAccessible, icon: Accessibility },
  ];

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-slate-900 text-lg leading-tight">{facility.name}</h2>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5" /> {facility.address}, {facility.city}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex gap-2">
            <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase border ${
              facility.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
              facility.status === 'PENDING' ? 'bg-amber-50 text-amber-700 border-amber-200' :
              'bg-rose-50 text-rose-700 border-rose-200'
            }`}>
              {facility.status}
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase border bg-slate-50 text-slate-700 border-slate-200">
              {facility.operationalStatus}
            </span>
          </div>

          {facility.description && <p className="text-sm text-slate-600">{facility.description}</p>}
          {facility.rejectionReason && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-lg">
              <span className="font-bold">Rejection reason:</span> {facility.rejectionReason}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
              <p className="text-lg font-extrabold text-slate-900">{totalOccupied}/{facility.totalCapacity}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Total Occupancy</p>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
              <p className="text-lg font-extrabold text-slate-900">{facility.reservableOccupied}/{facility.reservableCapacity}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Reservable</p>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-3">
              <p className="text-lg font-extrabold text-slate-900">{facility.walkinOccupied}/{facility.walkinCapacity}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Walk-in</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">Price</p>
              <p className="font-semibold text-emerald-700">{facility.pricePerHour} ETB/hr</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase">Grace Period</p>
                <p className="font-semibold text-slate-800">{facility.gracePeriodMinutes} min</p>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">Operator</p>
              <p className="font-semibold text-slate-800">{facility.provider?.name ?? '—'}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase">Coordinates</p>
              <p className="font-mono text-xs text-slate-600">{facility.latitude.toFixed(4)}, {facility.longitude.toFixed(4)}</p>
            </div>
          </div>

          {facility.landmarks && (
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Landmarks</p>
              <p className="text-sm text-slate-600">{facility.landmarks}</p>
            </div>
          )}

          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">Amenities</p>
            <div className="flex flex-wrap gap-2">
              {amenities.map((a) => (
                <span
                  key={a.label}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    a.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-400 border-slate-200'
                  }`}
                >
                  <a.icon className="w-3.5 h-3.5" /> {a.label}
                </span>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
              <Car className="w-3.5 h-3.5" /> Accepted Vehicle Types
            </p>
            <div className="flex flex-wrap gap-2">
              {facility.acceptedVehicleTypes.map((v) => (
                <span key={v} className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {v.replace('_', ' ')}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
