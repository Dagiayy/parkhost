import { Request } from 'express';
import { PaymentMethod, PaymentStatus, BookingStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger } from '../../lib/audit';
import { getPaymentProvider } from '../../lib/payments';
import { assertCompanyScope } from '../facilities/facilities.service';
import { NotificationService } from '../notifications/notifications.service';
import { validateBookingStatusTransition } from '../bookings/bookingStateMachine';
import { env } from '../../config/env';
import { PaymentWebhookInput, ListPaymentsQuery, ListAdminPaymentsQuery } from './payments.schemas';

/** Payment success/fail notifications only apply to a driver-owned booking - a walk-in session has no driver account to notify, and cash recorded by an attendant is the attendant confirming what they just physically collected, not something the payer needs told about again. */
async function notifyPaymentOutcome(bookingId: string | undefined, outcome: 'success' | 'failed', amount: number) {
  if (!bookingId) return;
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, select: { driverId: true, bookingNumber: true } });
  if (!booking) return;

  await NotificationService.sendSafe(
    outcome === 'success'
      ? {
          userId: booking.driverId,
          type: 'PAYMENT_SUCCESS',
          title: 'Payment successful',
          body: `Your payment of ${amount} ETB for booking ${booking.bookingNumber} was successful.`,
          payload: { bookingId, bookingNumber: booking.bookingNumber, amount },
        }
      : {
          userId: booking.driverId,
          type: 'PAYMENT_FAILED',
          title: 'Payment failed',
          body: `Your payment of ${amount} ETB for booking ${booking.bookingNumber} failed. Please try again.`,
          payload: { bookingId, bookingNumber: booking.bookingNumber, amount },
        },
  );
}

type Actor = { id: string; role: Role; companyId?: string | null };

export interface ProcessPaymentInput {
  bookingId?: string;
  sessionId?: string;
  method: PaymentMethod;
  amount: number;
  actor: Actor;
  description?: string;
  /** Set only when this call originated from the offline sync batch endpoint (Phase 10's "sync status field on every offline-originated record"). */
  deviceId?: string;
}

/**
 * The one place a Payment row is written and (for a real gateway) charged - CASH and
 * MOBILE_MONEY/BANK are different enough to need their own branch, but both funnel
 * through here so there's a single ledger regardless of how the money moved. Callers
 * (bookings.service.ts::confirmBooking/checkOutBooking, sessions.service.ts's walk-in
 * checkout) inspect the returned Payment.status themselves - this function never throws
 * for a failed/pending charge, only for a malformed request (no booking/session to
 * attach to, or a driver trying to self-report cash).
 */
