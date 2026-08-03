import { apiFetch, apiFetchBlob } from './api';

export interface ReportQuery {
  startDate?: string;
  endDate?: string;
  facilityId?: string;
}

export interface BookingsRevenueRow {
  date: string;
  facilityId: string;
  facilityName: string;
  city: string;
  bookingsCreated: number;
  bookingsConfirmed: number;
  bookingsCancelled: number;
  bookingsNoShow: number;
  bookingsCompleted: number;
  walkIns: number;
  revenueGross: number;
  revenueCash: number;
  revenueDigital: number;
}

export interface OperatorEarningsRow {
  companyId: string;
  companyName: string;
  commissionRate: number;
  grossAmount: number;
  commissionAmount: number;
  netPayable: number;
}

export interface OccupancyRow {
  facilityId: string;
  facilityName: string;
  city: string | null;
  occupancyMinutes: number;
  capacityMinutes: number;
  occupancyRate: number;
}

export interface RatesRow {
  facilityId: string;
  facilityName: string;
  bookingsCreated: number;
  bookingsCancelled: number;
  bookingsNoShow: number;
  bookingsCompleted: number;
  refundsCount: number;
  cancellationRate: number;
  noShowRate: number;
  refundRate: number;
}

export interface CashDigitalSplitRow {
  facilityId: string;
  facilityName: string;
  revenueCash: number;
  revenueDigital: number;
  cashSharePct: number;
  digitalSharePct: number;
}

export interface PopularLocationRow {
  facilityId: string;
  facilityName: string;
  city: string | null;
  bookingsCreated: number;
  bookingsCompleted: number;
  walkIns: number;
}

export interface ReconciliationReport {
  facilityId: string;
  facilityName: string;
  date: string;
  totalCashCollected: number;
  transactionCount: number;
  byAttendant: Array<{ attendantId: string; attendantName: string; total: number; count: number }>;
  transactions: Array<{ paymentId: string; time: string; amount: number; recordedBy: string; reference: string | null }>;
}

function qs(query: ReportQuery = {}): string {
  const params = new URLSearchParams();
  if (query.startDate) params.set('startDate', query.startDate);
  if (query.endDate) params.set('endDate', query.endDate);
  if (query.facilityId) params.set('facilityId', query.facilityId);
  const s = params.toString();
  return s ? `?${s}` : '';
}

// Reports read from DailyFacilityStats, populated once nightly (or on-demand via
// triggerReportAggregation) - see reports.service.ts. endDate in practice only ever
// reflects data through yesterday unless the nightly/manual aggregation has run for today.
export const getBookingsRevenueReport = (query?: ReportQuery) => apiFetch<BookingsRevenueRow[]>(`/reports/bookings-revenue${qs(query)}`);
export const getOperatorEarningsReport = (query?: ReportQuery) => apiFetch<OperatorEarningsRow[]>(`/reports/operator-earnings${qs(query)}`);
export const getOccupancyReport = (query?: ReportQuery) => apiFetch<OccupancyRow[]>(`/reports/occupancy${qs(query)}`);
export const getRatesReport = (query?: ReportQuery) => apiFetch<RatesRow[]>(`/reports/rates${qs(query)}`);
export const getCashDigitalSplitReport = (query?: ReportQuery) => apiFetch<CashDigitalSplitRow[]>(`/reports/cash-digital-split${qs(query)}`);
export const getPopularLocationsReport = (query?: ReportQuery) => apiFetch<PopularLocationRow[]>(`/reports/popular-locations${qs(query)}`);
export const getReconciliationReport = (facilityId: string, date?: string) =>
  apiFetch<ReconciliationReport>(`/reports/facilities/${facilityId}/reconciliation${date ? `?date=${date}` : ''}`);

export interface RevenuePeriodComparison {
  currentRevenue: number;
  priorRevenue: number;
  // null when the prior period had zero revenue - a % change against zero is undefined,
  // not "infinite growth", so callers should render this as "N/A" rather than a number.
  growthRatePct: number | null;
}

// Revenue Management page (CLAUDE.md revenue card) needs a real growth-rate %, not a
// fabricated one. No backend endpoint for this - compute it client-side by fetching the
// current window and an equal-length immediately-preceding window from the same
// DailyFacilityStats-backed report and summing revenueGross across facilities/days.
export async function getRevenueGrowthComparison(startDate: string, endDate: string): Promise<RevenuePeriodComparison> {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  const priorEnd = new Date(start.getTime() - 86_400_000);
  const priorStart = new Date(priorEnd.getTime() - (days - 1) * 86_400_000);
  const toIso = (d: Date) => d.toISOString().slice(0, 10);

  const [current, prior] = await Promise.all([
    getBookingsRevenueReport({ startDate, endDate }),
    getBookingsRevenueReport({ startDate: toIso(priorStart), endDate: toIso(priorEnd) }),
  ]);

  const sumRevenue = (rows: BookingsRevenueRow[]) => rows.reduce((acc, r) => acc + r.revenueGross, 0);
  const currentRevenue = sumRevenue(current);
  const priorRevenue = sumRevenue(prior);
  const growthRatePct = priorRevenue > 0 ? ((currentRevenue - priorRevenue) / priorRevenue) * 100 : null;

  return { currentRevenue, priorRevenue, growthRatePct };
}

// SUPER_ADMIN-only manual backfill of the nightly aggregation job - mainly useful in a
// fresh/dev environment where DailyFacilityStats has never been populated yet.
export function triggerReportAggregation(date?: string) {
  return apiFetch<{ date: string; facilitiesProcessed: number }>('/admin/reports/aggregate', {
    method: 'POST',
    body: JSON.stringify(date ? { date } : {}),
  });
}

const REPORT_PATHS: Record<string, string> = {
  'bookings-revenue': '/reports/bookings-revenue',
  'operator-earnings': '/reports/operator-earnings',
  occupancy: '/reports/occupancy',
  rates: '/reports/rates',
  'cash-digital-split': '/reports/cash-digital-split',
  'popular-locations': '/reports/popular-locations',
};

// Gated server-side by CAN_EXPORT_DATA - a 403 here means the report is viewable but not
// exportable for this actor (independently toggleable per CLAUDE.md §5).
export async function downloadReportCsv(report: keyof typeof REPORT_PATHS, query?: ReportQuery) {
  const path = REPORT_PATHS[report];
  const base = qs(query);
  const reqPath = `${path}${base}${base ? '&' : '?'}format=csv`;
  const blob = await apiFetchBlob(reqPath);
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = `${report}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}
