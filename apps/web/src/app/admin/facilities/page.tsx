"use client";

import { useState } from 'react';
import { 
  MapPin, Plus, Search, Filter, Settings, 
  CheckCircle, XCircle, AlertTriangle, Activity,
  Clock, Navigation, Car, Shield, Zap, Info,
  MoreVertical, FileEdit, LayoutGrid, Image as ImageIcon
} from 'lucide-react';

const mockFacilities = [
  { id: 'FAC-001', name: 'Downtown Plaza Garage', address: '123 Main St, City Center', status: 'Active', occupancy: 85, capacity: 400, type: 'Covered', ev: true },
  { id: 'FAC-002', name: 'Airport Terminal A', address: 'Airport Rd, Gate A', status: 'Full', occupancy: 100, capacity: 1500, type: 'Multi-level', ev: true },
  { id: 'FAC-003', name: 'Central Station P1', address: '45 Train Blvd', status: 'Active', occupancy: 42, capacity: 250, type: 'Open', ev: false },
  { id: 'FAC-004', name: 'Shopping District Mall', address: '789 Retail Ave', status: 'Under Maintenance', occupancy: 0, capacity: 800, type: 'Underground', ev: true },
  { id: 'FAC-005', name: 'Stadium West Lot', address: 'Sports Complex, Gate W', status: 'Closed', occupancy: 0, capacity: 2000, type: 'Open', ev: false },
];

export default function FacilityManagement() {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Facility Management</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage parking locations, capacity, zones, and real-time status.</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2 rounded-lg transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            Add New Location
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Facilities" value="1,204" icon={MapPin} color="text-indigo-500" bg="bg-indigo-50" />
        <KpiCard title="Total Spaces" value="142,500" icon={LayoutGrid} color="text-blue-500" bg="bg-blue-50" />
        <KpiCard title="Currently Full" value="42" icon={AlertTriangle} color="text-amber-500" bg="bg-amber-50" />
        <KpiCard title="Under Maintenance" value="8" icon={Settings} color="text-rose-500" bg="bg-rose-50" />
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by facility name, ID, or address..." 
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select className="border border-slate-200 text-slate-700 text-sm rounded-lg px-3 py-2.5 outline-none focus:border-emerald-500 bg-slate-50 font-medium">
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="full">Full</option>
              <option value="closed">Closed</option>
              <option value="maintenance">Under Maintenance</option>
            </select>
            <button className="flex items-center justify-center w-10 h-10 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Facilities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {mockFacilities.map((facility) => (
          <FacilityCard key={facility.id} facility={facility} />
        ))}
      </div>
    </div>
  );
}

function KpiCard({ title, value, icon: Icon, color, bg }: { title: string, value: string, icon: React.ElementType, color: string, bg: string }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 flex items-center gap-4 hover:border-slate-300 transition-colors cursor-default">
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

interface Facility {
  id: string;
  name: string;
  address: string;
  status: string;
  occupancy: number;
  capacity: number;
  type: string;
  ev: boolean;
}

function FacilityCard({ facility }: { facility: Facility }) {
  const getStatusColor = () => {
    if (facility.status === 'Active') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (facility.status === 'Full') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (facility.status === 'Closed') return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const getStatusIcon = () => {
    if (facility.status === 'Active') return <CheckCircle className="w-3.5 h-3.5" />;
    if (facility.status === 'Full') return <AlertTriangle className="w-3.5 h-3.5" />;
    if (facility.status === 'Closed') return <XCircle className="w-3.5 h-3.5" />;
    return <Settings className="w-3.5 h-3.5" />;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md hover:border-emerald-200 transition-all group flex flex-col">
      {/* Header */}
      <div className="p-5 border-b border-slate-100">
        <div className="flex justify-between items-start mb-3">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border shadow-sm ${getStatusColor()}`}>
            {getStatusIcon()}
            {facility.status}
          </span>
          <button className="text-slate-400 hover:text-slate-700 transition-colors">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
        <h3 className="font-bold text-slate-900 text-lg line-clamp-1">{facility.name}</h3>
        <p className="text-sm text-slate-500 font-medium flex items-center gap-1.5 mt-1">
          <Navigation className="w-3.5 h-3.5 opacity-70" />
          <span className="line-clamp-1">{facility.address}</span>
        </p>
      </div>

      {/* Metrics */}
      <div className="p-5 bg-slate-50/50 flex-1">
        <div className="mb-4">
          <div className="flex justify-between text-xs font-bold text-slate-700 mb-2">
            <span>Real-time Occupancy</span>
            <span className={facility.occupancy > 90 ? 'text-rose-600' : 'text-emerald-600'}>
              {facility.occupancy}%
            </span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
            <div 
              className={`h-2.5 rounded-full ${facility.occupancy > 90 ? 'bg-rose-500' : facility.occupancy > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`} 
              style={{ width: `${facility.occupancy}%` }}
            ></div>
          </div>
          <div className="text-[10px] font-semibold text-slate-400 mt-1.5 text-right">
            {Math.floor(facility.capacity * (facility.occupancy / 100))} / {facility.capacity} spaces used
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <LayoutGrid className="w-4 h-4 text-slate-400" />
            {facility.type}
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Car className="w-4 h-4 text-slate-400" />
            All Vehicles
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Shield className="w-4 h-4 text-slate-400" />
            24/7 Security
          </div>
          {facility.ev && (
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-600">
              <Zap className="w-4 h-4" />
              EV Charging
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-slate-100 flex gap-2">
        <button className="flex-1 bg-white border border-slate-200 text-slate-700 font-semibold text-xs py-2 rounded-lg hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5" />
          Photos
        </button>
        <button className="flex-1 bg-white border border-slate-200 text-slate-700 font-semibold text-xs py-2 rounded-lg hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5">
          <Settings className="w-3.5 h-3.5" />
          Zones
        </button>
        <button className="flex-1 bg-emerald-50 border border-emerald-100 text-emerald-700 font-bold text-xs py-2 rounded-lg hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1.5">
          <FileEdit className="w-3.5 h-3.5" />
          Manage
        </button>
      </div>
    </div>
  );
}