export async function processPayment(input: ProcessPaymentInput, req?: Request) {
  if (!input.bookingId && !input.sessionId) {
    throw new AppError('A payment must be linked to a booking or a session', 400);
  }

  if (input.method === PaymentMethod.CASH) {
    // "Cash payment path: attendant records amount + method, no external gateway call"
    // (Phase 7/8 spec) - a driver has no one to hand cash to through the app, so only
    // staff can record one; recordedById is what "ties it to the attendant" for shift
    // reconciliation.
    if (input.actor.role === Role.DRIVER) {
      throw new AppError('Drivers cannot self-report a cash payment - an attendant or manager must record it', 400);
    }

    const payment = await prisma.payment.create({
      data: {
        bookingId: input.bookingId,
        sessionId: input.sessionId,
        method: PaymentMethod.CASH,
        amount: new Prisma.Decimal(input.amount),
        status: PaymentStatus.SUCCESSFUL,
        recordedById: input.actor.id,
        deviceId: input.deviceId,
        syncedAt: input.deviceId ? new Date() : undefined,
      },
    });

    await AuditLogger.record({
      actor: input.actor,
      action: 'payment.cash_record',
      entityType: 'Payment',
      entityId: payment.id,
      afterState: { bookingId: input.bookingId ?? null, sessionId: input.sessionId ?? null, amount: input.amount },
      req,
    });

    await notifyPaymentOutcome(input.bookingId, 'success', input.amount);

    return payment;
  }

  // MOBILE_MONEY / BANK - the PENDING row is created *before* the gateway call, so a
  // charge attempt is never silently lost even if the call itself throws or times out.
  const pending = await prisma.payment.create({
    data: {
      bookingId: input.bookingId,
      sessionId: input.sessionId,
      method: input.method,
      amount: new Prisma.Decimal(input.amount),
      status: PaymentStatus.PENDING,
      deviceId: input.deviceId,
      syncedAt: input.deviceId ? new Date() : undefined,
    },
  });

  await AuditLogger.record({
    actor: input.actor,
    action: 'payment.initiate',
    entityType: 'Payment',
    entityId: pending.id,
    afterState: { method: input.method, amount: input.amount },
    req,
  });

  try {
    const charge = await getPaymentProvider().charge({
      amount: input.amount,
      currency: 'ETB',
      reference: pending.id,
      description: input.description,
    });

    if (charge.status === 'succeeded') {
      const updated = await prisma.payment.update({
        where: { id: pending.id },
        data: { status: PaymentStatus.SUCCESSFUL, providerReference: charge.providerReference },
      });
      await AuditLogger.record({
        actor: input.actor,
        action: 'payment.succeed',
        entityType: 'Payment',
        entityId: pending.id,
        afterState: { providerReference: charge.providerReference },
        req,
      });
      await notifyPaymentOutcome(input.bookingId, 'success', input.amount);
      return updated;
    }

    if (charge.status === 'failed') {
      const updated = await prisma.payment.update({
        where: { id: pending.id },
        data: { status: PaymentStatus.FAILED, providerReference: charge.providerReference },
      });
      await notifyPaymentOutcome(input.bookingId, 'failed', input.amount);
      await AuditLogger.record({
        actor: input.actor,
        action: 'payment.fail',
        entityType: 'Payment',
        entityId: pending.id,
        afterState: { providerReference: charge.providerReference },
        req,
      });
      return updated;
    }

    // 'pending' - a real async gateway hasn't settled yet (the mock provider never
    // returns this). Stays PENDING; handlePaymentWebhook is what settles it later.
    return await prisma.payment.update({ where: { id: pending.id }, data: { providerReference: charge.providerReference } });
  } catch (error) {
    const failureReason = error instanceof Error ? error.message : 'Unknown payment provider error';
    const updated = await prisma.payment.update({
      where: { id: pending.id },
      data: { status: PaymentStatus.FAILED, failureReason },
    });
    await notifyPaymentOutcome(input.bookingId, 'failed', input.amount);
    await AuditLogger.record({
      actor: input.actor,
      action: 'payment.fail',
      entityType: 'Payment',
      entityId: pending.id,
      afterState: { failureReason },
      req,
    });
    return updated;
  }
}

/**
 * Async settlement for a real gateway (mock never produces a PENDING payment, so this is
 * only exercised by a real Telebirr/CBE-Birr-style webhook once one exists - see
 * lib/payments' provider abstraction). Idempotent by design: webhooks are not guaranteed
 * exactly-once delivery, so a duplicate call against an already-settled payment is a
 * no-op, not an error. Deliberately does *not* know about Booking - see
 * payments.controller.ts::paymentWebhookHandler for why (avoids a circular import;
 * bookings.service.ts already imports processPayment from this file, so this file must
 * never import back from bookings.service.ts).
 */
export async function handlePaymentWebhook(data: PaymentWebhookInput, req?: Request) {
  const payment = await prisma.payment.findFirst({ where: { providerReference: data.providerReference } });
  if (!payment) {
    throw new AppError('Unknown payment reference', 404);
  }
  if (payment.status !== PaymentStatus.PENDING) {
    return payment;
  }

  const newStatus = data.status === 'succeeded' ? PaymentStatus.SUCCESSFUL : PaymentStatus.FAILED;
  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: { status: newStatus, failureReason: data.status === 'failed' ? data.reason : undefined },
  });

  await AuditLogger.record({
    actor: null,
    action: newStatus === PaymentStatus.SUCCESSFUL ? 'payment.succeed' : 'payment.fail',
    entityType: 'Payment',
    entityId: payment.id,
    afterState: { status: newStatus, source: 'webhook' },
    req,
  });

  await notifyPaymentOutcome(payment.bookingId ?? undefined, newStatus === PaymentStatus.SUCCESSFUL ? 'success' : 'failed', Number(payment.amount));

  return updated;
}

