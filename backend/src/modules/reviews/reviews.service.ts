import { Request } from 'express';
import { BookingStatus, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger } from '../../lib/audit';
import { assertCompanyScope } from '../facilities/facilities.service';
import { CreateReviewInput, ReplyToReviewInput, ListFacilityReviewsQuery } from './reviews.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

const reviewInclude = {
  driver: { select: { id: true, name: true } },
  booking: { select: { id: true, bookingNumber: true } },
  repliedBy: { select: { id: true, name: true } },
} as const;

/** One review per COMPLETED booking, only by the driver who made it - CLAUDE.md's booking status list (§6) is the source of truth for "the stay actually happened." */
export async function createReview(bookingId: string, input: CreateReviewInput, actor: Actor, req?: Request) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { facility: { select: { id: true } } },
  });
  if (!booking) throw new AppError('Booking not found', 404);
  if (booking.driverId !== actor.id) throw new AppError('You can only review your own bookings', 403);
  if (booking.status !== BookingStatus.COMPLETED) {
    throw new AppError('Only completed bookings can be reviewed', 409);
  }

  const existing = await prisma.review.findUnique({ where: { bookingId } });
  if (existing) throw new AppError('This booking has already been reviewed', 409);

  const review = await prisma.review.create({
    data: {
      bookingId,
      facilityId: booking.facility.id,
      driverId: actor.id,
      rating: input.rating,
      comment: input.comment,
    },
    include: reviewInclude,
  });

  await AuditLogger.record({
    actor,
    action: 'review.create',
    entityType: 'Review',
    entityId: review.id,
    afterState: { bookingId, rating: input.rating },
    req,
  });

  return review;
}

export async function listFacilityReviews(facilityId: string, query: ListFacilityReviewsQuery) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId }, select: { id: true } });
  if (!facility) throw new AppError('Facility not found', 404);

  const where = { facilityId };
  const [reviews, total, aggregate] = await prisma.$transaction([
    prisma.review.findMany({
      where,
      include: reviewInclude,
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.review.count({ where }),
    prisma.review.aggregate({ where, _avg: { rating: true } }),
  ]);

  return {
    reviews,
    total,
    page: query.page,
    pageSize: query.pageSize,
    averageRating: aggregate._avg.rating ?? null,
  };
}

/** Admin user-profile page's Overview/Reviews - Review has a direct driverId, no join needed. */
export async function listDriverReviews(driverId: string) {
  return prisma.review.findMany({
    where: { driverId },
    include: { facility: { select: { id: true, name: true } }, booking: { select: { id: true, bookingNumber: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

/** Company-scoped like every other manager-side mutation (incidents.service.ts's getIncidentOrThrow is the same shape) - a manager can only reply to reviews left at their own facilities. */
export async function replyToReview(reviewId: string, input: ReplyToReviewInput, actor: Actor, req?: Request) {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    include: { facility: { select: { companyId: true, providerId: true } } },
  });
  if (!review) throw new AppError('Review not found', 404);
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(review.facility, actor);
  }

  const updated = await prisma.review.update({
    where: { id: reviewId },
    data: { reply: input.reply, repliedAt: new Date(), repliedById: actor.id },
    include: reviewInclude,
  });

  await AuditLogger.record({
    actor,
    action: 'review.reply',
    entityType: 'Review',
    entityId: reviewId,
    afterState: { reply: input.reply },
    req,
  });

  return updated;
}
