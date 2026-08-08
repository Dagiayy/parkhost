import { Request } from 'express';
import { Role, VehicleVerificationStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { CreateVehicleInput, UpdateVehicleInput, UpdateVehicleVerificationInput } from './vehicles.schemas';

type DriverActor = { id: string; role: Role };

async function getOwnVehicleOrThrow(driverId: string, vehicleId: string) {
  const vehicle = await prisma.vehicle.findFirst({ where: { id: vehicleId, driverId } });
  if (!vehicle) {
    throw new AppError('Vehicle not found', 404);
  }
  return vehicle;
}

async function assertPlateAvailable(driverId: string, plateNumber: string): Promise<void> {
  const existing = await prisma.vehicle.findUnique({
    where: { driverId_plateNumber: { driverId, plateNumber } },
  });
  if (existing) {
    throw new AppError('This vehicle is already on your account', 409);
  }
}

export async function createVehicle(driver: DriverActor, data: CreateVehicleInput, req: Request) {
  await assertPlateAvailable(driver.id, data.plateNumber);

  const existingCount = await prisma.vehicle.count({ where: { driverId: driver.id } });
  // The first vehicle a driver adds always becomes their default - otherwise the
  // booking flow (CLAUDE.md §3: Search -> Compare -> Reserve) would have nothing to
  // pre-select and every driver's very first booking would need an extra manual step.
  const makeDefault = existingCount === 0 || data.isDefault;

  const vehicle = await prisma.$transaction(async (tx) => {
    if (makeDefault) {
      await tx.vehicle.updateMany({ where: { driverId: driver.id, isDefault: true }, data: { isDefault: false } });
    }
    return tx.vehicle.create({
      data: {
        driverId: driver.id,
        plateNumber: data.plateNumber,
        vehicleType: data.vehicleType,
        model: data.model,
        color: data.color,
        isDefault: makeDefault,
      },
    });
  });

  await AuditLogger.record({
    actor: driver,
    action: 'vehicle.create',
    entityType: 'Vehicle',
    entityId: vehicle.id,
    afterState: {
      plateNumber: vehicle.plateNumber,
      vehicleType: vehicle.vehicleType,
      model: vehicle.model,
      color: vehicle.color,
      isDefault: vehicle.isDefault,
    },
    req,
  });

  return vehicle;
}

export async function listDriverVehicles(driverId: string) {
  return prisma.vehicle.findMany({
    where: { driverId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function updateVehicle(driver: DriverActor, vehicleId: string, data: UpdateVehicleInput, req: Request) {
  const before = await getOwnVehicleOrThrow(driver.id, vehicleId);

  if (data.plateNumber && data.plateNumber !== before.plateNumber) {
    await assertPlateAvailable(driver.id, data.plateNumber);
  }

  const updated = await prisma.vehicle.update({
    where: { id: vehicleId },
    data: {
      plateNumber: data.plateNumber,
      vehicleType: data.vehicleType,
      model: data.model,
      color: data.color,
    },
  });

  await AuditLogger.record({
    actor: driver,
    action: 'vehicle.update',
    entityType: 'Vehicle',
    entityId: vehicleId,
    beforeState: { plateNumber: before.plateNumber, vehicleType: before.vehicleType, model: before.model, color: before.color },
    afterState: { plateNumber: updated.plateNumber, vehicleType: updated.vehicleType, model: updated.model, color: updated.color },
    req,
  });

  return updated;
}

export async function deleteVehicle(driver: DriverActor, vehicleId: string, req: Request): Promise<void> {
  const before = await getOwnVehicleOrThrow(driver.id, vehicleId);

  // Booking.vehicleId is ON DELETE RESTRICT (a booking is a financial/audit record, not
  // disposable child data - see schema.prisma) - check first so this fails as a clean
  // 409, not a raw FK-violation 500 from the errorHandler's catch-all branch.
  const bookingCount = await prisma.booking.count({ where: { vehicleId } });
  if (bookingCount > 0) {
    throw new AppError('This vehicle has booking history and cannot be deleted', 409);
  }

  let promotedId: string | null = null;
  await prisma.$transaction(async (tx) => {
    await tx.vehicle.delete({ where: { id: vehicleId } });

    // Deleting the default vehicle must not leave the driver with none at all - the same
    // "there should always be exactly one default once you own at least one vehicle"
    // invariant createVehicle() establishes for the very first vehicle. Promote whichever
    // remaining vehicle was added most recently.
    if (before.isDefault) {
      const replacement = await tx.vehicle.findFirst({
        where: { driverId: driver.id },
        orderBy: { createdAt: 'desc' },
      });
      if (replacement) {
        await tx.vehicle.update({ where: { id: replacement.id }, data: { isDefault: true } });
        promotedId = replacement.id;
      }
    }
  });

  await AuditLogger.record({
    actor: driver,
    action: 'vehicle.delete',
    entityType: 'Vehicle',
    entityId: vehicleId,
    beforeState: { plateNumber: before.plateNumber, vehicleType: before.vehicleType, isDefault: before.isDefault },
    afterState: promotedId ? { promotedDefaultVehicleId: promotedId } : undefined,
    req,
  });
}

export async function setDefaultVehicle(driver: DriverActor, vehicleId: string, req: Request) {
  await getOwnVehicleOrThrow(driver.id, vehicleId);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.vehicle.updateMany({ where: { driverId: driver.id, isDefault: true }, data: { isDefault: false } });
    return tx.vehicle.update({ where: { id: vehicleId }, data: { isDefault: true } });
  });

  await AuditLogger.record({
    actor: driver,
    action: 'vehicle.set_default',
    entityType: 'Vehicle',
    entityId: vehicleId,
    afterState: { isDefault: true },
    req,
  });

  return updated;
}

/**
 * Admin/support view across every driver's vehicles - the counterpart to
 * listDriverVehicles's self-service scoping. Role-gated only (vehicles.routes.ts), not
 * permission-gated: none of the 8 Permission enum values (CLAUDE.md §5) map to "review
 * a driver's vehicle", so this follows the same role-only precedent as the
 * incidents/reviews moderation endpoints rather than inventing a 9th permission.
 */
export async function listVehiclesForAdmin(filter?: { verificationStatus?: VehicleVerificationStatus }) {
  return prisma.vehicle.findMany({
    where: filter?.verificationStatus ? { verificationStatus: filter.verificationStatus } : undefined,
    include: { driver: { select: { id: true, name: true, phone: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateVehicleVerification(
  vehicleId: string,
  admin: { id: string; role: Role },
  data: UpdateVehicleVerificationInput,
  req: Request,
) {
  const before = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!before) {
    throw new AppError('Vehicle not found', 404);
  }

  const updated = await prisma.vehicle.update({
    where: { id: vehicleId },
    data: { verificationStatus: data.verificationStatus },
  });

  await AuditLogger.record({
    actor: admin,
    action: 'vehicle.verification_update',
    entityType: 'Vehicle',
    entityId: vehicleId,
    beforeState: { verificationStatus: before.verificationStatus },
    afterState: { verificationStatus: updated.verificationStatus },
    req,
  });

  return updated;
}