export interface RecordCashPaymentServiceInput {
  bookingId?: string;
  sessionId?: string;
  amount: number;
  description?: string;
  deviceId?: string;
  actor: Actor;
}

/**
 * Standalone cash-payment recording, independent of checkout - e.g. an attendant
 * collecting cash on entry, or a top-up mid-stay. Unlike checkOutBooking/checkOutSession
 * (whose callers already scope-check the booking/session before ever reaching
 * processPayment), this is a directly-callable entry point, so it has to do that
 * company-scope check itself - processPayment intentionally has no opinion on who's
 * allowed to attach a payment to a given booking/session, that's the caller's job.
 */
export async function recordCashPayment(input: RecordCashPaymentServiceInput, req?: Request) {
  let facility: { companyId: string | null; providerId: string } | null = null;

  if (input.bookingId) {
    const booking = await prisma.booking.findUnique({
      where: { id: input.bookingId },
      include: { facility: { select: { companyId: true, providerId: true } } },
    });
    if (!booking) throw new AppError('Booking not found', 404);
    facility = booking.facility;
  } else if (input.sessionId) {
    const session = await prisma.parkingSession.findUnique({
      where: { id: input.sessionId },
      include: { facility: { select: { companyId: true, providerId: true } } },
    });
    if (!session) throw new AppError('Session not found', 404);
    facility = session.facility;
  }

  if (facility && input.actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, input.actor);
  }

  return processPayment(
    {
      bookingId: input.bookingId,
      sessionId: input.sessionId,
      method: PaymentMethod.CASH,
      amount: input.amount,
      actor: input.actor,
      description: input.description,
      deviceId: input.deviceId,
    },
    req,
  );
}

