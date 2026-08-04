import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // Business/deployment tier - deliberately separate from NODE_ENV. NODE_ENV picks
  // runtime behavior (log verbosity, dev-tool availability); APP_ENV picks which real
  // environment this is, which is what gates things like live payment credentials and
  // which object-storage bucket to use. Staging runs NODE_ENV=production (it should
  // behave like production) but APP_ENV=staging (it must never be trusted with
  // production secrets or a live mobile-money account).
  APP_ENV: z.enum(['local', 'staging', 'production']).default('local'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),
  CORS_ORIGINS: z.string().min(1, 'CORS_ORIGINS is required'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(7),
  // Phase 13 session expiration policy: JWT_REFRESH_TTL_DAYS is a *sliding* window (every
  // refresh renews it), so without a cap a session could stay alive forever via
  // continuous silent refresh - a real risk if a device/refresh-token is ever stolen.
  // This is the absolute cap, measured from DeviceSession.lastLoginAt (the last *real*
  // credentialed login, never a refresh) - past it, rotateRefreshToken refuses even a
  // structurally valid, unexpired refresh token and forces a fresh login.
  SESSION_MAX_AGE_DAYS: z.coerce.number().int().positive().default(90),
  COOKIE_DOMAIN: z.string().default('localhost'),
  COOKIE_SECURE: z
    .string()
    .default('false')
    .transform((v) => v === 'true'),

  // Object storage - see backend/src/lib/storage. "local" stores bytes in Postgres
  // (dev/test only); "cloud", "s3", and "supabase" all speak the real S3 API (MinIO for
  // small-scale testing, AWS S3 in production, Supabase Storage's S3-compatible endpoint
  // when the rest of the stack is already on Supabase) and differ only by the config
  // below, never by code - see s3StorageProvider.ts.
  STORAGE_PROVIDER: z.enum(['local', 'cloud', 's3', 'supabase']).default('local'),
  // Optional on purpose - unset resolves to `parkspot-uploads-${APP_ENV}` below, so
  // local/staging/production can never accidentally share a bucket just because someone
  // forgot to set this in one of the three env files.
  STORAGE_BUCKET: z.string().optional(),
  STORAGE_REGION: z.string().default('us-east-1'),
  STORAGE_ENDPOINT: z.string().optional(),
  STORAGE_FORCE_PATH_STYLE: z
    .string()
    .default('false')
    .transform((v) => v === 'true'),
  STORAGE_ACCESS_KEY_ID: z.string().optional(),
  STORAGE_SECRET_ACCESS_KEY: z.string().optional(),
  STORAGE_SIGNED_URL_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  // Signs the local backend's object URLs (HMAC) so it exercises the same time-limited,
  // tamper-proof shape as a real S3 presigned URL instead of serving objects unauthenticated.
  STORAGE_LOCAL_SIGNING_SECRET: z
    .string()
    .min(32, 'STORAGE_LOCAL_SIGNING_SECRET must be at least 32 characters')
    .default('dev-only-local-storage-signing-secret-CHANGE-THIS-0000000000'),

  // Background job queues (BullMQ, see backend/src/lib/queue). Defaults to the same
  // Redis as the app cache for local dev; production can point workers at a dedicated
  // Redis/Redis Cluster instance via QUEUE_REDIS_URL without touching queue code.
  QUEUE_REDIS_URL: z.string().optional(),
  // Namespaces every queue's Redis keys - lets multiple environments (or a shared
  // staging Redis) coexist without job/key collisions.
  QUEUE_PREFIX: z.string().default('parkspot'),

  // Payment provider (mobile money / bank) - see backend/src/lib/payments. "mock" is
  // the only real implementation today (no gateway is integrated yet); the fields below
  // exist now so wiring in a real provider later is a config change, not a schema
  // change. PAYMENT_MODE=live is refused outside APP_ENV=production below - staging
  // must always run against the provider's sandbox, never a live mobile-money account.
  PAYMENT_PROVIDER: z.enum(['mock', 'telebirr', 'chapa', 'santimpay']).default('mock'),
  PAYMENT_MODE: z.enum(['sandbox', 'live']).default('sandbox'),
  PAYMENT_API_KEY: z.string().optional(),
  PAYMENT_API_SECRET: z.string().optional(),
  PAYMENT_WEBHOOK_SECRET: z.string().optional(),
  // Rule #9: "refunds above a configurable threshold require administrative approval" -
  // this is that configuration knob (ETB). Below it, createRefundRequest auto-approves;
  // at/above it, a RefundRequest sits PENDING until a separate admin approves it.
  REFUND_AUTO_APPROVE_LIMIT_ETB: z.coerce.number().positive().default(500),

  // Error tracking (see lib/errorTracking.ts). Unset is a valid, safe choice - the
  // Sentry SDK no-ops without a DSN, so local dev needs nothing extra; errors still get
  // logged locally either way.
  SENTRY_DSN: z.string().optional(),

  // Google Gemini LLM API Key for dynamic natural language intent & reasoning
  GEMINI_API_KEY: z.string().optional(),

  // Supabase project backing Google OAuth (see auth.service.ts's loginWithGoogle).
  // The anon key is a publishable key by design (same value the web client embeds) -
  // it's what lets the backend call Supabase's GET /auth/v1/user to verify a session's
  // access token actually belongs to a real, signed Supabase session before trusting
  // the email it carries. Unset disables Google login entirely rather than falling back
  // to trusting client-supplied identity.
  SUPABASE_URL: z.string().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Environment validation failed - refusing to start');
}

