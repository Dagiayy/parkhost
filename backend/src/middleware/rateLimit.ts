import { Request } from 'express';
import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { redis } from '../lib/redis';

type RedisSendReply = boolean | number | string | (boolean | number | string)[];
const call = redis.call.bind(redis) as (...args: string[]) => Promise<unknown>;

// Backed by Redis (not the default in-memory store) so limits are shared across every
// backend instance and survive a process restart - a single-instance in-memory counter
// would let an attacker reset their attempt count just by outlasting a redeploy.
//
// Final Redis key shape: ratelimit:{ip_or_user}:{endpoint}
// Each limiter needs its own Store instance - express-rate-limit's `init()` stores
// that limiter's windowMs on the store object, so sharing one instance across limiters
// with different windows would let the second `init()` silently clobber the first's.
function redisStore() {
  return new RedisStore({
    sendCommand: (...args: string[]) => call(...args) as Promise<RedisSendReply>,
    prefix: 'ratelimit:',
  });
}

// req.user isn't set yet at this point in the middleware chain (these limiters run
// before requireAuth), but keying by user id when it is available keeps the limit tied
// to the account rather than a NAT'd/shared IP for any future authenticated use.
function keyGenerator(endpoint: string) {
  return (req: Request) => `${req.user?.id ?? req.ip}:${endpoint}`;
}

/** Brute-force / credential-stuffing guard: 10 attempts per 15 minutes per IP on auth endpoints. */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: redisStore(),
  keyGenerator: keyGenerator('auth'),
  message: { error: 'TooManyRequests', message: 'Too many attempts. Try again later.' },
});

// Tighter than authRateLimiter: a 4-digit shift PIN has only 10,000 possible values, so
// even post-auth (this runs after requireAuth, keyed by the real user id, not IP - a
// shared gate terminal's IP would otherwise let one attendant's failed attempts count
// against a different attendant on the same device) it needs a much lower ceiling to
// resist brute force.
export const pinRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  store: redisStore(),
  keyGenerator: keyGenerator('pin'),
  message: { error: 'TooManyRequests', message: 'Too many PIN attempts. Try again later.' },
});

// Phone OTP is a 6-digit code (1,000,000 possible values, unlike the 4-digit shift PIN)
// but still gated tightly - this covers both the request and verify endpoints, keyed by
// user id since both run after requireAuth, so it also caps how many SMS "sends" one
// account can trigger in a window, not just brute-force attempts on the code itself.
export const otpRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  store: redisStore(),
  keyGenerator: keyGenerator('otp'),
  message: { error: 'TooManyRequests', message: 'Too many OTP attempts. Try again later.' },
});

export const globalRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  store: redisStore(),
  keyGenerator: keyGenerator('global'),
});

// /auth/refresh fires automatically on every page load/tab (AuthContext's mount effect)
// to exchange the httpOnly refresh cookie for a fresh access token - legitimate
// multi-tab/multi-app usage can easily trigger it more often than a human types a
// password. It was previously sharing authRateLimiter's 10/15min brute-force budget,
// which meant normal reload traffic could exhaust it and silently bounce a real session
// back to the login screen with no visible cause. Unlike /login, a refresh call requires
// already possessing a valid refresh-token cookie, so it isn't a credential-guessing
// vector - it only needs a ceiling against a runaway retry loop, not brute-force defense.
export const refreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  store: redisStore(),
  keyGenerator: keyGenerator('refresh'),
  message: { error: 'TooManyRequests', message: 'Too many refresh attempts. Try again later.' },
});

// Phase 13: tighter than globalRateLimiter specifically for the fully-public,
// unauthenticated facility-discovery endpoints (search, list, details, price-quote) -
// these need no account at all to hit, so they're the cheapest possible target for a
// scraper/bot, unlike everything else globalRateLimiter already covers at 120/min.
export const publicRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  store: redisStore(),
  keyGenerator: keyGenerator('public'),
  message: { error: 'TooManyRequests', message: 'Too many requests. Try again shortly.' },
});

// Phase 13: booking creation is capacity-sensitive in a way generic rate limiting
// doesn't capture - Rule #1 reserves a space *immediately* on creation, so even a
// well-under-120/min burst of PENDING_PAYMENT bookings can lock up a small facility's
// entire reservable pool for the 15-minute hold window. Keyed by user (runs after
// requireAuth), not IP - the actual scarce resource is one account creating many
// concurrent holds, not request volume from one address.
export const bookingCreateRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  store: redisStore(),
  keyGenerator: keyGenerator('booking-create'),
  message: { error: 'TooManyRequests', message: 'Too many booking attempts. Try again shortly.' },
});
