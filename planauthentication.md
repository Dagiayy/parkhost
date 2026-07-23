# Authentication & Role-Based Access Control — Full Implementation Plan

## Background & Current State

The ParkSpot platform has **4 distinct user roles** across **4 client applications** (web dashboard, mobile driver app, mobile attendant app, and a future-ready NestJS auth microservice). Today the backend has a partially working auth system, but it only recognises 3 roles (`SUPER_ADMIN`, `PROVIDER`, `DRIVER`) and **has no signup endpoint** — users are created exclusively through the seed script. All frontends currently mock authentication locally.

### What Already Exists (✅) vs What's Missing (❌)

| Layer | Exists | Missing |
|-------|--------|---------|
| Prisma schema with `User`, `RefreshToken`, `AuditLog` | ✅ | `ATTENDANT` role, `companyId`/`Company` model, phone number field, signup schema |
| Backend login (`POST /auth/login`) | ✅ | — |
| Backend token rotation (`POST /auth/refresh`) | ✅ | — |
| Backend logout (`POST /auth/logout`) | ✅ | — |
| Backend `GET /auth/me` | ✅ | Doesn't return `companyId` or phone |
| `requireAuth` + `requireRole` middleware | ✅ | Needs `ATTENDANT` in Role enum |
| Backend **signup** endpoint | ❌ | Must create for all 4 roles |
| Backend **user management** (admin CRUD) | ❌ | Super Admin creates/manages providers & attendants |
| Web `AuthContext` (mock only) | ✅ mock | Wire to real backend |
| Web login page | ✅ | Add signup page, password reset placeholder |
| Web `RoleGuard` + edge middleware | ✅ | Add `ATTENDANT` awareness (even though attendants don't use web) |
| Mobile driver `AuthApi` + `AuthController` | ✅ | Login is mocked — wire to real API, add signup screen |
| Mobile driver `TokenStorage` (flutter_secure_storage) | ✅ | — |
| Mobile attendant auth | ✅ mock PIN | Replace PIN-only mock with real backend auth + keep PIN as shift-start factor |
| NestJS `services/auth-service` | ✅ scaffold | Empty — not used yet; out of scope for now |
| Seed script for dev users | ✅ | Add `ATTENDANT` seed user |

---

## Open Questions

> [!IMPORTANT]
> **Company/Organization Model**: The plan introduces a `Company` model so that a Provider (parking spot manager) owns a company, and Attendants belong to that company. Is this the right structure, or should Providers directly manage Attendants without a formal Company entity?

> [!IMPORTANT]
> **Attendant Registration Flow**: Should attendants be able to self-register via the mobile app, or should only the Provider/Manager be able to create attendant accounts from their web dashboard? The plan below assumes **Manager-only creation** (attendants receive credentials from their manager), which is more secure for on-field staff.

> [!IMPORTANT]
> **Driver Signup Method**: The current mobile app shows a phone+OTP flow UI, but you said "no OTP for now." Should drivers sign up with **email + password** for now (matching the backend's current model), and we add phone+OTP later? The plan assumes email+password for MVP.

> [!IMPORTANT]
> **Super Admin Creation**: Super Admins should never self-register. The plan keeps them seed-only (or created by another Super Admin via the admin dashboard). Confirmed?

---

## Proposed Changes

### 1. Database Schema (Prisma)

#### [MODIFY] [schema.prisma](file:///d:/antigravity%20test/backend/prisma/schema.prisma)

```diff
 enum Role {
   SUPER_ADMIN
   PROVIDER
+  ATTENDANT
   DRIVER
 }

 model User {
   id           String   @id @default(uuid())
   email        String   @unique
   passwordHash String
   name         String
+  phone        String?  @unique
   role         Role
+  companyId    String?
+  company      Company? @relation(fields: [companyId], references: [id], onDelete: SetNull)
   isActive     Boolean  @default(true)
   createdAt    DateTime @default(now())
   updatedAt    DateTime @updatedAt

   refreshTokens RefreshToken[]
   auditLogs     AuditLog[]
   parkingSpots  ParkingSpot[] @relation("ProviderSpots")
   reviewedSpots ParkingSpot[] @relation("ReviewedSpots")
+  ownedCompany  Company?      @relation("CompanyOwner")

   @@index([role])
+  @@index([companyId])
 }

+model Company {
+  id        String   @id @default(uuid())
+  name      String
+  ownerId   String   @unique
+  owner     User     @relation("CompanyOwner", fields: [ownerId], references: [id], onDelete: Cascade)
+  members   User[]
+  createdAt DateTime @default(now())
+  updatedAt DateTime @updatedAt
+}
```

**Rationale**: The `Company` model ties a Provider (the owner/manager) to their Attendants (members). A Provider creates their company during signup. Attendants are assigned to it by the Provider. Drivers and Super Admins have `companyId = null`.

---

### 2. Backend — Auth Module Enhancements

#### [MODIFY] [auth.schemas.ts](file:///d:/antigravity%20test/backend/src/modules/auth/auth.schemas.ts)

Add signup validation schemas:

```typescript
// Driver self-signup
export const driverSignupSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8).max(200),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().optional(),
});

// Provider self-signup (creates company too)
export const providerSignupSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8).max(200),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().optional(),
  companyName: z.string().trim().min(1).max(200),
});
```

#### [MODIFY] [auth.service.ts](file:///d:/antigravity%20test/backend/src/modules/auth/auth.service.ts)

Add signup functions:

- `signupDriver(data, req)` — Creates a `DRIVER` user, hashes password, issues tokens, returns session.
- `signupProvider(data, req)` — Creates a `PROVIDER` user + `Company` in a transaction, hashes password, issues tokens.
- Both check for email uniqueness and throw `409 Conflict` if email already exists.
- Both record audit logs (`auth.signup.driver`, `auth.signup.provider`).

#### [MODIFY] [auth.controller.ts](file:///d:/antigravity%20test/backend/src/modules/auth/auth.controller.ts)

Add handlers:

- `signupDriverHandler` — validates body with `driverSignupSchema`, calls `signupDriver`, sets cookies/returns tokens.
- `signupProviderHandler` — validates body with `providerSignupSchema`, calls `signupProvider`, sets cookies/returns tokens.

#### [MODIFY] [auth.routes.ts](file:///d:/antigravity%20test/backend/src/modules/auth/auth.routes.ts)

```diff
+authRouter.post('/signup/driver', authRateLimiter, validateBody(driverSignupSchema), asyncHandler(signupDriverHandler));
+authRouter.post('/signup/provider', authRateLimiter, validateBody(providerSignupSchema), asyncHandler(signupProviderHandler));
```

---

### 3. Backend — User Management Module (New)

#### [NEW] `backend/src/modules/users/users.schemas.ts`

Validation for admin/provider user management operations.

#### [NEW] `backend/src/modules/users/users.service.ts`

- `createAttendant(providerUserId, data)` — Provider creates an attendant under their company.
  - Validates that the calling user is a `PROVIDER` and has a company.
  - Creates a `User` with role `ATTENDANT` and `companyId = provider.companyId`.
  - Sets a temporary password (or PIN, stored as bcrypt hash).
- `listCompanyMembers(companyId)` — List all attendants under a company.
- `deactivateUser(userId)` — Super Admin can deactivate any user; Provider can deactivate their own attendants.
- `listAllUsers(filters)` — Super Admin only: paginated list of all users.
- `updateUserRole(userId, newRole)` — Super Admin only.

#### [NEW] `backend/src/modules/users/users.controller.ts`

Handlers for the above, with proper `requireAuth` + `requireRole` guards.

#### [NEW] `backend/src/modules/users/users.routes.ts`

```typescript
// Provider-scoped: manage own attendants
usersRouter.post('/provider/attendants', requireAuth, requireRole('PROVIDER'), ...);
usersRouter.get('/provider/attendants', requireAuth, requireRole('PROVIDER'), ...);
usersRouter.patch('/provider/attendants/:id/deactivate', requireAuth, requireRole('PROVIDER'), ...);

// Admin-scoped: manage all users  
usersRouter.get('/admin/users', requireAuth, requireRole('SUPER_ADMIN'), ...);
usersRouter.patch('/admin/users/:id/deactivate', requireAuth, requireRole('SUPER_ADMIN'), ...);
usersRouter.patch('/admin/users/:id/role', requireAuth, requireRole('SUPER_ADMIN'), ...);
```

#### [MODIFY] [app.ts](file:///d:/antigravity%20test/backend/src/app.ts)

Register the new `usersRouter`:

```diff
+import { usersRouter } from './modules/users/users.routes';
 ...
+app.use('/api', usersRouter);
```

---

### 4. Backend — Update `/auth/me` & Token Payload

#### [MODIFY] [tokens.ts](file:///d:/antigravity%20test/backend/src/modules/auth/tokens.ts)

Include `companyId` in the access token payload so clients know which company the user belongs to:

```diff
 export interface AccessTokenPayload extends JwtPayload {
   sub: string;
   role: Role;
   email: string;
+  companyId?: string;
 }
```

#### [MODIFY] [auth.controller.ts](file:///d:/antigravity%20test/backend/src/modules/auth/auth.controller.ts)

Update `meHandler` to include `companyId` and `phone` in the response.

---

### 5. Backend — Seed Script Update

#### [MODIFY] [seed.ts](file:///d:/antigravity%20test/backend/prisma/seed.ts)

```diff
+    {
+      email: requireEnv('SEED_ATTENDANT_EMAIL'),
+      password: requireEnv('SEED_ATTENDANT_PASSWORD'),
+      name: 'Gate Guard Alex',
+      role: Role.ATTENDANT,
+    },
```

Add to `.env.example`:

```diff
+SEED_ATTENDANT_EMAIL="attendant@parkspot.com"
+SEED_ATTENDANT_PASSWORD="ChangeMe!Attendant123"
```

After seeding, link the attendant to the provider's company (post-seed script step or manual in Prisma Studio for dev).

---

### 6. Web Frontend — Wire Real Auth

#### [MODIFY] [AuthContext.tsx](file:///d:/antigravity%20test/apps/web/src/context/AuthContext.tsx)

Replace mock implementation with real API calls:

```diff
-  // MVP Frontend-only Mock: Simulate network delay
-  await new Promise(r => setTimeout(r, 1000));
-  ...mock user...
+  const data = await apiFetch<{ accessToken: string; user: AuthUser }>('/auth/login', {
+    method: 'POST',
+    body: JSON.stringify({ email, password }),
+  });
+  setAccessToken(data.accessToken);
+  setUser(data.user);
+  setStatus('authenticated');
+  return data.user;
```

Add `signup` method to context:

```typescript
signup: (data: SignupInput) => Promise<AuthUser>;
```

Add `useEffect` to try silent refresh on mount (restore session from refresh cookie).

#### [MODIFY] [AuthContext.tsx](file:///d:/antigravity%20test/apps/web/src/context/AuthContext.tsx) — Role Type

```diff
-export type Role = 'SUPER_ADMIN' | 'PROVIDER' | 'DRIVER';
+export type Role = 'SUPER_ADMIN' | 'PROVIDER' | 'ATTENDANT' | 'DRIVER';
```

#### [MODIFY] [middleware.ts](file:///d:/antigravity%20test/apps/web/src/middleware.ts)

No change needed — attendants don't use the web dashboard. The middleware already handles unknown roles by falling back to `/login`.

#### [MODIFY] [RoleGuard.tsx](file:///d:/antigravity%20test/apps/web/src/components/RoleGuard.tsx)

```diff
 const PORTAL_FOR: Record<Role, string> = {
   SUPER_ADMIN: '/admin',
   PROVIDER: '/provider',
+  ATTENDANT: '/login',  // Attendants use the mobile app, no web portal
   DRIVER: '/login',
 };
```

#### [NEW] `apps/web/src/app/signup/page.tsx`

New signup page with:
- Role selector toggle: **"I'm a Driver"** / **"I'm a Parking Manager"**
- Driver form: name, email, password
- Provider form: name, email, password, company name
- Calls `POST /auth/signup/driver` or `POST /auth/signup/provider`
- On success → redirect to appropriate portal
- Link back to `/login`

#### [MODIFY] [login/page.tsx](file:///d:/antigravity%20test/apps/web/src/app/login/page.tsx)

Add "Don't have an account? Sign up" link below the login form.

---

### 7. Mobile Driver App — Wire Real Auth + Add Signup

#### [MODIFY] [auth_models.dart](file:///d:/antigravity%20test/apps/mobile/lib/features/auth/data/auth_models.dart)

Add `companyId` and `phone` fields to `AuthUser`.

#### [MODIFY] [auth_api.dart](file:///d:/antigravity%20test/apps/mobile/lib/features/auth/data/auth_api.dart)

Add signup method:

```dart
Future<AuthSession> signupDriver({
  required String name,
  required String email, 
  required String password,
  String? phone,
}) async {
  final res = await http.post(
    Uri.parse('${ApiConfig.baseUrl}/auth/signup/driver'),
    headers: _baseHeaders,
    body: jsonEncode({'name': name, 'email': email, 'password': password, 'phone': phone}),
  );
  return _parseSessionOrThrow(res);
}
```

#### [MODIFY] [auth_controller.dart](file:///d:/antigravity%20test/apps/mobile/lib/features/auth/application/auth_controller.dart)

- Replace mock login with real API call (the wiring is already there but commented out/bypassed).
- Add `signup()` method.
- Keep `_tryAutoLogin()` as-is (already correctly refreshes from stored token).

```diff
  Future<void> login(String email, String password) async {
    state = const AuthState.loading();
-   // MVP Frontend-only Mock: Simulate network delay and auto-success
-   await Future.delayed(const Duration(seconds: 1));
-   state = AuthState.authenticated(...mock...);
+   try {
+     final session = await _api.login(email, password);
+     await _storage.saveRefreshToken(session.refreshToken);
+     state = AuthState.authenticated(session.user, session.accessToken);
+   } on AuthException catch (e) {
+     state = AuthState.unauthenticated(error: e.message);
+   }
  }
```

#### [MODIFY] [login_screen.dart](file:///d:/antigravity%20test/apps/mobile/lib/features/auth/presentation/login_screen.dart)

Replace the phone+OTP UI with email+password form (for MVP, matching backend), with a "Sign Up" button that navigates to a new signup screen.

#### [NEW] `apps/mobile/lib/features/auth/presentation/signup_screen.dart`

Driver signup form: name, email, password, confirm password, optional phone. Calls `authController.signup(...)`.

---

### 8. Mobile Attendant App — Real Auth + PIN Shift-Start

Currently the attendant app uses a local 4-digit PIN mock. The new flow:

1. **Login Screen** → email + password (or employee code) against `POST /auth/login` (backend validates `role == ATTENDANT`).
2. **After login** → The existing shift PIN flow remains as a **shift-start confirmation** step, not an auth step. The shift PIN can be a per-facility security PIN that the manager sets.

#### [NEW] `apps/mobile_attendant/lib/core/config/api_config.dart`

Copy from mobile app — same pattern for API base URL configuration.

#### [NEW] `apps/mobile_attendant/lib/features/auth/data/auth_api.dart`

Same HTTP client as mobile driver app, with `X-Client-Type: mobile` header.

#### [NEW] `apps/mobile_attendant/lib/features/auth/data/auth_models.dart`

Same `AuthUser`, `AuthSession`, `AuthException` models.

#### [NEW] `apps/mobile_attendant/lib/features/auth/data/token_storage.dart`

Same `flutter_secure_storage` pattern.

#### [NEW] `apps/mobile_attendant/lib/features/auth/application/auth_controller.dart`

New `AuthController` (Riverpod StateNotifier) for attendant app — handles login/logout/auto-refresh against real backend.

#### [MODIFY] [shift_controller.dart](file:///d:/antigravity%20test/apps/mobile_attendant/lib/features/auth/application/shift_controller.dart)

Decouple authentication from shift management:
- Remove `isAuthenticated` from `ShiftState` — auth is now handled by `AuthController`.
- Keep `verifyPin()` as a shift-start gate (not an auth step).
- `ShiftState` focuses only on shift data (clock in/out, cash float, stats).

#### [MODIFY] [login_shift_screen.dart](file:///d:/antigravity%20test/apps/mobile_attendant/lib/features/auth/presentation/login_shift_screen.dart)

Split into two screens:
1. **Login Screen** — email + password form, calls real backend.
2. **Shift Portal Screen** — the existing post-auth UI (clock in/out, stats). This is shown after real authentication succeeds.

#### [MODIFY] [main.dart](file:///d:/antigravity%20test/apps/mobile_attendant/lib/main.dart)

Add an `AuthGate` widget (same pattern as mobile driver app) that switches between Login and the main tabbed app based on `AuthController` state.

---

### 9. Role-Based Access Matrix

After implementation, the access control matrix will be:

| Endpoint Pattern | SUPER_ADMIN | PROVIDER | ATTENDANT | DRIVER |
|---|:---:|:---:|:---:|:---:|
| `POST /auth/login` | ✅ | ✅ | ✅ | ✅ |
| `POST /auth/signup/driver` | — | — | — | ✅ |
| `POST /auth/signup/provider` | — | ✅ | — | — |
| `GET /auth/me` | ✅ | ✅ | ✅ | ✅ |
| `GET /admin/*` | ✅ | ❌ | ❌ | ❌ |
| `GET /provider/*` | ❌ | ✅ | ❌ | ❌ |
| `POST /provider/attendants` | ❌ | ✅ | ❌ | ❌ |
| `GET /driver/*` | ❌ | ❌ | ❌ | ✅ |
| `GET /attendant/*` (future) | ❌ | ❌ | ✅ | ❌ |

---

### 10. Future Extensibility Hooks (Not Built Now)

These are intentionally left as **placeholders** in the code so the architecture doesn't need refactoring later:

| Feature | Hook |
|---------|------|
| **Email verification** | `User.emailVerifiedAt: DateTime?` column (nullable, null = unverified). Signup returns `needsVerification: true`. A future `POST /auth/verify-email` endpoint checks a signed token sent via email. |
| **Phone OTP** | `User.phoneVerifiedAt: DateTime?` column. `POST /auth/send-otp` and `POST /auth/verify-otp` endpoints. Mobile login screen can be swapped to OTP flow later. |
| **Password reset** | `POST /auth/forgot-password` sends a reset link. `POST /auth/reset-password` validates the token and sets new password. |
| **Biometric shift check-in** | Attendant app already has Phase 2 placeholder UI. After real auth, biometric unlock would just verify the stored refresh token is still valid. |
| **OAuth / SSO** | The JWT payload structure (`sub`, `role`, `email`) is already compatible with federated identity — the `signAccessToken()` function just needs an alternate code path that skips password validation. |

> [!NOTE]
> The schema migration will add nullable `emailVerifiedAt` and `phoneVerifiedAt` columns now so we don't need another migration when those features ship. They'll be ignored in all queries until activated.

---

## File Change Summary

### Backend (`backend/`)
| Action | File |
|--------|------|
| MODIFY | `prisma/schema.prisma` — Add `ATTENDANT` role, `Company` model, `phone`/`companyId` on User |
| NEW | `prisma/migrations/...` — Auto-generated by `prisma migrate dev` |
| MODIFY | `prisma/seed.ts` — Add ATTENDANT seed user |
| MODIFY | `.env.example` — Add ATTENDANT seed credentials |
| MODIFY | `src/modules/auth/auth.schemas.ts` — Add signup schemas |
| MODIFY | `src/modules/auth/auth.service.ts` — Add signup functions |
| MODIFY | `src/modules/auth/auth.controller.ts` — Add signup handlers, update me handler |
| MODIFY | `src/modules/auth/auth.routes.ts` — Add signup routes |
| MODIFY | `src/modules/auth/tokens.ts` — Add `companyId` to token payload |
| NEW | `src/modules/users/users.schemas.ts` |
| NEW | `src/modules/users/users.service.ts` |
| NEW | `src/modules/users/users.controller.ts` |
| NEW | `src/modules/users/users.routes.ts` |
| MODIFY | `src/app.ts` — Register users router |

### Web Frontend (`apps/web/`)
| Action | File |
|--------|------|
| MODIFY | `src/context/AuthContext.tsx` — Wire real API, add signup, add ATTENDANT role |
| MODIFY | `src/components/RoleGuard.tsx` — Add ATTENDANT portal mapping |
| MODIFY | `src/app/login/page.tsx` — Add signup link |
| NEW | `src/app/signup/page.tsx` — Signup page with role selector |

### Mobile Driver App (`apps/mobile/`)
| Action | File |
|--------|------|
| MODIFY | `lib/features/auth/data/auth_models.dart` — Add fields |
| MODIFY | `lib/features/auth/data/auth_api.dart` — Add signup method |
| MODIFY | `lib/features/auth/application/auth_controller.dart` — Wire real API, add signup |
| MODIFY | `lib/features/auth/presentation/login_screen.dart` — Email+password form |
| NEW | `lib/features/auth/presentation/signup_screen.dart` — Driver signup form |

### Mobile Attendant App (`apps/mobile_attendant/`)
| Action | File |
|--------|------|
| NEW | `lib/core/config/api_config.dart` |
| NEW | `lib/features/auth/data/auth_api.dart` |
| NEW | `lib/features/auth/data/auth_models.dart` |
| NEW | `lib/features/auth/data/token_storage.dart` |
| NEW | `lib/features/auth/application/auth_controller.dart` |
| MODIFY | `lib/features/auth/application/shift_controller.dart` — Decouple auth from shift |
| MODIFY | `lib/features/auth/presentation/login_shift_screen.dart` — Split into login + shift screens |
| MODIFY | `lib/main.dart` — Add AuthGate |

---

## Verification Plan

### Automated Tests

```bash
# 1. Prisma migration applies cleanly
cd backend && npx prisma migrate dev --name add_attendant_role_and_company

# 2. Seed script runs with new ATTENDANT user
npm run prisma:seed

# 3. Backend compiles
npm run build

# 4. Flutter apps analyze cleanly
cd apps/mobile && flutter analyze
cd apps/mobile_attendant && flutter analyze

# 5. Web app builds
cd apps/web && npm run build
```

### Manual Verification

1. **Backend**: Use curl/Postman to:
   - `POST /auth/signup/driver` → creates user, returns tokens
   - `POST /auth/signup/provider` → creates user + company, returns tokens
   - `POST /auth/login` with each role → returns correct role in token
   - `GET /admin/overview` with DRIVER token → 403 Forbidden
   - `GET /provider/overview` with ATTENDANT token → 403 Forbidden
   - `POST /provider/attendants` → creates attendant under provider's company

2. **Web**: Login → redirect to correct portal. Signup → lands on correct dashboard. Logout → back to login.

3. **Mobile Driver**: Login → home screen. Signup → create account → home screen. Auto-login on cold start.

4. **Mobile Attendant**: Login with attendant credentials → shift portal. PIN is shift-start only (not auth).
