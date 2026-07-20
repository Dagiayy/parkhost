import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

interface SeedUser {
  email: string;
  password: string;
  name: string;
  role: Role;
}

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required env var ${key} for seeding`);
  return value;
}

async function upsertUser({ email, password, name, role }: SeedUser) {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, name, role, isActive: true },
    create: { email, passwordHash, name, role },
  });
  console.log(`Seeded ${role} -> ${user.email}`);
}

async function main() {
  const seedUsers: SeedUser[] = [
    {
      email: requireEnv('SEED_SUPER_ADMIN_EMAIL'),
      password: requireEnv('SEED_SUPER_ADMIN_PASSWORD'),
      name: 'System Admin',
      role: Role.SUPER_ADMIN,
    },
    {
      email: requireEnv('SEED_PROVIDER_EMAIL'),
      password: requireEnv('SEED_PROVIDER_PASSWORD'),
      name: 'John Provider',
      role: Role.PROVIDER,
    },
    {
      email: requireEnv('SEED_DRIVER_EMAIL'),
      password: requireEnv('SEED_DRIVER_PASSWORD'),
      name: 'Dana Driver',
      role: Role.DRIVER,
    },
  ];

  for (const user of seedUsers) {
    await upsertUser(user);
  }

  console.log('\nSeed complete. Dev credentials (rotate before any shared/prod use):');
  for (const u of seedUsers) {
    console.log(`  ${u.role.padEnd(12)} ${u.email} / ${u.password}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
