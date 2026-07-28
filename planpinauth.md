# Attendant Shift-Start PIN

## What this is

A 4-digit PIN, unique per attendant, that the Onsite Attendant App asks for
after a real login, before dropping the attendant into the shift portal. It
confirms "you're physically at this gate/terminal right now" — it is **not**
a second way to authenticate.

## The design question this resolves

The request that triggered this ("generate the attendant's login PIN/employee
code server-side... return it once... hash it like a password") reads exactly
like the existing `generateLoginCode()` credential-issuance pattern used for
`POST /provider/attendants`. Building a second, *independent* PIN-authentication
mechanism (i.e. "log in with just a PIN") was flagged as a separate, larger,
unconfirmed decision and deliberately not built until explicitly requested.

When asked to build it, the mobile_attendant app's existing (mocked) PIN
screen already had the deciding answer, in `shift_controller.dart`:

> Shift-start gate, not an auth step — the user already authenticated with
> their real account before ever reaching this screen. This PIN just confirms
> they're physically at the right gate/terminal.

So the PIN is layered **behind** normal auth, not beside it:

```
login (email + password/loginCode) → real session (access + refresh token)
                                            │
                                            ▼
                          POST /auth/pin/verify  (requireAuth first)
                                            │
                                            ▼
                              shift portal unlocked (isPinVerified)
```

This ordering is what makes a weak-looking 4-digit space (10,000 combinations)
an acceptable security posture: a PIN alone can never establish a session. An
attacker needs a valid, unexpired access token *and* the PIN, and even then
gets only 5 guesses per 15 minutes before the endpoint locks them out.

## Schema

`backend/prisma/migrations/20260727100000_attendant_shift_pin/migration.sql`:

```sql
ALTER TABLE "User" ADD COLUMN "pinHash" TEXT;
ALTER TABLE "User" ADD CONSTRAINT "User_pin_role_check" CHECK (
  "pinHash" IS NULL OR role = 'ONFIELD_ATTENDANT'
);
```

Mirrors the existing `User_role_companyId_check` pattern: the invariant
("only attendants ever have a PIN") is enforced by Postgres, not just by
application code that could be bypassed by a future direct-DB script or a
forgotten check in a new code path. Verified live: a direct
`prisma.user.update({ pinHash: ... })` against a `DRIVER` row is rejected
with Postgres error `23514`.

4 digits was not an arbitrary choice — it matches the pre-existing,
unmodified UI (`quick_numpad.dart`, `login_shift_screen.dart`'s
`_pin.length < 4` and 4-dot indicator). Building a 6-digit PIN would have
required rewriting UI that already worked.

## Issuance

Generated and hashed alongside the login credential, in the same
`createAttendant` call and the same one-time response — see
`planattendantcreate.md`. `lib/credentials.ts`:

```ts
const PIN_LENGTH = 4;
export function generatePin(): string {
  return String(randomInt(0, 10000)).padStart(PIN_LENGTH, '0');
}
```

`users.service.ts::createAttendant` generates both `loginCode` and `pin`,
hashes both with bcrypt, and returns `{ attendant, loginCode, pin }` once.
Neither is ever stored or logged in plaintext, and neither appears in an
audit log's `afterState`/`metadata`.

## Verification endpoint

`POST /auth/pin/verify` — `backend/src/modules/auth/{pin.service,auth.controller,auth.routes}.ts`.

Middleware chain: `requireAuth` → `requireRole(ONFIELD_ATTENDANT)` →
`pinRateLimiter` → `validateBody(verifyPinSchema)`. Order matters: auth and
role are checked *before* the PIN is even looked at, and the rate limiter is
keyed by the already-authenticated user's id (`middleware/rateLimit.ts`'s
`pinRateLimiter`, 5 attempts / 15 min, Redis-backed), not by IP — consistent
with the project's existing post-auth rate-limiter pattern.

`pin.service.ts::verifyShiftPin` compares the submitted PIN against
`User.pinHash` with `bcrypt.compare`, and audits both outcomes:

- correct PIN → `204`, `AuditLogger.record('attendant.shift_start', ...)`
- wrong PIN → `401 Invalid PIN`, `AuditLogger.record('attendant.shift_start_failed', ...)`

Both actions were added to `AUDIT_ACTIONS` in `lib/audit.ts`.

## Live verification performed

Against a real Postgres/Redis backend (port 4001):

- Created an attendant → response included both `loginCode` and `pin`
  (distinct, one-time values).
- Attendant logged in with `loginCode` → got a real session.
- `POST /auth/pin/verify` with the wrong PIN → `401 Invalid PIN`.
- Same, correct PIN → `204`.
- A `COMPANY_ADMIN` calling the same endpoint → `403` (role-gated).
- No bearer token → `401 Missing bearer token`.
- Direct Postgres query confirmed both `attendant.shift_start` (success)
  and `attendant.shift_start_failed` (failure) audit rows, correct actor role.
- Direct Prisma update of `pinHash` on a `DRIVER` row → rejected,
  Postgres `23514` (`User_pin_role_check` violation).
- 6 consecutive wrong-PIN attempts → 5th returned `401`, 6th returned `429`.
- `npx tsc -p tsconfig.json --noEmit` clean.

## Mobile client (`apps/mobile_attendant`)

`AuthApi.verifyPin(pin, accessToken)` calls the real endpoint.
`ShiftController.verifyPin(pin, accessToken)` now returns `Future<bool>` and
calls it instead of accepting any 4-digit value. `login_shift_screen.dart`
is now async, shows a spinner while verifying, and reads the access token
from `authControllerProvider`. Stale mock copy referencing PIN `1234`
(`defaultMockPin`, both `invalidPin` strings) was removed from
`app_en.arb`/`app_am.arb` since it would now be actively wrong — each
attendant has a unique, real, server-issued PIN. `dart analyze` on the whole
app: zero errors; the only two warnings present (`unused_import` in
`profile_screen.dart` and `main.dart`) are pre-existing and unrelated to this
work.

## Explicitly out of scope (still mock)

The rest of `ShiftState` — `attendantName`, `employeeCode`,
`assignedFacility`, cash float, vehicle-in/out counts, walk-ins, incidents —
remains hardcoded mock data. That's a full Shift/clock-in lifecycle model
(a `Shift` table, clock-in/clock-out endpoints, cash reconciliation) that
was not requested here and wasn't built. Only PIN verification is real.
