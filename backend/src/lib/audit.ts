import { Request } from 'express';
import { Prisma, Role } from '@prisma/client';
import { prisma } from './prisma';
import { logger } from './logger';

// Dot-separated `entity.verb` vocabulary (source spec examples: user.suspend,
// facility.approve, price.change, refund.approve). A plain string column in Postgres,
// not a DB enum - constrained at the application layer instead, so a new action in some
// future phase is an array entry, not a migration. "facility" (not "parkingSpot") is
// deliberate - see planroles.md's "facility == ParkingSpot in the current schema" note.
export const AUDIT_ACTIONS = [
  'auth.login',
  'auth.login_failed',
  'auth.account_locked',
  'auth.login_blocked_locked',
  'auth.new_device_login',
  'auth.session_expired',
  'auth.signup.driver',
  'auth.signup.provider',
  'auth.logout',
  'auth.refresh',
  'auth.refresh_failed',
  'auth.refresh_reuse_detected',
  'auth.profile_update',
  'auth.password_change',
  'auth.password_change_failed',
  'session.revoke',
  // Self-service "sign out of all other devices" - distinct from session.revoke (one
  // specific session, any actor) and user.session_revoke (admin-driven, targets someone
  // else's sessions).
  'session.revoke_others',
  // Self-service "log out of all devices", including the caller's own current session -
  // distinct from session.revoke_others, which always leaves the current device signed in.
  'session.revoke_all',
  // Reserved for a future generic admin-creates-user flow (Phase 13) - the one place a
  // user gets created today outside signup (manager-creates-attendant) uses the more
  // specific attendant.create instead.
  'user.create',
  'user.suspend',
  'user.activate',
  'user.note_add',
  'user.role_change',
  'user.session_revoke',
  // Full-replace of a user's UserPermission rows via the admin roles UI (see
  // users.service.ts::updateUserPermissions) - distinct from user.role_change, which
  // resets permissions to role defaults as a side effect but doesn't itself represent an
  // admin hand-tuning an individual's grants.
  'user.permissions_update',
  'attendant.create',
  // Shift-start PIN confirmation (see pin.service.ts) - a post-auth gate, not a login,
  // so this is intentionally distinct from the auth.* actions above.
  'attendant.shift_start',
  'attendant.shift_start_failed',
  'facility.create',
  'facility.update',
  'facility.approve',
  'facility.reject',
  'facility.suspend',
  'facility.operational_status_update',
  'facility.entrance_photo_upload',
  'facility.photo_upload',
  'facility.notify_affected_customers',
  // Dormant - capacity.service.ts's reserveCapacity()/releaseCapacity() have no real
  // caller yet (no Booking model - see planjobqueue.md), but the audit trail these
  // produce is Rule #1-critical the moment they're wired up, so the vocabulary is fixed now.
  'capacity.reserve',
  'capacity.release',
  // Phase 3: driver's own vehicles.
  'vehicle.create',
  'vehicle.update',
  'vehicle.delete',
  'vehicle.set_default',
  // Admin/support verification queue decision - distinct from vehicle.update, which is
  // the driver's own self-service edit of plate/type/model/color.
  'vehicle.verification_update',
  // Phase 3: driver profile extension (preferred language, emergency contact).
  'driver.profile_update',
  // Phase 3: phone OTP verification - distinct from the auth.* login/signup events,
  // same reasoning as attendant.shift_start being separate from auth.login.
  'auth.phone_otp_requested',
  'auth.phone_otp_verified',
  'auth.phone_otp_failed',
  'company.approve',
  'company.suspend',
  'company.details_update',
  // Admin-initiated creation (companies.service.ts::createCompanyByAdmin) - distinct from
  // auth.signup.provider, which fires for the public self-signup path instead.
  'company.create',
  'company.verification_update',
  'company.document_upload',
  'company.logo_upload',
  // 'price.change' fires on every real FacilityPricing write (Phase 5,
  // pricing.service.ts::upsertFacilityPricing, CAN_CHANGE_PRICES-gated - CLAUDE.md Rule
  // #4). Phase 5b activates the manager-facing request/approve workflow itself:
  // 'price.change_request' on creation, then '.approve'/'.reject' on the admin's
  // decision (priceChangeRequests.service.ts) - a distinct lifecycle from the
  // FacilityPricing write an approval triggers. The refund lifecycle's real actions are
  // the 'payment.refund_*' group further down (Phase 8's payments.service.ts) - this
  // placeholder pair predates that and was never wired to anything.
  'price.change',
  'price.change_request',
  'price.change_request.approve',
  'price.change_request.reject',
  // Phase 6: booking engine lifecycle & overrides.
  'booking.create',
  'booking.confirm',
  'booking.check_in',
  'booking.check_out',
  'booking.cancel',
  'booking.hold_expired',
  'booking.no_show',
  'booking.overstay_alert',
  'booking.admin_override.create',
  'booking.admin_override.cancel',
  'booking.admin_override.modify_times',
  'booking.admin_override.force_confirm',
  'booking.admin_override.record_no_show',
  // Phase 7: attendant-facing check-in/session management. 'session.check_in' covers all
  // three booking-linked entry paths (QR scan, numeric code, plate lookup) - they share
  // one underlying open-session function, so they share one audit action too, same
  // reasoning as booking.create covering every self-service booking regardless of which
  // filter/sort the driver used to find the facility. 'session.walk_in' is distinct
  // because it draws from a different capacity pool entirely (Rule #2).
  'session.check_in',
  'session.walk_in',
  'session.check_out',
  // Manual space-move: an attendant/manager reassigns a booking to a different facility
  // when the originally-reserved one can't be honored. This is the only granularity
  // "space" has in the current flat-capacity-pool data model (Phase 2's zone/floor/
  // individual-space breakdown is still deferred) - see bookings.service.ts::moveBookingFacility.
  'booking.space_move',
  'booking.refund',
  'booking.dispute',
  // Phase 8: the payment ledger. 'payment.initiate' fires when a MOBILE_MONEY/BANK
  // charge is first created (status PENDING, before the gateway call) - a row exists
  // even if the gateway call itself throws, so a failed attempt is never silently lost.
  // 'payment.succeed'/'payment.fail' cover both the synchronous mock-provider path and
  // the async webhook settling a previously-PENDING payment. 'payment.cash_record' is
  // distinct because it never touches a gateway at all (Phase 7 spec: "no external
  // gateway call").
  'payment.initiate',
  'payment.succeed',
  'payment.fail',
  'payment.cash_record',
  'payment.refund_auto_approve',
  'payment.refund_request_create',
  'payment.refund_approve',
  'payment.refund_reject',
  'settlement.calculate',
  'settlement.payout',
  'sync.offline_check_in',
  'sync.offline_check_out',
  'sync.offline_walk_in',
  'sync.offline_cash_payment',
  'incident.file',
  'incident.assign',
  'incident.note_append',
  'incident.escalate',
  'incident.resolve',
  'incident.reopen',
  'incident.priority_change',
  'review.create',
  'review.reply',
  // Real clock-in/clock-out shift tracking (distinct from reports.service.ts's derived
  // same-day activity summary, which has no actual Shift row behind it).
  'shift.start',
  'shift.end',
  // Individual-space granularity (see the ParkingSpace model) - the "Phase 2 zone/floor/
  // individual-space breakdown" the booking.space_move comment above once deferred.
  'parking_space.create',
  'parking_space.update',
  'parking_space.deactivate',
  'maintenance_log.create',
  'maintenance_log.status_change',
  'maintenance_log.resolve',
  // Admin "New Announcement" composer (System Announcement / Promotion) - fans out to
  // one target user or every DRIVER (notifications.service.ts::broadcast).
  'notification.broadcast',
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ENTITY_TYPES = [
  'User',
  'Company',
  'Facility',
  'DeviceSession',
  'Vehicle',
  'PriceChangeRequest',
  'Booking',
  'ParkingSession',
  'Payment',
  'RefundRequest',
  'Settlement',
  'OfflineSync',
  'Notification',
  'Incident',
  'Review',
  'Shift',
  'ParkingSpace',
  'MaintenanceLog',
] as const;
export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];