export async function listFacilityPayments(facilityId: string, actor: Actor, query: ListPaymentsQuery) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  const where: Prisma.PaymentWhereInput = {
    method: query.method,
    status: query.status,
    recordedById: query.recordedById,
    OR: [{ booking: { facilityId } }, { session: { facilityId } }],
  };

  const [payments, total] = await prisma.$transaction([
    prisma.payment.findMany({
      where,
      include: {
        booking: { select: { id: true, bookingNumber: true } },
        session: { select: { id: true, plateNumber: true } },
        recordedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.payment.count({ where }),
  ]);

  return { payments, total, page: query.page, pageSize: query.pageSize };
}

/** Admin user-profile page's Payments tab - Payment has no direct driverId (see schema.prisma), joins via booking. */
export async function listDriverPayments(driverId: string) {
  return prisma.payment.findMany({
    where: { booking: { driverId } },
    include: {
      booking: { select: { id: true, bookingNumber: true, facility: { select: { id: true, name: true } } } },
      refundRequests: { select: { id: true, amount: true, status: true, reason: true, createdAt: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Admin transaction ledger (CLAUDE.md's revenue-management page) - platform-wide, unlike
 * listFacilityPayments above. A Payment links to exactly one of booking/session (see the
 * Payment_linked_to_something_check constraint), never both, so facility/company scoping
 * and search both have to check both paths.
 */
export async function listAdminPayments(query: ListAdminPaymentsQuery) {
  const { method, status, facilityId, companyId, search, dateFrom, dateTo, page, pageSize } = query;

  const and: Prisma.PaymentWhereInput[] = [];
  if (method) and.push({ method });
  if (status) and.push({ status });
  if (dateFrom || dateTo) {
    and.push({ createdAt: { ...(dateFrom ? { gte: dateFrom } : {}), ...(dateTo ? { lte: dateTo } : {}) } });
  }
  if (facilityId) {
    and.push({ OR: [{ booking: { facilityId } }, { session: { facilityId } }] });
  } else if (companyId) {
    and.push({ OR: [{ booking: { facility: { companyId } } }, { session: { facility: { companyId } } }] });
  }
  if (search) {
    and.push({
      OR: [
        { id: { contains: search, mode: 'insensitive' } },
        { booking: { bookingNumber: { contains: search, mode: 'insensitive' } } },
        { booking: { driver: { name: { contains: search, mode: 'insensitive' } } } },
        { session: { plateNumber: { contains: search, mode: 'insensitive' } } },
      ],
    });
  }
  const where: Prisma.PaymentWhereInput = and.length > 0 ? { AND: and } : {};

  const facilitySelect = { id: true, name: true, companyId: true, company: { select: { id: true, name: true } } } as const;
  const [payments, total] = await prisma.$transaction([
    prisma.payment.findMany({
      where,
      include: {
        booking: { select: { id: true, bookingNumber: true, driver: { select: { id: true, name: true } }, facility: { select: facilitySelect } } },
        session: { select: { id: true, plateNumber: true, facility: { select: facilitySelect } } },
        recordedBy: { select: { id: true, name: true } },
        refundRequests: { select: { id: true, amount: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.payment.count({ where }),
  ]);

  return { payments, total, page, pageSize };
}

/**
 * Financial Configuration tab (read-only) - most of what that tab's spec asks for
 * (settlement-cycle scheduling, per-gateway enable/disable) doesn't exist as configurable
 * state anywhere in this system, so there's nothing to return for it; surfacing a
 * fabricated "setting" would be worse than omitting it. What actually IS real
 * configuration: the Rule #9 auto-approve threshold (an env var, read fresh every call -
 * see executeProviderRefund's caller) and the DB schema's default commission rate applied
 * to a newly-created Company (Company.commissionRate's @default in schema.prisma) -
 * neither is editable from this API today, both are real.
 */
export function getFinancialConfig() {
  return {
    refundAutoApproveLimitEtb: env.REFUND_AUTO_APPROVE_LIMIT_ETB,
    defaultCommissionRateForNewOperators: 0.10,
    settlementCycle: null,
    paymentGatewayToggles: null,
  };
}

export interface CreateRefundInput {
  paymentId: string;
  amount: number;
  reason: string;
  actor: Actor;
}

/**
 * A refund's money movement only ever happens here, never inline in
 * createRefundRequest/approveRefundRequest - CASH has no gateway to reverse (the
 * attendant physically hands the cash back), and a payment with no providerReference
 * never actually settled through a gateway in the first place. A real
 * MOBILE_MONEY/BANK refund call failing throws and aborts the approval - marking a
 * RefundRequest APPROVED when the money never actually moved back would be worse than
 * rejecting the request.
 */
async function executeProviderRefund(payment: { method: PaymentMethod; providerReference: string | null }, amount: number): Promise<void> {
  if (payment.method === PaymentMethod.CASH || !payment.providerReference) {
    return;
  }
  const result = await getPaymentProvider().refund({ providerReference: payment.providerReference, amount });
  if (result.status === 'failed') {
    throw new AppError('The payment provider rejected the refund', 502);
  }
}

/**
 * Mirrors the Booking.status -> REFUNDED side effect through the same state machine
 * every other booking mutation uses (CLAUDE.md: "reject any transition not explicitly
 * allowed"). REFUNDED is only reachable from COMPLETED/DISPUTED - if the linked booking
 * is in some other status (still CONFIRMED, never got past PENDING_PAYMENT, ...), the
 * booking is intentionally left untouched rather than forcing an invalid transition; the
 * RefundRequest row is the source of truth that the money moved, not this display field.
 */
async function applyRefundedBookingStatusIfEligible(bookingId: string, actor: Actor, req?: Request): Promise<void> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { facility: { select: { companyId: true } } },
  });
  if (!booking) return;

  try {
    validateBookingStatusTransition(booking.status, BookingStatus.REFUNDED);
  } catch {
    return;
  }

  const updated = await prisma.booking.update({ where: { id: bookingId }, data: { status: BookingStatus.REFUNDED } });

  await AuditLogger.record({
    actor,
    action: 'booking.refund',
    entityType: 'Booking',
    entityId: bookingId,
    companyId: booking.facility.companyId,
    beforeState: { status: booking.status },
    afterState: { status: updated.status },
    req,
  });
}

async function notifyRefundProcessed(bookingId: string | null, amount: Prisma.Decimal) {
  if (!bookingId) return;
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, select: { driverId: true, bookingNumber: true } });
  if (!booking) return;

  await NotificationService.sendSafe({
    userId: booking.driverId,
    type: 'REFUND_PROCESSED',
    title: 'Refund processed',
    body: `Your refund of ${amount} ETB for booking ${booking.bookingNumber} has been processed.`,
    payload: { bookingId, bookingNumber: booking.bookingNumber, amount: amount.toNumber() },
  });
}

/**
 * Refund endpoint enforcing CLAUDE.md Rule #9:
 * Below threshold, direct approval; at/above threshold, creates a RefundRequest in
 * PENDING_APPROVAL requiring separate admin approval (two distinct actors/actions).
 */
export async function createRefundRequest(input: CreateRefundInput, req?: Request) {
  const payment = await prisma.payment.findUnique({
    where: { id: input.paymentId },
    include: { booking: { include: { facility: { select: { companyId: true, providerId: true } } } } },
  });
  if (!payment) {
    throw new AppError('Payment not found', 404);
  }
  if (payment.status !== PaymentStatus.SUCCESSFUL) {
    throw new AppError('Only successful payments can be refunded', 400);
  }
  if (payment.booking && input.actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(payment.booking.facility, input.actor);
  }

  const refundAmount = new Prisma.Decimal(input.amount);
  if (refundAmount.greaterThan(payment.amount)) {
    throw new AppError('Refund amount cannot exceed original payment amount', 400);
  }

  if (input.amount < env.REFUND_AUTO_APPROVE_LIMIT_ETB) {
    // Auto-approve refund directly below threshold
    await executeProviderRefund(payment, input.amount);

    const refundRequest = await prisma.refundRequest.create({
      data: {
        paymentId: payment.id,
        amount: refundAmount,
        reason: input.reason,
        status: 'APPROVED',
        requestedById: input.actor.id,
        reviewedById: input.actor.id,
        reviewedAt: new Date(),
      },
    });

    if (payment.bookingId) {
      await applyRefundedBookingStatusIfEligible(payment.bookingId, input.actor, req);
    }

    await AuditLogger.record({
      actor: input.actor,
      action: 'payment.refund_auto_approve',
      entityType: 'RefundRequest',
      entityId: refundRequest.id,
      afterState: { paymentId: payment.id, amount: input.amount },
      req,
    });

    await notifyRefundProcessed(payment.bookingId, refundAmount);

    return { refundRequest, status: 'APPROVED', autoApproved: true };
  }

  // At/above threshold: create pending approval request
  const refundRequest = await prisma.refundRequest.create({
    data: {
      paymentId: payment.id,
      amount: refundAmount,
      reason: input.reason,
      status: 'PENDING',
      requestedById: input.actor.id,
    },
  });

  await AuditLogger.record({
    actor: input.actor,
    action: 'payment.refund_request_create',
    entityType: 'RefundRequest',
    entityId: refundRequest.id,
    afterState: { paymentId: payment.id, amount: input.amount, status: 'PENDING' },
    req,
  });

  return { refundRequest, status: 'PENDING', autoApproved: false };
}

export async function approveRefundRequest(requestId: string, actor: Actor, req?: Request) {
  const refundRequest = await prisma.refundRequest.findUnique({
    where: { id: requestId },
    include: { payment: { include: { booking: { include: { facility: { select: { companyId: true, providerId: true } } } } } } },
  });
  if (!refundRequest) {
    throw new AppError('Refund request not found', 404);
  }
  if (refundRequest.status !== 'PENDING') {
    throw new AppError(`Refund request is already ${refundRequest.status}`, 400);
  }
  if (refundRequest.payment.booking && actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(refundRequest.payment.booking.facility, actor);
  }

  // Enforce Rule #9: Creator cannot approve their own high-value refund request!
  if (refundRequest.requestedById === actor.id) {
    throw new AppError('Rule #9 Violation: You cannot approve a refund request created by yourself. Separate admin approval required.', 403);
  }

  await executeProviderRefund(refundRequest.payment, refundRequest.amount.toNumber());

  const updated = await prisma.refundRequest.update({
    where: { id: requestId },
    data: {
      status: 'APPROVED',
      reviewedById: actor.id,
      reviewedAt: new Date(),
    },
  });

  if (refundRequest.payment.bookingId) {
    await applyRefundedBookingStatusIfEligible(refundRequest.payment.bookingId, actor, req);
  }

  await AuditLogger.record({
    actor,
    action: 'payment.refund_approve',
    entityType: 'RefundRequest',
    entityId: requestId,
    afterState: { status: 'APPROVED', reviewedById: actor.id },
    req,
  });

  await notifyRefundProcessed(refundRequest.payment.bookingId, refundRequest.amount);

  return updated;
}

export async function rejectRefundRequest(requestId: string, reason: string, actor: Actor, req?: Request) {
  const refundRequest = await prisma.refundRequest.findUnique({ where: { id: requestId } });
  if (!refundRequest) {
    throw new AppError('Refund request not found', 404);
  }
  if (refundRequest.status !== 'PENDING') {
    throw new AppError(`Refund request is already ${refundRequest.status}`, 400);
  }

  const updated = await prisma.refundRequest.update({
    where: { id: requestId },
    data: {
      status: 'REJECTED',
      reviewedById: actor.id,
      reviewedAt: new Date(),
      rejectionReason: reason,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'payment.refund_reject',
    entityType: 'RefundRequest',
    entityId: requestId,
    afterState: { status: 'REJECTED', rejectionReason: reason },
    req,
  });

  return updated;
}

export async function listRefundRequests(actor: Actor) {
  // Same scoping convention as listSettlements: a platform role (no companyId) sees
  // everything, a COMPANY_ADMIN sees only refund requests against their own company's
  // bookings/sessions - a payment with neither (shouldn't happen, DB-enforced) is
  // excluded rather than leaked to every company.
  const where: Prisma.RefundRequestWhereInput = actor.companyId
    ? { payment: { OR: [{ booking: { facility: { companyId: actor.companyId } } }, { session: { facility: { companyId: actor.companyId } } }] } }
    : {};

  return await prisma.refundRequest.findMany({
    where,
    include: {
      // Widened for the Financial Management page's enhanced refund queue (original
      // payment method was already here; booking/session nesting adds "linked booking
      // details" and "customer info" without a second round trip). Walk-in
      // (session-linked) refunds have a plate but no registered driver - there's
      // genuinely no phone number to show for those, not an omission.
      payment: {
        select: {
          id: true, amount: true, method: true, bookingId: true, sessionId: true,
          booking: { select: { id: true, bookingNumber: true, startTime: true, driver: { select: { id: true, name: true, phone: true } }, facility: { select: { id: true, name: true } } } },
          session: { select: { id: true, plateNumber: true, entryTime: true, facility: { select: { id: true, name: true } } } },
        },
      },
      requestedBy: { select: { id: true, name: true, role: true } },
      reviewedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Receipt generation service on successful payment and session close.
 */
export async function generateReceipt(paymentId: string) {
  const existing = await prisma.receipt.findUnique({ where: { paymentId } });
  if (existing) return existing;

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      booking: { include: { facility: true, driver: true, vehicle: true } },
      session: { include: { facility: true, vehicle: true } },
    },
  });
  if (!payment || payment.status !== PaymentStatus.SUCCESSFUL) {
    throw new AppError('Receipt can only be generated for successful payments', 400);
  }

  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randNum = Math.floor(1000 + Math.random() * 9000);
  const receiptNumber = `RCT-${dateStr}-${randNum}`;

  const metadata = {
    amount: payment.amount.toNumber(),
    currency: payment.currency,
    method: payment.method,
    facilityName: payment.booking?.facility.name ?? payment.session?.facility.name ?? 'Smart Parking Facility',
    vehiclePlate: payment.booking?.vehicle?.plateNumber ?? payment.session?.plateNumber ?? 'N/A',
    timestamp: payment.createdAt.toISOString(),
  };

  return await prisma.receipt.create({
    data: {
      paymentId: payment.id,
      receiptNumber,
      pdfUrl: `/receipts/${receiptNumber}.pdf`,
      metadata,
    },
  });
}

/** A receipt carries amount/plate/facility name - not something any authenticated user should be able to pull by guessing a paymentId. A driver may only fetch their own booking's receipt; staff must be company-scoped to the facility the payment/session belongs to. */
async function assertReceiptAccess(paymentId: string, actor: Actor): Promise<void> {
  if (actor.role === Role.SUPER_ADMIN) return;

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      booking: { select: { driverId: true, facility: { select: { companyId: true, providerId: true } } } },
      session: { select: { facility: { select: { companyId: true, providerId: true } } } },
    },
  });
  if (!payment) {
    throw new AppError('Payment not found', 404);
  }

  if (actor.role === Role.DRIVER) {
    if (payment.booking?.driverId !== actor.id) {
      throw new AppError('Unauthorized to access this receipt', 403);
    }
    return;
  }

  const facility = payment.booking?.facility ?? payment.session?.facility;
  if (!facility) {
    throw new AppError('Unauthorized to access this receipt', 403);
  }
  assertCompanyScope(facility, actor);
}

export async function getReceiptByPaymentId(paymentId: string, actor: Actor) {
  await assertReceiptAccess(paymentId, actor);

  const receipt = await prisma.receipt.findUnique({
    where: { paymentId },
    include: { payment: true },
  });
  if (!receipt) {
    // Generate lazily if payment is successful
    return await generateReceipt(paymentId);
  }
  return receipt;
}

/**
 * Settlement Calculation Service: Nightly/on-demand job computing per company per period:
 * gross bookings + walk-in revenue, minus platform commission, equals net operator payout.
 */
export async function calculateCompanySettlements(params: { periodStart: Date; periodEnd: Date; actor: Actor }, req?: Request) {
  const companies = await prisma.company.findMany({
    include: { facilities: { select: { id: true } } },
  });

  const settlements = [];
  for (const company of companies) {
    const facilityIds = company.facilities.map((f) => f.id);
    if (facilityIds.length === 0) continue;

    const payments = await prisma.payment.findMany({
      where: {
        status: PaymentStatus.SUCCESSFUL,
        createdAt: { gte: params.periodStart, lte: params.periodEnd },
        OR: [
          { booking: { facilityId: { in: facilityIds } } },
          { session: { facilityId: { in: facilityIds } } },
        ],
      },
    });

    const grossAmount = payments.reduce((sum, p) => sum + p.amount.toNumber(), 0);
    const commissionRate = company.commissionRate.toNumber(); // e.g. 0.10
    const commissionAmount = grossAmount * commissionRate;
    const netPayable = grossAmount - commissionAmount;

    const settlement = await prisma.settlement.create({
      data: {
        companyId: company.id,
        periodStart: params.periodStart,
        periodEnd: params.periodEnd,
        grossAmount: new Prisma.Decimal(grossAmount),
        commissionAmount: new Prisma.Decimal(commissionAmount),
        netPayable: new Prisma.Decimal(netPayable),
        status: 'PENDING',
      },
    });
    settlements.push(settlement);

    await AuditLogger.record({
      actor: params.actor,
      action: 'settlement.calculate',
      entityType: 'Settlement',
      entityId: settlement.id,
      afterState: { companyId: company.id, periodStart: params.periodStart, periodEnd: params.periodEnd, grossAmount, netPayable },
      req,
    });
  }

  return settlements;
}

export async function listSettlements(actor: Actor) {
  const where = actor.companyId ? { companyId: actor.companyId } : {};
  return await prisma.settlement.findMany({
    where,
    include: { company: { select: { id: true, name: true } }, settledBy: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function settleCompanyPayout(settlementId: string, actor: Actor, req?: Request) {
  const settlement = await prisma.settlement.findUnique({ where: { id: settlementId } });
  if (!settlement) throw new AppError('Settlement not found', 404);
  if (settlement.status === 'SETTLED') throw new AppError('Settlement is already settled', 400);

  const updated = await prisma.settlement.update({
    where: { id: settlementId },
    data: {
      status: 'SETTLED',
      settledAt: new Date(),
      settledById: actor.id,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'settlement.payout',
    entityType: 'Settlement',
    entityId: settlementId,
    afterState: { status: 'SETTLED', netPayable: settlement.netPayable.toNumber() },
    req,
  });

  return updated;
}

