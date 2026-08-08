import { Request, Response } from 'express';
import * as authService from './auth.service';
import { resolveAvatarUrl, serializeSelfProfile } from './auth.service';
import { getDeviceInfo, listMyDeviceSessions, revokeMyDeviceSession, revokeOtherSessionsForCaller } from './deviceSession.service';
import { verifyShiftPin } from './pin.service';
import { requestPhoneOtp, verifyPhoneOtp } from './otp.service';
import { getUserPermissions } from '../../middleware/permission';
import {
  clearRefreshCookie,
  clearRoleHintCookie,
  getRefreshCookie,
  setRefreshCookie,
  setRoleHintCookie,
} from './cookies';
import { prisma } from '../../lib/prisma';
import { getCachedSession, invalidateCachedSession, setCachedSession } from '../../lib/sessionCache';

// Native mobile clients have no shared cookie jar, so they identify themselves with
// this header and get the refresh token back in the JSON body instead - it's their
// job to keep it in OS-level secure storage (Keychain/Keystore), not the cookie's.
function isMobileClient(req: Request): boolean {
  return req.get('x-client-type') === 'mobile';
}

function getPresentedRefreshToken(req: Request): string | undefined {
  return getRefreshCookie(req) ?? req.get('x-refresh-token') ?? undefined;
}

export async function loginHandler(req: Request, res: Response) {
  const { email, password } = req.body;
  const result = await authService.login(email, password, req);

  if (isMobileClient(req)) {
    return res.json({ accessToken: result.accessToken, refreshToken: result.refreshToken, user: result.user });
  }

  setRefreshCookie(res, result.refreshToken);
  setRoleHintCookie(res, result.user.role);
  res.json({ accessToken: result.accessToken, user: result.user });
}

export async function googleLoginHandler(req: Request, res: Response) {
  const { accessToken } = req.body;
  if (!accessToken) {
    return res.status(400).json({ error: 'BadRequest', message: 'Google access token is required' });
  }
  const result = await authService.loginWithGoogle({ accessToken }, req);

  if (isMobileClient(req)) {
    return res.json({ accessToken: result.accessToken, refreshToken: result.refreshToken, user: result.user });
  }

  setRefreshCookie(res, result.refreshToken);
  setRoleHintCookie(res, result.user.role);
  res.json({ accessToken: result.accessToken, user: result.user });
}

export async function signupDriverHandler(req: Request, res: Response) {
  const result = await authService.signupDriver(req.body, req);

  if (isMobileClient(req)) {
    return res.status(201).json({ accessToken: result.accessToken, refreshToken: result.refreshToken, user: result.user });
  }

  setRefreshCookie(res, result.refreshToken);
  setRoleHintCookie(res, result.user.role);
  res.status(201).json({ accessToken: result.accessToken, user: result.user });
}

export async function signupProviderHandler(req: Request, res: Response) {
  const result = await authService.signupProvider(req.body, req);

  if (isMobileClient(req)) {
    return res.status(201).json({ accessToken: result.accessToken, refreshToken: result.refreshToken, user: result.user });
  }

  setRefreshCookie(res, result.refreshToken);
  setRoleHintCookie(res, result.user.role);
  res.status(201).json({ accessToken: result.accessToken, user: result.user });
}

export async function refreshHandler(req: Request, res: Response) {
  const presented = getPresentedRefreshToken(req);
  if (!presented) {
    return res.status(401).json({ error: 'Unauthorized', message: 'Missing refresh token' });
  }
  const result = await authService.rotateRefreshToken(presented, req);

  if (isMobileClient(req)) {
    return res.json({ accessToken: result.accessToken, refreshToken: result.refreshToken, user: result.user });
  }

  setRefreshCookie(res, result.refreshToken);
  setRoleHintCookie(res, result.user.role);
  res.json({ accessToken: result.accessToken, user: result.user });
}

export async function logoutHandler(req: Request, res: Response) {
  const presented = getPresentedRefreshToken(req);
  await authService.logout(presented, req);
  clearRefreshCookie(res);
  clearRoleHintCookie(res);
  res.status(204).send();
}

export async function meHandler(req: Request, res: Response) {
  const { accessToken } = req.user!;

  const cached = await getCachedSession(accessToken).catch(() => null);
  if (cached) {
    return res.json({ user: cached });
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      phoneVerifiedAt: true,
      role: true,
      companyId: true,
      preferredLanguage: true,
      emergencyContactName: true,
      emergencyContactPhone: true,
      avatarUrl: true,
      createdAt: true,
    },
  });
  if (!user) {
    return res.status(404).json({ error: 'NotFound' });
  }

  const [permissionsSet, avatarUrl] = await Promise.all([getUserPermissions(user.id), resolveAvatarUrl(user.avatarUrl)]);
  const session = { ...user, avatarUrl, createdAt: user.createdAt.toISOString(), permissions: Array.from(permissionsSet) };
  await setCachedSession(accessToken, session).catch(() => undefined);
  res.json({ user: session });
}

export async function listSessionsHandler(req: Request, res: Response) {
  const sessions = await listMyDeviceSessions(req.user!.id);
  res.json({ sessions });
}

export async function revokeSessionHandler(req: Request, res: Response) {
  const session = await revokeMyDeviceSession(req.user!, req.params.id, req);
  res.json({ session });
}

export async function revokeOtherSessionsHandler(req: Request, res: Response) {
  const { deviceId } = getDeviceInfo(req);
  const result = await revokeOtherSessionsForCaller(req.user!, deviceId, req);
  res.json(result);
}

export async function revokeAllSessionsHandler(req: Request, res: Response) {
  await authService.revokeAllSessionsForCaller(req.user!, req);
  res.status(204).send();
}

export async function updateProfileHandler(req: Request, res: Response) {
  const user = await authService.updateOwnProfile(req.user!, req.body, req);
  await invalidateCachedSession(req.user!.accessToken);
  res.json({ user: await serializeSelfProfile(user) });
}

export async function changePasswordHandler(req: Request, res: Response) {
  await authService.changeOwnPassword(req.user!, req.body, req);
  res.status(204).send();
}

export async function uploadAvatarHandler(req: Request, res: Response) {
  if (!req.file) {
    return res.status(400).json({ error: 'ValidationError', message: 'A photo file is required (field name "photo")' });
  }
  const user = await authService.updateOwnAvatar(req.user!, req.file, req);
  await invalidateCachedSession(req.user!.accessToken);
  res.status(201).json({ user: await serializeSelfProfile(user) });
}

export async function removeAvatarHandler(req: Request, res: Response) {
  const user = await authService.removeOwnAvatar(req.user!, req);
  await invalidateCachedSession(req.user!.accessToken);
  res.json({ user: await serializeSelfProfile(user) });
}

export async function verifyPinHandler(req: Request, res: Response) {
  await verifyShiftPin(req.user!, req.body.pin, req);
  res.status(204).send();
}

export async function requestPhoneOtpHandler(req: Request, res: Response) {
  await requestPhoneOtp(req.user!, req);
  res.status(204).send();
}

export async function verifyPhoneOtpHandler(req: Request, res: Response) {
  await verifyPhoneOtp(req.user!, req.body.code, req);
  res.status(204).send();
}