export interface AuditRecordParams {
  /** null only for events with no known identity yet (e.g. a failed login against an unknown email). */
  actor: { id: string; role: Role } | null;
  action: AuditAction;
  /** Defaults true - pass false for a failed/rejected attempt (a failed login, a detected token reuse). */
  success?: boolean;
  entityType?: AuditEntityType;
  entityId?: string;
  beforeState?: Record<string, unknown> | null;
  afterState?: Record<string, unknown> | null;
  /** The company this event should be scoped under when queried - the entity's owning company for company-scoped entities, the actor's own company otherwise, null for platform-level events. Every call site decides this explicitly; AuditLogger never guesses. */
  companyId?: string | null;
  /** Escape hatch for context that isn't a before/after state change - e.g. the attempted email on a failed login. Not part of the original field spec; kept so real events don't get contorted into beforeState/afterState just to have somewhere to put a detail. */
  metadata?: Record<string, unknown>;
  req?: Request;
}

/**
 * The one, only way to write an audit row (CLAUDE.md's business-rules preamble: "every
 * manual change must be audit logged," platform-wide). Every phase from here on calls
 * this - never `prisma.auditLog.create()` directly - so every row has the same shape.
 * Never blocks or throws on failure: a broken audit write must never fail the request
 * it's describing.
 */
export const AuditLogger = {
  async record(params: AuditRecordParams): Promise<void> {
    try {
      await prisma.auditLog.create({
        data: {
          actorId: params.actor?.id ?? null,
          actorRole: params.actor?.role ?? null,
          action: params.action,
          success: params.success ?? true,
          entityType: params.entityType,
          entityId: params.entityId,
          // Undefined keys are omitted entirely (left as real SQL NULL) rather than
          // written as Prisma.JsonNull (a stored JSON `null` literal) - "no before/after
          // state" should mean absent, not "the state is the value null."
          ...(params.beforeState !== undefined && { beforeState: params.beforeState as Prisma.InputJsonValue }),
          ...(params.afterState !== undefined && { afterState: params.afterState as Prisma.InputJsonValue }),
          companyId: params.companyId ?? null,
          deviceId: params.req?.get('x-device-id') ?? undefined,
          ipAddress: params.req?.ip,
          userAgent: params.req?.get('user-agent') ?? undefined,
          ...(params.metadata !== undefined && { metadata: params.metadata as Prisma.InputJsonValue }),
        },
      });
    } catch (err) {
      logger.error({ err, action: params.action }, 'Failed to write audit log');
    }
  },
};
