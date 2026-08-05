import { apiFetch } from './api';
import { Booking, BookingStatus } from './bookings';

export type Language = 'EN' | 'AM';

export interface AdminUserVehicle {
  id?: string;
  plateNumber: string;
  vehicleType: string;
  isDefault?: boolean;
  createdAt?: string;
}

// List-row shape - GET /admin/users. Richer than the base user record: a representative
// vehicle and total booking count, both joined server-side (see users.service.ts's
// listUserSelect) so the table never needs a per-row follow-up call.
export interface AdminUserListItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  companyId: string | null;
  isActive: boolean;
  createdAt: string;
  phoneVerifiedAt: string | null;
  emailVerifiedAt: string | null;
  vehicles: AdminUserVehicle[];
  _count: { bookings: number };
}

export interface AdminUserStats {
  total: number;
  active: number;
  suspended: number;
  newThisWeek: number;
  newThisMonth: number;
  phoneVerified: number;
  phoneUnverified: number;
  withActiveBookings: number;
  withOutstandingIssues: number;
}

export interface ListAdminUsersParams {
  role?: string;
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean;
  phoneVerified?: boolean;
  hasActiveBooking?: boolean;
  createdFrom?: string;
  createdTo?: string;
  sortBy?: 'createdAt' | 'totalBookings';
  sortDir?: 'asc' | 'desc';
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') qs.set(key, String(value));
  }
  const s = qs.toString();
  return s ? `?${s}` : '';
}

export function getUserStats(role: string = 'DRIVER') {
  return apiFetch<AdminUserStats>(`/admin/users/stats${buildQuery({ role })}`);
}

export function listAdminUsers(params: ListAdminUsersParams) {
  return apiFetch<{ users: AdminUserListItem[]; total: number; page: number; pageSize: number }>(
    `/admin/users${buildQuery(params as Record<string, string | number | boolean | undefined>)}`,
  );
}

export interface AdminUserProfile {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    companyId: string | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
    phoneVerifiedAt: string | null;
    emailVerifiedAt: string | null;
    preferredLanguage: Language;
    emergencyContactName: string | null;
    emergencyContactPhone: string | null;
    failedLoginCount: number;
    lockedUntil: string | null;
    vehicles: AdminUserVehicle[];
  };
  bookingStats: {
    total: number;
    byStatus: Record<string, number>;
    completed: number;
    cancelled: number;
    noShow: number;
    successRate: number | null;
    averageBookingValue: number | null;
    mostUsedFacility: { id: string; name: string } | null;
  };
  paymentStats: {
    totalSpent: number;
    spentByMethod: Record<string, number>;
    refundCount: number;
    refundedAmount: number;
  };
  reviewStats: {
    count: number;
    averageRatingGiven: number | null;
  };
  incidentStats: {
    total: number;
    open: number;
    resolved: number;
  };
}

export function getUserProfile(id: string) {
  return apiFetch<AdminUserProfile>(`/admin/users/${id}`);
}

export function getUserBookings(id: string, status?: BookingStatus) {
  return apiFetch<{ bookings: Booking[] }>(`/admin/users/${id}/bookings${status ? `?status=${status}` : ''}`);
}

export function activateUser(id: string) {
  return apiFetch<{ user: AdminUserListItem }>(`/admin/users/${id}/activate`, { method: 'PATCH' });
}

export function deactivateUser(id: string) {
  return apiFetch<{ user: AdminUserListItem }>(`/admin/users/${id}/deactivate`, { method: 'PATCH' });
}

export function revokeUserSessions(id: string) {
  return apiFetch<void>(`/admin/users/${id}/revoke-sessions`, { method: 'POST' });
}

export interface AdminUserPayment {
  id: string;
  bookingId: string | null;
  method: string;
  amount: string;
  currency: string;
  status: string;
  providerReference: string | null;
  createdAt: string;
  booking: { id: string; bookingNumber: string; facility: { id: string; name: string } } | null;
  refundRequests: { id: string; amount: string; status: string; reason: string; createdAt: string }[];
}

export function getUserPayments(id: string) {
  return apiFetch<{ payments: AdminUserPayment[] }>(`/admin/users/${id}/payments`);
}

export interface AdminUserReview {
  id: string;
  rating: number;
  comment: string | null;
  reply: string | null;
  createdAt: string;
  facility: { id: string; name: string };
  booking: { id: string; bookingNumber: string };
}

export function getUserReviews(id: string) {
  return apiFetch<{ reviews: AdminUserReview[] }>(`/admin/users/${id}/reviews`);
}

export type DeviceType = 'IOS' | 'ANDROID' | 'WEB';

export interface AdminUserSession {
  id: string;
  deviceId: string;
  deviceType: DeviceType;
  lastLoginAt: string;
  tokenIssuedAt: string;
  tokenExpiresAt: string;
  isRevoked: boolean;
  userAgent: string | null;
  ip: string | null;
  createdAt: string;
}

export function getUserSessions(id: string) {
  return apiFetch<{ sessions: AdminUserSession[] }>(`/admin/users/${id}/sessions`);
}

export interface AdminUserNote {
  id: string;
  userId: string;
  authorId: string;
  note: string;
  createdAt: string;
  author: { id: string; name: string; email: string };
}

export function getUserNotes(id: string) {
  return apiFetch<{ notes: AdminUserNote[] }>(`/admin/users/${id}/notes`);
}

export function addUserNote(id: string, note: string) {
  return apiFetch<{ note: AdminUserNote }>(`/admin/users/${id}/notes`, {
    method: 'POST',
    body: JSON.stringify({ note }),
  });
}

export interface AdminAuditLogEntry {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  success: boolean;
  entityType: string;
  entityId: string | null;
  beforeState: unknown;
  afterState: unknown;
  createdAt: string;
  actor?: { id: string; name: string; email: string };
}

export function getUserActivityLog(id: string) {
  return apiFetch<{ logs: AdminAuditLogEntry[]; total: number; page: number; pageSize: number }>(
    `/admin/audit-logs?actorId=${id}&pageSize=50`,
  );
}

// CLAUDE.md §5 - the 8 independently-toggleable Permission enum values. SUPER_ADMIN-only
// endpoints (GET/PATCH /admin/users/:id/permissions), same gate as the existing
// /admin/roles page - this reuses that backend surface for COMPANY_ADMIN targets instead
// of Admin Dashboard staff.
export type PermissionFlag =
  | 'CAN_VIEW_FINANCIAL_REPORTS'
  | 'CAN_APPROVE_OPERATORS'
  | 'CAN_CHANGE_PRICES'
  | 'CAN_PROCESS_REFUNDS'
  | 'CAN_SUSPEND_ACCOUNTS'
  | 'CAN_EXPORT_DATA'
  | 'CAN_MANAGE_STAFF'
  | 'CAN_EDIT_FACILITY';

export function getUserPermissions(id: string) {
  return apiFetch<{ permissions: PermissionFlag[] }>(`/admin/users/${id}/permissions`);
}

export function updateUserPermissions(id: string, permissions: PermissionFlag[]) {
  return apiFetch<{ permissions: PermissionFlag[] }>(`/admin/users/${id}/permissions`, {
    method: 'PATCH',
    body: JSON.stringify({ permissions }),
  });
}
