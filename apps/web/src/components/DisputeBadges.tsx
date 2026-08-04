"use client";

import { Clock } from 'lucide-react';
import { IncidentStatus, IncidentPriority, IncidentType } from '@/lib/incidents';

export const TYPE_LABELS: Record<IncidentType, string> = {
  RESERVED_SPACE_UNAVAILABLE: 'Reserved space unavailable',
  LOCATION_CLOSED: 'Parking location closed',
  INCORRECT_CHARGE: 'Incorrect charge',
  PAYMENT_COMPLETED_BOOKING_NOT_CONFIRMED: 'Payment completed, booking not confirmed',
  VEHICLE_DAMAGE: 'Vehicle damage',
  OVERSTAY_DISAGREEMENT: 'Overstay disagreement',
  STAFF_BEHAVIOR: 'Staff behavior',
  WRONG_LOCATION_INFO: 'Wrong location information',
  SECURITY_CONCERN: 'Security concern',
  GENERAL_DISPUTE: 'General dispute',
};

export function StatusBadge({ status }: { status: IncidentStatus }) {
  let color = 'bg-slate-100 text-slate-600 border-slate-200';
  if (status === 'OPEN') color = 'bg-rose-50 text-rose-700 border-rose-200';
  if (status === 'ASSIGNED' || status === 'IN_REVIEW') color = 'bg-blue-50 text-blue-700 border-blue-200';
  if (status === 'ESCALATED') color = 'bg-indigo-50 text-indigo-700 border-indigo-200 font-extrabold';
  if (status === 'RESOLVED') color = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'REOPENED') color = 'bg-amber-50 text-amber-700 border-amber-200';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${color}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: IncidentPriority }) {
  const color = priority === 'HIGH' ? 'bg-red-50 text-red-700 border-red-200' : priority === 'MEDIUM' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-600 border-slate-200';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${color}`}>
      {priority === 'HIGH' && <Clock className="w-3 h-3" />}
      {priority}
    </span>
  );
}
