import { Router } from 'express';
import {
  loginHandler,
  logoutHandler,
  meHandler,
  refreshHandler,
  signupDriverHandler,
  signupProviderHandler,
} from './auth.controller';
import { driverSignupSchema, loginSchema, providerSignupSchema } from './auth.schemas';
import { validateBody } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import { authRateLimiter } from '../../middleware/rateLimit';
import { asyncHandler } from '../../lib/asyncHandler';

export const authRouter = Router();

authRouter.post('/login', authRateLimiter, validateBody(loginSchema), asyncHandler(loginHandler));
authRouter.post(
  '/signup/driver',
  authRateLimiter,
  validateBody(driverSignupSchema),
  asyncHandler(signupDriverHandler),
);
authRouter.post(
  '/signup/provider',
  authRateLimiter,
  validateBody(providerSignupSchema),
  asyncHandler(signupProviderHandler),
);
authRouter.post('/refresh', authRateLimiter, asyncHandler(refreshHandler));
authRouter.post('/logout', asyncHandler(logoutHandler));
authRouter.get('/me', requireAuth, asyncHandler(meHandler));
