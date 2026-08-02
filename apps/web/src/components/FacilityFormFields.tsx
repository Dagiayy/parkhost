"use client";

export const VEHICLE_TYPES: { value: string; label: string }[] = [
  { value: 'MOTORCYCLE', label: 'Motorcycle' },
  { value: 'SMALL_CAR', label: 'Small car' },
  { value: 'SEDAN', label: 'Sedan' },
  { value: 'SUV', label: 'SUV' },
  { value: 'MINIBUS', label: 'Minibus' },
  { value: 'DELIVERY', label: 'Delivery vehicle' },
];

export const OPERATIONAL_STATUSES: { value: 'ACTIVE' | 'FULL' | 'CLOSED' | 'MAINTENANCE'; label: string }[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'FULL', label: 'Full' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'MAINTENANCE', label: 'Under Maintenance' },
];

export const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export const DAY_LABELS: Record<DayKey, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export type DayMode = '24h' | 'closed' | 'custom';
export interface DayConfig {
  mode: DayMode;
  open: string;
  close: string;
}
export const DEFAULT_DAY: DayConfig = { mode: '24h', open: '08:00', close: '20:00' };

export function defaultOperatingHours(): Record<DayKey, DayConfig> {
  return Object.fromEntries(DAY_KEYS.map((d) => [d, { ...DEFAULT_DAY }])) as Record<DayKey, DayConfig>;
}

/** Matches backend operatingHoursSchema's shape (see facilities.schemas.ts): per day, '24h' | 'closed' | {open,close}. */
export function buildOperatingHoursPayload(operatingHours: Record<DayKey, DayConfig>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const day of DAY_KEYS) {
    const cfg = operatingHours[day];
    if (cfg.mode === '24h') result[day] = '24h';
    else if (cfg.mode === 'closed') result[day] = 'closed';
    else result[day] = { open: cfg.open, close: cfg.close };
  }
  return result;
}

export function isValidLatLng(latStr: string, lngStr: string): boolean {
  const lat = Number(latStr);
  const lng = Number(lngStr);
  return Number.isFinite(lat) && lat >= -90 && lat <= 90 && Number.isFinite(lng) && lng >= -180 && lng <= 180;
}

export function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-sm font-medium text-slate-700 mb-2">
      {children}
      {required && <span className="text-rose-500 ml-0.5">*</span>}
    </label>
  );
}

export const inputClass =
  'w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all';

export function OperatingHoursEditor({
  value,
  onChange,
}: {
  value: Record<DayKey, DayConfig>;
  onChange: (day: DayKey, patch: Partial<DayConfig>) => void;
}) {
  return (
    <div className="space-y-2">
      {DAY_KEYS.map((day) => {
        const cfg = value[day];
        return (
          <div key={day} className="flex flex-wrap items-center gap-3 py-1.5">
            <span className="w-24 text-sm font-medium text-slate-700">{DAY_LABELS[day]}</span>
            <select
              value={cfg.mode}
              onChange={(e) => onChange(day, { mode: e.target.value as DayMode })}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value="24h">Open 24h</option>
              <option value="closed">Closed</option>
              <option value="custom">Custom hours</option>
            </select>
            {cfg.mode === 'custom' && (
              <>
                <input
                  type="time"
                  value={cfg.open}
                  onChange={(e) => onChange(day, { open: e.target.value })}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                <span className="text-slate-400 text-sm">to</span>
                <input
                  type="time"
                  value={cfg.close}
                  onChange={(e) => onChange(day, { close: e.target.value })}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function VehicleTypeCheckboxes({ value, onChange }: { value: string[]; onChange: (types: string[]) => void }) {
  function toggle(type: string) {
    onChange(value.includes(type) ? value.filter((t) => t !== type) : [...value, type]);
  }
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {VEHICLE_TYPES.map((type) => (
        <label key={type.value} className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-slate-100">
          <input
            type="checkbox"
            checked={value.includes(type.value)}
            onChange={() => toggle(type.value)}
            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          {type.label}
        </label>
      ))}
    </div>
  );
}
