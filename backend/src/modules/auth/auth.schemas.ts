import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(1).max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const driverSignupSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8).max(200),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(1).max(30).optional(),
});

export type DriverSignupInput = z.infer<typeof driverSignupSchema>;

export const providerSignupSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8).max(200),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(1).max(30).optional(),
  companyName: z.string().trim().min(1).max(200),
});

export type ProviderSignupInput = z.infer<typeof providerSignupSchema>;

export const verifyPinSchema = z.object({
  pin: z.string().regex(/^\d{4}$/, 'PIN must be exactly 4 digits'),
});

export type VerifyPinInput = z.infer<typeof verifyPinSchema>;

export const verifyPhoneOtpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Code must be exactly 6 digits'),
});

export type VerifyPhoneOtpInput = z.infer<typeof verifyPhoneOtpSchema>;

// Self-service profile edit - deliberately excludes email/role/companyId. Email doubles
// as the login identifier (change-of-email needs its own re-verification flow, not
// built here); role/company changes go through the existing admin-gated endpoints
// (users.routes.ts) to keep the privilege-escalation checks in one place.
//
// Emergency contact fields allow an empty string through (unlike name/phone's .min(1)) -
// that's how the client clears a previously-set contact. auth.service.ts treats "key
// present, value empty" as "clear to null" and "key absent" as "leave unchanged."
export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().min(1).max(30).optional(),
  emergencyContactName: z.string().trim().max(100).optional(),
  emergencyContactPhone: z.string().trim().max(30).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8).max(200),
});

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
