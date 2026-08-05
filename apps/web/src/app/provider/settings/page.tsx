"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Settings, User, Bell, Lock, Building, MapPin, Info, Save, Loader2, PauseCircle, PlayCircle, Key } from 'lucide-react';
import { ActiveSessionsPanel } from '@/components/ActiveSessionsPanel';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';
import { listMyFacilities, updateFacility, updateOperationalStatus, Facility } from '@/lib/facilities';

const VEHICLE_TYPES = ['MOTORCYCLE', 'SMALL_CAR', 'SEDAN', 'SUV', 'MINIBUS', 'DELIVERY'];
const VEHICLE_LABELS: Record<string, string> = {
  MOTORCYCLE: 'Motorcycle',
  SMALL_CAR: 'Small Car',
  SEDAN: 'Sedan',
  SUV: 'SUV',
  MINIBUS: 'Minibus',
  DELIVERY: 'Delivery Vehicle',
};

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'facility' | 'security'>('profile');

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="bg-gradient-to-r from-slate-900 to-emerald-900 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Settings className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Account Settings</h1>
          <p className="text-emerald-100/80 text-lg leading-relaxed">
            Manage your personal information, notification preferences, and facility details.
          </p>
        </div>
      </div>

      <div className="card-3d bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col md:flex-row">
        <div className="w-full md:w-64 bg-slate-50 dark:bg-slate-800/40 p-6 border-r border-slate-100 dark:border-slate-800">
          <nav className="space-y-2">
            <button
              onClick={() => setActiveTab('profile')}
              className={`w-full flex items-center px-4 py-3 font-semibold rounded-xl transition-colors ${
                activeTab === 'profile'
                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <User className="w-5 h-5 mr-3" />
              Profile
            </button>
            <button
              onClick={() => setActiveTab('facility')}
              className={`w-full flex items-center px-4 py-3 font-semibold rounded-xl transition-colors ${
                activeTab === 'facility'
                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Building className="w-5 h-5 mr-3" />
              Facility Setup
            </button>
            <Link
              href="/provider/notifications"
              className="w-full flex items-center px-4 py-3 text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium rounded-xl transition-colors"
            >
              <Bell className="w-5 h-5 mr-3" />
              Notifications
            </Link>
            <button
              onClick={() => setActiveTab('security')}
              className={`w-full flex items-center px-4 py-3 font-semibold rounded-xl transition-colors ${
                activeTab === 'security'
                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Lock className="w-5 h-5 mr-3" />
              Security
            </button>
          </nav>
        </div>

        <div className="flex-1 p-8">
          {activeTab === 'profile' && <ProfileSection />}
          {activeTab === 'facility' && <FacilitySection />}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <ChangePasswordSection />
              <ActiveSessionsPanel />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileSection() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setName(user?.name ?? '');
    setPhone(user?.phone ?? '');
  }, [user?.name, user?.phone]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim() || undefined });
      setMsg({ type: 'ok', text: 'Profile updated.' });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Profile Information</h2>
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex items-center space-x-6">
          <img
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name ?? 'Provider')}&background=2563EB&color=fff&size=128`}
            alt="Avatar"
            className="w-24 h-24 rounded-full border-4 border-slate-100 dark:border-slate-800 shadow-sm"
          />
          <div>
            <p className="font-bold text-slate-900 dark:text-white">{user?.name}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
          </div>
        </div>

        {msg && (
          <div className={`p-3 rounded-lg text-sm border ${msg.type === 'ok' ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'}`}>
            {msg.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+251911234567"
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Email Address (login identifier — not editable here)</label>
            <input type="email" value={user?.email ?? ''} disabled className="w-full px-4 py-2.5 bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-xl outline-none cursor-not-allowed" />
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 shadow-sm hover:shadow-lg hover:shadow-emerald-500/30 transition-all disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </div>
      </form>
    </>
  );
}

function ChangePasswordSection() {
  const { changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (newPassword.length < 8) {
      setMsg({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMsg({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setMsg({ type: 'ok', text: 'Password changed. Your other sessions/devices have been signed out.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Failed to change password' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card-3d bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center gap-3">
        <Key className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        <h3 className="font-bold text-slate-800 dark:text-white text-sm">Change Password</h3>
      </div>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {msg && (
          <div className={`text-xs p-3 rounded-lg border ${msg.type === 'ok' ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'}`}>
            {msg.text}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">New Password (min. 8 chars)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
              minLength={8}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
              minLength={8}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-lg disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
          Change Password
        </button>
      </form>
    </div>
  );
}

function FacilitySection() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [landmarks, setLandmarks] = useState('');
  const [totalCapacity, setTotalCapacity] = useState(0);
  const [reservableCapacity, setReservableCapacity] = useState(0);
  const [walkinCapacity, setWalkinCapacity] = useState(0);
  const [vehicleTypes, setVehicleTypes] = useState<string[]>([]);
  const [amenities, setAmenities] = useState({ isCovered: false, hasSecurityGuard: false, hasCctv: false, allowsOvernight: false, isAccessible: false });

  const selected = facilities.find((f) => f.id === facilityId);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await listMyFacilities();
        setFacilities(res.facilities);
        if (res.facilities.length > 0) setFacilityId(res.facilities[0].id);
      } catch (err) {
        console.error('Failed loading facilities', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selected) return;
    setName(selected.name);
    setAddress(selected.address);
    setLandmarks(selected.landmarks ?? '');
    setTotalCapacity(selected.totalCapacity);
    setReservableCapacity(selected.reservableCapacity);
    setWalkinCapacity(selected.walkinCapacity);
    setVehicleTypes(selected.acceptedVehicleTypes);
    setAmenities({
      isCovered: selected.isCovered,
      hasSecurityGuard: selected.hasSecurityGuard,
      hasCctv: selected.hasCctv,
      allowsOvernight: selected.allowsOvernight,
      isAccessible: selected.isAccessible,
    });
  }, [selected?.id]);

  async function reload() {
    const res = await listMyFacilities();
    setFacilities(res.facilities);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!facilityId) return;
    setSaving(true);
    setMsg(null);
    try {
      await updateFacility(facilityId, {
        name,
        address,
        landmarks: landmarks || undefined,
        totalCapacity,
        reservableCapacity,
        walkinCapacity,
        acceptedVehicleTypes: vehicleTypes,
        ...amenities,
      });
      setMsg({ type: 'ok', text: 'Facility updated.' });
      await reload();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Failed to update facility' });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleOperational() {
    if (!selected) return;
    setSaving(true);
    setMsg(null);
    try {
      const next = selected.operationalStatus === 'ACTIVE' ? 'CLOSED' : 'ACTIVE';
      await updateOperationalStatus(selected.id, next);
      setMsg({ type: 'ok', text: `Facility marked ${next}.` });
      await reload();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'Failed to change status' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center py-16 text-slate-400 gap-2"><Loader2 className="w-5 h-5 animate-spin" /> Loading…</div>;
  }

  if (!selected) {
    return <p className="text-sm text-slate-400">You don&apos;t have any facilities yet.</p>;
  }

  return (
    <form onSubmit={handleSave}>
      <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Facility Setup</h2>
          {facilities.length > 1 && (
            <select
              value={facilityId}
              onChange={(e) => setFacilityId(e.target.value)}
              className="border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800"
            >
              {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          )}
        </div>
        <button
          type="button"
          onClick={handleToggleOperational}
          disabled={saving}
          className={`flex items-center px-3 py-1.5 text-sm font-bold rounded-lg transition-colors border disabled:opacity-50 ${
            selected.operationalStatus === 'ACTIVE'
              ? 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 border-red-100 dark:border-red-900'
              : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border-emerald-100 dark:border-emerald-900'
          }`}
        >
          {selected.operationalStatus === 'ACTIVE' ? <PauseCircle className="w-4 h-4 mr-1.5" /> : <PlayCircle className="w-4 h-4 mr-1.5" />}
          {selected.operationalStatus === 'ACTIVE' ? 'Close Facility' : 'Reopen Facility'}
        </button>
      </div>

      {msg && (
        <div className={`mb-6 p-3 rounded-lg text-sm border ${msg.type === 'ok' ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'}`}>
          {msg.text}
        </div>
      )}

      <div className="space-y-8">
        {/* Basic Info */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 flex items-center">
            <MapPin className="w-5 h-5 mr-2 text-slate-400" /> General Details
          </h3>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Facility Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} required className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Address</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} required className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Landmarks / Entrance Instructions</label>
              <textarea rows={2} value={landmarks} onChange={(e) => setLandmarks(e.target.value)} placeholder="e.g. Blue gate next to St. Gabriel Church, ramp down to the right." className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
          </div>
        </div>

        {/* Capacity */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 flex items-center">
            <Info className="w-5 h-5 mr-2 text-slate-400" /> Capacity & Limits
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Total Capacity</label>
              <input type="number" min={1} value={totalCapacity} onChange={(e) => setTotalCapacity(Number(e.target.value))} className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-600 rounded-lg outline-none font-bold text-lg" />
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Reservable</label>
              <input type="number" min={0} value={reservableCapacity} onChange={(e) => setReservableCapacity(Number(e.target.value))} className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg outline-none font-bold text-lg text-emerald-700 dark:text-emerald-400" />
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Walk-in</label>
              <input type="number" min={0} value={walkinCapacity} onChange={(e) => setWalkinCapacity(Number(e.target.value))} className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg outline-none font-bold text-lg text-emerald-700 dark:text-emerald-400" />
            </div>
          </div>
          {reservableCapacity + walkinCapacity !== totalCapacity && (
            <p className="text-xs text-amber-600 dark:text-amber-400">Reservable + Walk-in ({reservableCapacity + walkinCapacity}) doesn&apos;t match Total ({totalCapacity}).</p>
          )}
        </div>

        {/* Amenities */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Amenities</h3>
          <div className="flex flex-wrap gap-3">
            {(Object.keys(amenities) as Array<keyof typeof amenities>).map((key) => (
              <label key={key} className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-800/40 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:border-emerald-200 dark:hover:border-emerald-800 transition-colors">
                <input
                  type="checkbox"
                  checked={amenities[key]}
                  onChange={(e) => setAmenities((prev) => ({ ...prev, [key]: e.target.checked }))}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {{ isCovered: 'Covered', hasSecurityGuard: 'Security Guard', hasCctv: 'CCTV', allowsOvernight: 'Overnight Parking', isAccessible: 'Accessible' }[key]}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Vehicle Types */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Accepted Vehicles</h3>
          <div className="flex flex-wrap gap-3">
            {VEHICLE_TYPES.map((type) => (
              <label key={type} className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-800/40 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:border-emerald-200 dark:hover:border-emerald-800 transition-colors">
                <input
                  type="checkbox"
                  checked={vehicleTypes.includes(type)}
                  onChange={(e) =>
                    setVehicleTypes((prev) => (e.target.checked ? [...prev, type] : prev.filter((t) => t !== type)))
                  }
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{VEHICLE_LABELS[type]}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="pt-4 flex justify-end border-t border-slate-100 dark:border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 shadow-sm hover:shadow-lg transition-all disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Facility Settings
          </button>
        </div>
      </div>
    </form>
  );
}
