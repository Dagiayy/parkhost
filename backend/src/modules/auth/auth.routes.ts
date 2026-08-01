import { Router } from 'express';
import { Role } from '@prisma/client';
import {
  changePasswordHandler,
  googleLoginHandler,
  listSessionsHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  refreshHandler,
  requestPhoneOtpHandler,
  revokeSessionHandler,
  signupDriverHandler,
  signupProviderHandler,
  updateProfileHandler,
  verifyPhoneOtpHandler,
  verifyPinHandler,
} from './auth.controller';
import {
  changePasswordSchema,
  driverSignupSchema,
  loginSchema,
  providerSignupSchema,
  updateProfileSchema,
  verifyPhoneOtpSchema,
  verifyPinSchema,
} from './auth.schemas';
import { validateBody } from '../../middleware/validate';
import { requireAuth, requireRole } from '../../middleware/auth';
import { authRateLimiter, otpRateLimiter, pinRateLimiter, refreshRateLimiter } from '../../middleware/rateLimit';
import { idempotent } from '../../middleware/idempotency';
import { asyncHandler } from '../../lib/asyncHandler';

export const authRouter = Router();

authRouter.post('/login', authRateLimiter, validateBody(loginSchema), asyncHandler(loginHandler));
authRouter.post('/google', authRateLimiter, asyncHandler(googleLoginHandler));
// Idempotency-Key matters here specifically: without it, a client that retries after a
// dropped response gets a confusing 409 "email already exists" on its own successful
// signup instead of a replay of the original 201 + session.
authRouter.post(
  '/signup/driver',
  authRateLimiter,
  idempotent(),
  validateBody(driverSignupSchema),
  asyncHandler(signupDriverHandler),
);
authRouter.post(
  '/signup/provider',
  authRateLimiter,
  idempotent(),
  validateBody(providerSignupSchema),
  asyncHandler(signupProviderHandler),
);
authRouter.post('/refresh', refreshRateLimiter, asyncHandler(refreshHandler));
authRouter.post('/logout', asyncHandler(logoutHandler));
authRouter.get('/me', requireAuth, asyncHandler(meHandler));
authRouter.patch('/me', requireAuth, validateBody(updateProfileSchema), asyncHandler(updateProfileHandler));
authRouter.post(
  '/change-password',
  requireAuth,
  authRateLimiter,
  idempotent(),
  validateBody(changePasswordSchema),
  asyncHandler(changePasswordHandler),
);

// Self-service device/session management ("security settings") - scoped to the
// caller's own sessions only, no admin permission needed.
authRouter.get('/sessions', requireAuth, asyncHandler(listSessionsHandler));
authRouter.delete('/sessions/:id', requireAuth, idempotent(), asyncHandler(revokeSessionHandler));

// Shift-start PIN confirmation - requireAuth runs first, so this is never a way to
// obtain a session, only to confirm one that already exists (see pin.service.ts).
// ONFIELD_ATTENDANT only: no other role has a pinHash to check against.
authRouter.post(
  '/pin/verify',
  requireAuth,
  requireRole(Role.ONFIELD_ATTENDANT),
  pinRateLimiter,
  validateBody(verifyPinSchema),
  asyncHandler(verifyPinHandler),
);

// Phone OTP verification (CLAUDE.md §7 Security: "Phone-number/OTP verification") -
// not role-restricted, since phone is an optional field on every role, not just DRIVER.
// idempotent() on request matters here too: a client retrying a dropped response
// shouldn't trigger a second SMS send for the same logical request.
authRouter.post(
  '/phone/otp/request',
  requireAuth,
  otpRateLimiter,
  idempotent(),
  asyncHandler(requestPhoneOtpHandler),
);
authRouter.post(
  '/phone/otp/verify',
  requireAuth,
  otpRateLimiter,
  validateBody(verifyPhoneOtpSchema),
  asyncHandler(verifyPhoneOtpHandler),
);
