import { Request } from 'express';
import { Role, SpotStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { entrancePhotoKey, getStorageProvider } from '../../lib/storage';
import { enqueue } from '../../lib/queue';
import { assertCompanyActive } from '../companies/company.service';
import { CreateParkingSpotInput } from './parkingSpot.schemas';

// A queue outage should never block an admin's approve/reject action - same resilience
// contract as AuditLogger.record(): log and move on, don't let a Redis hiccup fail the request.
async function notifyProviderSafely(to: string, subject: string, message: string): Promise<void> {
  try {
    await enqueue('notification-delivery', 'parking-spot-review', { channel: 'in_app', to, subject, message });
  } catch (err) {
    logger.error({ err }, 'Failed to enqueue notification-delivery job');
  }
}

const providerSelect = { id: true, name: true, email: true, companyId: true } as const;

export async function createParkingSpot(
  actor: { id: string; role: Role },
  companyId: string,
  input: CreateParkingSpotInput,
  req: Request,
) {
  await assertCompanyActive(companyId);
  const spot = await prisma.parkingSpot.create({
    // All capacity starts reservable - carving out a walk-in pool is a deliberate
    // provider action, not the default (see capacity.service.ts for pool semantics).
    data: { ...input, providerId: actor.id, status: SpotStatus.PENDING, reservableCapacity: input.totalSlots },
  });

  await AuditLogger.record({
    actor,
    action: 'facility.create',
    entityType: 'Facility',
    entityId: spot.id,
    companyId,
    afterState: { title: spot.title, status: spot.status, totalSlots: spot.totalSlots },
    req,
  });

  return spot;
}

export async function listSpotsForProvider(providerId: string) {
  return prisma.parkingSpot.findMany({
    where: { providerId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listSpotsForAdmin(status?: SpotStatus) {
  return prisma.parkingSpot.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: 'asc' },
    include: { provider: { select: providerSelect } },
  });
}

export async function getSpotForAdmin(id: string) {
  const spot = await prisma.parkingSpot.findUnique({
    where: { id },
    include: { provider: { select: providerSelect } },
  });
  if (!spot) {
    throw new AppError('Parking spot not found', 404);
  }
  return spot;
}

async function getPendingSpotOrThrow(id: string) {
  const spot = await prisma.parkingSpot.findUnique({ where: { id } });
  if (!spot) {
    throw new AppError('Parking spot not found', 404);
  }
  if (spot.status !== SpotStatus.PENDING) {
    throw new AppError(`Only pending spots can be reviewed - this spot is ${spot.status}`, 409);
  }
  return spot;
}

export async function approveParkingSpot(id: string, admin: { id: string; role: Role }, req: Request) {
  const before = await getPendingSpotOrThrow(id);

  const updated = await prisma.parkingSpot.update({
    where: { id },
    data: {
      status: SpotStatus.APPROVED,
      reviewedById: admin.id,
      reviewedAt: new Date(),
      rejectionReason: null,
    },
    include: { provider: { select: providerSelect } },
  });

  await AuditLogger.record({
    actor: admin,
    action: 'facility.approve',
    entityType: 'Facility',
    entityId: id,
    companyId: updated.provider.companyId,
    beforeState: { status: before.status },
    afterState: { status: updated.status },
    req,
  });
  await notifyProviderSafely(
    updated.provider.email,
    'Parking spot approved',
    `Your parking spot "${updated.title}" has been approved and is now live.`,
  );
  return updated;
}

export async function rejectParkingSpot(id: string, admin: { id: string; role: Role }, reason: string, req: Request) {
  const before = await getPendingSpotOrThrow(id);

  const updated = await prisma.parkingSpot.update({
    where: { id },
    data: {
      status: SpotStatus.REJECTED,
      reviewedById: admin.id,
      reviewedAt: new Date(),
      rejectionReason: reason,
    },
    include: { provider: { select: providerSelect } },
  });

  await AuditLogger.record({
    actor: admin,
    action: 'facility.reject',
    entityType: 'Facility',
    entityId: id,
    companyId: updated.provider.companyId,
    beforeState: { status: before.status },
    afterState: { status: updated.status, rejectionReason: reason },
    req,
  });
  await notifyProviderSafely(
    updated.provider.email,
    'Parking spot rejected',
    `Your parking spot "${updated.title}" was not approved: ${reason}`,
  );
  return updated;
}

// Deliberately does not touch ParkingSpot.photos: that field currently stores a flat
// array of client-supplied URLs (see createParkingSpotSchema), while this returns a
// storage key + a signed URL that expires. Reconciling the two is the "ParkingSpot.photos
// migration" open question in planobjectstorage.md, not something to decide implicitly here.
export async function addEntrancePhoto(
  spotId: string,
  actor: { id: string; role: Role },
  companyId: string,
  file: Express.Multer.File,
  req: Request,
) {
  await assertCompanyActive(companyId);

  const spot = await prisma.parkingSpot.findUnique({ where: { id: spotId } });
  if (!spot) {
    throw new AppError('Parking spot not found', 404);
  }
  if (spot.providerId !== actor.id) {
    throw new AppError('You do not own this parking spot', 403);
  }

  const storage = getStorageProvider();
  const key = entrancePhotoKey(spot.id, file.originalname);
  await storage.putObject({ key, body: file.buffer, contentType: file.mimetype });
  const signedUrl = await storage.getSignedUrl(key);

  await AuditLogger.record({
    actor,
    action: 'facility.photo_upload',
    entityType: 'Facility',
    entityId: spot.id,
    companyId,
    afterState: { key },
    req,
  });

  return { key, signedUrl };
}
