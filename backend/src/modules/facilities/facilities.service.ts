import { Request } from 'express';
import { FacilityStatus, OperationalStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { assertCompanyActive } from '../companies/companies.service';
import * as capacityService from '../capacity/capacity.service';

export interface CreateFacilityDto {
  companyId?: string;
  name: string;
  description?: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  landmarks?: string;
  entranceLocations?: Record<string, unknown>;
  entrancePhotos?: string[];
  operatingHours?: Record<string, unknown>;
  acceptedVehicleTypes?: string[];
  securityInfo?: Record<string, unknown>;
  rules?: string;
  totalCapacity: number;
  reservableCapacity: number;
  walkinCapacity: number;
  pricePerHour: number;
}

const facilityInclude = {
  company: { select: { id: true, name: true, status: true } },
  provider: { select: { id: true, name: true, email: true, phone: true } },
} as const;

export async function createFacility(actor: { id: string; role: Role }, data: CreateFacilityDto, req: Request) {
  if (data.reservableCapacity + data.walkinCapacity !== data.totalCapacity) {
    throw new AppError('reservableCapacity + walkinCapacity must equal totalCapacity', 400);
  }

  // A SUPER_ADMIN may assign a facility straight to any company; anyone else always
  // registers a facility under their own company.
  let companyId = data.companyId;
  if (!companyId || actor.role !== Role.SUPER_ADMIN) {
    const user = await prisma.user.findUnique({ where: { id: actor.id }, select: { companyId: true } });
    if (!user?.companyId) {
      throw new AppError('Your account has no company on record', 409);
    }
    companyId = user.companyId;
  }
  if (!companyId) {
    throw new AppError('A companyId is required to create a facility', 400);
  }

  await assertCompanyActive(companyId);

  const facility = await prisma.facility.create({
    data: {
      providerId: actor.id,
      companyId,
      name: data.name,
      description: data.description,
      address: data.address,
      city: data.city,
      latitude: data.latitude,
      longitude: data.longitude,
      landmarks: data.landmarks,
      entranceLocations: (data.entranceLocations as Prisma.InputJsonValue) ?? undefined,
      entrancePhotos: data.entrancePhotos ?? [],
      operatingHours: (data.operatingHours as Prisma.InputJsonValue) ?? undefined,
      acceptedVehicleTypes: data.acceptedVehicleTypes ?? ['SMALL_CAR', 'SEDAN', 'SUV'],
      securityInfo: (data.securityInfo as Prisma.InputJsonValue) ?? undefined,
      rules: data.rules,
      totalCapacity: data.totalCapacity,
      reservableCapacity: data.reservableCapacity,
      walkinCapacity: data.walkinCapacity,
      reservableOccupied: 0,
      walkinOccupied: 0,
      pricePerHour: data.pricePerHour,
      status: FacilityStatus.PENDING,
      operationalStatus: OperationalStatus.ACTIVE,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'facility.create',
    entityType: 'Facility',
    entityId: facility.id,
    companyId,
    afterState: { name: facility.name, status: facility.status, totalCapacity: facility.totalCapacity },
    req,
  });

  return facility;
}

export async function listFacilities(
  user?: { id: string; role: Role; companyId?: string | null },
  filters?: { status?: FacilityStatus; city?: string },
) {
  if (!user || user.role === Role.DRIVER) {
    return prisma.facility.findMany({
      where: {
        status: FacilityStatus.APPROVED,
        operationalStatus: OperationalStatus.ACTIVE,
        city: filters?.city ? { contains: filters.city, mode: 'insensitive' } : undefined,
      },
      include: { company: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  if (user.role === Role.SUPER_ADMIN) {
    return prisma.facility.findMany({
      where: {
        status: filters?.status ?? undefined,
        city: filters?.city ? { contains: filters.city, mode: 'insensitive' } : undefined,
      },
      include: {
        company: { select: { id: true, name: true } },
        provider: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // COMPANY_ADMIN / ONFIELD_ATTENDANT: facilities they created, or that belong to their company
  return prisma.facility.findMany({
    where: {
      OR: [{ providerId: user.id }, user.companyId ? { companyId: user.companyId } : {}],
    },
    include: { company: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getFacilityById(facilityId: string) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId }, include: facilityInclude });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }

  const liveCapacity = await capacityService.getFacilityCapacity(facilityId);
  return { ...facility, liveCapacity };
}

async function getFacilityOrThrow(facilityId: string) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  return facility;
}

/** "Within their company scope" (CLAUDE.md's manager-edit requirement) - a SUPER_ADMIN bypasses this entirely. */
function assertCompanyScope(facility: { companyId: string | null; providerId: string }, actor: { id: string; role: Role; companyId?: string | null }) {
  if (actor.role === Role.SUPER_ADMIN) return;
  const inScope = (facility.companyId && facility.companyId === actor.companyId) || facility.providerId === actor.id;
  if (!inScope) {
    throw new AppError('Unauthorized to modify this facility', 403);
  }
}

export async function updateFacility(
  facilityId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  data: Partial<CreateFacilityDto>,
  req: Request,
) {
  const facility = await getFacilityOrThrow(facilityId);
  assertCompanyScope(facility, actor);

  // Reassigning which company a facility belongs to is an admin action ("Admin creates/
  // edits facilities and assigns them to companies") - a manager edits their own
  // facility's details, never its company.
  if (data.companyId !== undefined && actor.role !== Role.SUPER_ADMIN) {
    throw new AppError('Only a super admin can reassign a facility to a different company', 403);
  }
  if (data.companyId) {
    await assertCompanyActive(data.companyId);
  }

  const newTotal = data.totalCapacity ?? facility.totalCapacity;
  const newReservable = data.reservableCapacity ?? facility.reservableCapacity;
  const newWalkin = data.walkinCapacity ?? facility.walkinCapacity;

  if (newReservable + newWalkin !== newTotal) {
    throw new AppError('reservableCapacity + walkinCapacity must equal totalCapacity', 400);
  }
  if (newReservable < facility.reservableOccupied) {
    throw new AppError(`Cannot reduce reservableCapacity below current occupied count (${facility.reservableOccupied})`, 409);
  }
  if (newWalkin < facility.walkinOccupied) {
    throw new AppError(`Cannot reduce walkinCapacity below current occupied count (${facility.walkinOccupied})`, 409);
  }

  const updated = await prisma.facility.update({
    where: { id: facilityId },
    data: {
      companyId: data.companyId ?? undefined,
      name: data.name ?? undefined,
      description: data.description ?? undefined,
      address: data.address ?? undefined,
      city: data.city ?? undefined,
      latitude: data.latitude ?? undefined,
      longitude: data.longitude ?? undefined,
      landmarks: data.landmarks ?? undefined,
      entranceLocations: (data.entranceLocations as Prisma.InputJsonValue) ?? undefined,
      entrancePhotos: data.entrancePhotos ?? undefined,
      operatingHours: (data.operatingHours as Prisma.InputJsonValue) ?? undefined,
      acceptedVehicleTypes: data.acceptedVehicleTypes ?? undefined,
      securityInfo: (data.securityInfo as Prisma.InputJsonValue) ?? undefined,
      rules: data.rules ?? undefined,
      totalCapacity: newTotal,
      reservableCapacity: newReservable,
      walkinCapacity: newWalkin,
      pricePerHour: data.pricePerHour ?? undefined,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'facility.update',
    entityType: 'Facility',
    entityId: facilityId,
    companyId: updated.companyId,
    beforeState: { companyId: facility.companyId, totalCapacity: facility.totalCapacity },
    afterState: { updatedFields: Object.keys(data) },
    req,
  });

  return updated;
}

export async function updateFacilityStatus(
  facilityId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  statusData: { status?: FacilityStatus; rejectionReason?: string; operationalStatus?: OperationalStatus },
  req: Request,
) {
  const facility = await getFacilityOrThrow(facilityId);

  // Approve/reject/suspend is an admin-approval action - never company-scoped.
  if (statusData.status && actor.role !== Role.SUPER_ADMIN) {
    throw new AppError('Only a super admin can approve, reject, or suspend a facility', 403);
  }
  // The operational open/full/closed/maintenance toggle is a day-to-day manager action -
  // company-scoped like updateFacility.
  if (statusData.operationalStatus) {
    assertCompanyScope(facility, actor);
  }

  const updated = await prisma.facility.update({
    where: { id: facilityId },
    data: {
      status: statusData.status ?? undefined,
      rejectionReason: statusData.rejectionReason ?? undefined,
      operationalStatus: statusData.operationalStatus ?? undefined,
      reviewedById: statusData.status ? actor.id : undefined,
      reviewedAt: statusData.status ? new Date() : undefined,
    },
  });

  const action =
    statusData.status === FacilityStatus.APPROVED
      ? 'facility.approve'
      : statusData.status === FacilityStatus.REJECTED
        ? 'facility.reject'
        : statusData.status === FacilityStatus.SUSPENDED
          ? 'facility.suspend'
          : 'facility.operational_status_update';

  await AuditLogger.record({
    actor,
    action,
    entityType: 'Facility',
    entityId: facilityId,
    companyId: updated.companyId,
    beforeState: { status: facility.status, operationalStatus: facility.operationalStatus },
    afterState: { status: updated.status, operationalStatus: updated.operationalStatus, rejectionReason: statusData.rejectionReason },
    req,
  });

  return updated;
}
