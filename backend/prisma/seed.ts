import { randomUUID } from 'crypto';
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const permissionsPath = fs.existsSync(path.join(__dirname, '../dist/lib/permissions.js'))
  ? '../dist/lib/permissions'
  : '../src/lib/permissions';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { setDefaultPermissions } = require(permissionsPath);

const prisma = new PrismaClient();

interface SeedUser {
  email: string;
  password: string;
  name: string;
  role: Role;
  companyId?: string;
}

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required env var ${key} for seeding`);
  return value;
}

async function upsertUser({ email, password, name, role, companyId }: SeedUser): Promise<void> {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, name, role, companyId, isActive: true },
    create: { email, passwordHash, name, role, companyId },
  });
  await setDefaultPermissions(prisma, user.id, role);
  console.log(`Seeded ${role} -> ${user.email}`);
}

/**
 * COMPANY_ADMIN and its owned Company are circular (User.companyId -> Company.id,
 * Company.ownerId -> User.id), and User_role_companyId_check means the User row can
 * never legally exist with role=COMPANY_ADMIN and companyId=NULL, not even momentarily.
 * Mirrors auth.service.ts's signupProvider: pre-generate the Company id, set it on the
 * User in the same insert, create the Company in the same transaction - relies on
 * User.companyId's FK being DEFERRABLE INITIALLY DEFERRED (migration 20260726091500).
 */
async function upsertCompanyAdmin(user: Omit<SeedUser, 'companyId'>, companyName: string): Promise<string> {
  const passwordHash = await bcrypt.hash(user.password, 12);

  const existing = await prisma.user.findUnique({ where: { email: user.email } });
  const companyId = existing?.companyId ?? randomUUID();

  await prisma.$transaction(async (tx) => {
    const created = await tx.user.upsert({
      where: { email: user.email },
      update: { passwordHash, name: user.name, role: user.role, companyId, isActive: true },
      create: { email: user.email, passwordHash, name: user.name, role: user.role, companyId },
    });
    await tx.company.upsert({
      where: { id: companyId },
      update: { name: companyName },
      create: { id: companyId, name: companyName, ownerId: created.id },
    });
    await setDefaultPermissions(tx, created.id, user.role);
  });

  console.log(`Seeded ${user.role} -> ${user.email} (owns company ${companyId})`);
  return companyId;
}

async function main() {
  const companyId = await upsertCompanyAdmin(
    {
      email: requireEnv('SEED_PROVIDER_EMAIL'),
      password: requireEnv('SEED_PROVIDER_PASSWORD'),
      name: 'John CompanyAdmin',
      role: Role.COMPANY_ADMIN,
    },
    'Downtown Parking Co.',
  );

  const seedUsers: SeedUser[] = [
    {
      email: requireEnv('SEED_SUPER_ADMIN_EMAIL'),
      password: requireEnv('SEED_SUPER_ADMIN_PASSWORD'),
      name: 'System Admin',
      role: Role.SUPER_ADMIN,
    },
    {
      email: requireEnv('SEED_DRIVER_EMAIL'),
      password: requireEnv('SEED_DRIVER_PASSWORD'),
      name: 'Dana Driver',
      role: Role.DRIVER,
    },
    {
      email: requireEnv('SEED_ATTENDANT_EMAIL'),
      password: requireEnv('SEED_ATTENDANT_PASSWORD'),
      name: 'Gate Guard Alex',
      role: Role.ONFIELD_ATTENDANT,
      companyId,
    },
    // Admin Dashboard roles (CLAUDE.md §5) - stubbed now, unused until Phase 13. Seeded
    // as real, loginable accounts so the role formalization is actually testable end to
    // end, not just present in the enum.
    {
      email: requireEnv('SEED_OPS_ADMIN_EMAIL'),
      password: requireEnv('SEED_OPS_ADMIN_PASSWORD'),
      name: 'Olivia OpsAdmin',
      role: Role.OPS_ADMIN,
    },
    {
      email: requireEnv('SEED_FINANCE_ADMIN_EMAIL'),
      password: requireEnv('SEED_FINANCE_ADMIN_PASSWORD'),
      name: 'Frank FinanceAdmin',
      role: Role.FINANCE_ADMIN,
    },
    {
      email: requireEnv('SEED_SUPPORT_AGENT_EMAIL'),
      password: requireEnv('SEED_SUPPORT_AGENT_PASSWORD'),
      name: 'Sara SupportAgent',
      role: Role.SUPPORT_AGENT,
    },
    {
      email: requireEnv('SEED_ONBOARDING_OFFICER_EMAIL'),
      password: requireEnv('SEED_ONBOARDING_OFFICER_PASSWORD'),
      name: 'Omar OnboardingOfficer',
      role: Role.ONBOARDING_OFFICER,
    },
    {
      email: requireEnv('SEED_REPORTING_ONLY_EMAIL'),
      password: requireEnv('SEED_REPORTING_ONLY_PASSWORD'),
      name: 'Rita ReportingOnly',
      role: Role.REPORTING_ONLY,
    },
  ];

  for (const user of seedUsers) {
    await upsertUser(user);
  }

  // Seed Sample Facilities for Company
  const provider = await prisma.user.findUnique({ where: { email: requireEnv('SEED_PROVIDER_EMAIL') } });
  if (provider && companyId) {
    const facilitiesData = [
      {
        id: 'a1a1a1a1-0000-4000-8000-000000000101',
        name: 'Bole Medhanealem Plaza Parking',
        description: 'Prime underground and outdoor parking near Bole Medhanealem Church.',
        address: 'Bole Road, Sub City Bole',
        city: 'Addis Ababa',
        latitude: 8.995,
        longitude: 38.788,
        totalCapacity: 150,
        reservableCapacity: 100,
        walkinCapacity: 50,
        pricePerHour: 30.00,
        status: 'APPROVED' as const,
        operationalStatus: 'ACTIVE' as const,
      },
      {
        id: 'a1a1a1a1-0000-4000-8000-000000000102',
        name: 'Meskel Square Hub Lot',
        description: 'Large surface parking lot in central Addis Ababa.',
        address: 'Meskel Square, Kirkos',
        city: 'Addis Ababa',
        latitude: 9.010,
        longitude: 38.761,
        totalCapacity: 300,
        reservableCapacity: 200,
        walkinCapacity: 100,
        pricePerHour: 25.00,
        status: 'APPROVED' as const,
        operationalStatus: 'ACTIVE' as const,
      },
      {
        id: 'a1a1a1a1-0000-4000-8000-000000000103',
        name: 'Piazza Central Garage',
        description: 'Multi-story secure garage with 24/7 security guard.',
        address: 'Piazza, Arada',
        city: 'Addis Ababa',
        latitude: 9.035,
        longitude: 38.752,
        totalCapacity: 80,
        reservableCapacity: 50,
        walkinCapacity: 30,
        pricePerHour: 35.00,
        status: 'APPROVED' as const,
        operationalStatus: 'ACTIVE' as const,
      },
    ];

    for (const fac of facilitiesData) {
      await prisma.facility.upsert({
        where: { id: fac.id },
        update: { ...fac, companyId, providerId: provider.id },
        create: { ...fac, companyId, providerId: provider.id },
      });

      await prisma.facilityPricing.upsert({
        where: { facilityId: fac.id },
        update: { hourlyRate: fac.pricePerHour, overstayChargePerHour: fac.pricePerHour * 1.5 },
        create: { facilityId: fac.id, hourlyRate: fac.pricePerHour, overstayChargePerHour: fac.pricePerHour * 1.5 },
      });
    }
    console.log('Seeded 3 Sample Facilities & Pricing.');

    // Seed Sample Vehicles & Bookings for Driver
    const driver = await prisma.user.findUnique({ where: { email: requireEnv('SEED_DRIVER_EMAIL') } });
    if (driver) {
      const vehicle = await prisma.vehicle.upsert({
        where: { driverId_plateNumber: { driverId: driver.id, plateNumber: 'AA-2-B12345' } },
        update: { vehicleType: 'SEDAN', isDefault: true },
        create: { driverId: driver.id, plateNumber: 'AA-2-B12345', vehicleType: 'SEDAN', isDefault: true },
      });

      // Seed DailyFacilityStats for past 30 days
      const today = new Date();
      for (let i = 0; i < 30; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dateObj = new Date(dateStr);

        for (const fac of facilitiesData) {
          const bookingsCreated = Math.floor(Math.random() * 25) + 10;
          const completedBookings = Math.floor(bookingsCreated * 0.85);
          const grossRevenue = completedBookings * Number(fac.pricePerHour) * 2;

          await prisma.dailyFacilityStats.upsert({
            where: { facilityId_date: { facilityId: fac.id, date: dateObj } },
            update: {
              bookingsCreated,
              bookingsCompleted: completedBookings,
              bookingsCancelled: 2,
              bookingsNoShow: 1,
              walkIns: 5,
              revenueGross: grossRevenue,
              occupancyMinutes: 240,
              totalCapacitySnapshot: fac.totalCapacity,
            },
            create: {
              facilityId: fac.id,
              date: dateObj,
              bookingsCreated,
              bookingsCompleted: completedBookings,
              bookingsCancelled: 2,
              bookingsNoShow: 1,
              walkIns: 5,
              revenueGross: grossRevenue,
              occupancyMinutes: 240,
              totalCapacitySnapshot: fac.totalCapacity,
            },
          });
        }
      }
      console.log('Seeded 30 days of DailyFacilityStats for dashboards.');
    }
  }

  console.log('\nSeed complete. Dev credentials (rotate before any shared/prod use):');
  console.log(`  ${'COMPANY_ADMIN'.padEnd(20)} ${requireEnv('SEED_PROVIDER_EMAIL')} / ${requireEnv('SEED_PROVIDER_PASSWORD')}`);
  for (const u of seedUsers) {
    console.log(`  ${u.role.padEnd(20)} ${u.email} / ${u.password}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    // setDefaultPermissions transitively opens the shared Redis connection (see
    // lib/redis.ts, now used for permission-cache invalidation) - that connection has no
    // other owner in a one-off script like this and keeps its socket handle open forever,
    // so the process never exits on its own. Docker's startup chain is literally
    // `migrate deploy && prisma:seed && node dist/server.js` - without an explicit exit
    // here, seeding "completing" (all console.log output printed) never actually lets the
    // shell move on to starting the server.
    process.exit(0);
  });