export const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === 'production',
  corsOrigins: parsed.data.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean),
  // Every environment gets its own bucket without relying on someone to remember to set
  // STORAGE_BUCKET correctly in three separate env files (see plan doc: "each with its
  // own object storage bucket").
  storageBucket: parsed.data.STORAGE_BUCKET ?? `parkspot-uploads-${parsed.data.APP_ENV}`,
};

if (env.isProduction && env.APP_ENV === 'local') {
  throw new Error('Refusing to start with NODE_ENV=production and APP_ENV=local - this combination almost certainly means a misconfigured deploy.');
}

if (env.isProduction) {
  const insecureDefaults = ['dev-only-change-me-access-CHANGE-THIS-1234567890', 'dev-only-change-me-refresh-CHANGE-THIS-0987654321'];
  if (insecureDefaults.includes(env.JWT_ACCESS_SECRET) || insecureDefaults.includes(env.JWT_REFRESH_SECRET)) {
    throw new Error('Refusing to start in production with default JWT secrets. Set real secrets via your secrets manager.');
  }
  if (env.STORAGE_PROVIDER === 'local') {
    throw new Error(
      'Refusing to start in production with STORAGE_PROVIDER=local - objects would live in the primary Postgres instance. Set STORAGE_PROVIDER=s3.',
    );
  }
}

if (env.STORAGE_PROVIDER === 'cloud' || env.STORAGE_PROVIDER === 's3' || env.STORAGE_PROVIDER === 'supabase') {
  if (!env.STORAGE_ACCESS_KEY_ID || !env.STORAGE_SECRET_ACCESS_KEY) {
    throw new Error(`STORAGE_PROVIDER=${env.STORAGE_PROVIDER} requires STORAGE_ACCESS_KEY_ID and STORAGE_SECRET_ACCESS_KEY to be set`);
  }
}

// Supabase Storage's S3-compatible API requires path-style bucket addressing
// (https://<project-ref>.supabase.co/storage/v1/s3/<bucket>/<key>, not virtual-hosted
// style) - refuse to boot misconfigured rather than fail confusingly on the first upload.
if (env.STORAGE_PROVIDER === 'supabase' && !env.STORAGE_FORCE_PATH_STYLE) {
  throw new Error('STORAGE_PROVIDER=supabase requires STORAGE_FORCE_PATH_STYLE=true');
}

// The non-negotiable from the environments plan: staging (or local) must never be
// trusted with a live mobile-money account, no matter what PAYMENT_PROVIDER is set to.
if (env.PAYMENT_MODE === 'live') {
  if (env.APP_ENV !== 'production') {
    throw new Error(
      `Refusing to start with PAYMENT_MODE=live and APP_ENV=${env.APP_ENV} - live payment credentials are only ever valid in APP_ENV=production.`,
    );
  }
  if (!env.PAYMENT_API_KEY || !env.PAYMENT_API_SECRET) {
    throw new Error('PAYMENT_MODE=live requires PAYMENT_API_KEY and PAYMENT_API_SECRET to be set.');
  }
}

if (env.APP_ENV === 'production' && env.PAYMENT_PROVIDER === 'mock') {
  throw new Error('Refusing to start in APP_ENV=production with PAYMENT_PROVIDER=mock - no real payment provider is configured.');
}
