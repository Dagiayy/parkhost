# Audit Log Redesign — Implementation Record

## What changed

`AuditLog` already existed (`userId`, `action`, `success`, `ip`, `userAgent`, `metadata`, `createdAt`) and was already wired into every mutating endpoint via `recordAudit()`. This wasn't a from-scratch build — it was a full redesign to the requested shape plus a retrofit of every existing call site, done in one pass rather than incrementally (the request: "don't let individual endpoints write ad hoc audit rows with inconsistent shapes" - leaving old and new shapes coexisting would have been exactly that).

Migration `20260727090000_audit_log_redesign`: renamed `userId`→`actorId` and `ip`→`ipAddress` (preserves every existing row - Postgres column renames, not drop/recreate), added `actorRole`, `entityType`, `entityId`, `beforeState`/`afterState` (jsonb), `companyId`, `deviceId`. Existing rows have `NULL` for all the new columns - nothing to backfill, this context was never captured before.

`metadata` (jsonb) was kept alongside the new fields, beyond the literal spec - an escape hatch for context that isn't a before/after state change (a failed login's attempted email, for example). `success` was also kept (not in the field list) - it's real, already-used security signal (failed logins, refresh-token-reuse detection) that predates this change; dropping it would have been a regression, not a simplification.

## `AuditLogger.record()`

`backend/src/lib/audit.ts` - matches the requested name exactly (`AuditLogger.record(...)`, not a bare function). Signature:

```ts
AuditLogger.record({
  actor: { id, role } | null,   // null only for events with no known identity (failed login, unknown email)
  action: AuditAction,          // constrained string union, see below - not free text
  success?: boolean,            // defaults true
  entityType?: 'User' | 'Company' | 'Facility' | 'DeviceSession',
  entityId?: string,
  beforeState?: object,
  afterState?: object,
  companyId?: string | null,    // caller decides what's correct - AuditLogger never infers it
  metadata?: object,
  req?: Request,                // deviceId/ipAddress/userAgent extracted from here
});
```

Same failure contract as the `recordAudit()` it replaces: wrapped in try/catch, logs and swallows on write failure, never throws - a broken audit write must never fail the request it's describing.

### `action` as a "string enum" - app-layer, not a Postgres enum

`AUDIT_ACTIONS` is a `const` array + derived TypeScript union (`lib/audit.ts`), not a DB enum. Deliberate: the request's own examples (`price.change`, `refund.approve`) don't correspond to any endpoint that exists yet, and CLAUDE.md's roadmap has many more phases coming (13+) that will each add actions. A DB enum needs a migration for every new value; an array entry doesn't. Postgres's `action` column stays a plain `TEXT` - correctness is enforced by the TypeScript type, not the database.

Convention: `entity.verb`, lowercase, dot-separated - `user.suspend`, `facility.approve`, `company.approve`. Existing action strings were renamed to match during the retrofit (`parkingSpot.approve` → `facility.approve`, `users.admin.deactivate` → `user.suspend`, etc.) - "facility" not "parkingSpot" is deliberate, matching `planroles.md`'s "facility == ParkingSpot in the current schema" note. The two named-but-unbuilt examples (`price.change`, `refund.approve`, plus their natural siblings `price.change_request`/`refund.process`) are listed in the array now, unused, so whoever builds those endpoints extends this vocabulary instead of inventing a parallel one.

## Retrofitting every existing call site

17 call sites across 6 files (`auth.service.ts`, `deviceSession.service.ts`, `capacity.service.ts`, `company.service.ts`, `parkingSpot.service.ts`, `users.service.ts`) rewritten to the new API. The mechanical part: every function that only received an `actorId: string` (or `adminId`/`providerId`) was widened to receive `{ id, role }` (usually the full `req.user` object, which already has this shape) - `actorRole` can't be captured otherwise, and passing the JWT-derived role at call time (rather than re-fetching the user's *current* role) is correct: an audit row should reflect the role the actor held when they acted, immune to a later role change.

`company_id` scoping, decided per call site (not inferred by `AuditLogger`, as documented above):
- Self-evidently company-scoped events (attendant create/suspend/session-revoke, spot create/approve/reject/photo-upload) use the entity's owning company.
- Auth events (login/logout/refresh/signup) use the acting user's own `companyId` (`null` for `SUPER_ADMIN`/`DRIVER`, as already guaranteed by `User_role_companyId_check`).
- Company status changes use the company's own id (it's both the actor's target and the natural scope).

Two real gaps this pass surfaced and closed, not just renamed:
- **`createParkingSpot` had no audit trail at all** - facility creation was never logged before this. Added `facility.create`.
- **`logout()` didn't have the target user's role/companyId available** (no `include: { user: true }` on the token lookup) - added, since `AuditLogger.record()` needs it.

## Verified end to end against the live server and Postgres

Ran a full real chain - signup → admin approves company → create facility → admin approves facility - and read the resulting rows directly from Postgres, not just from the API responses. Every field populated correctly: `facility.approve`'s `beforeState`/`afterState` show `PENDING`→`APPROVED`; `facility.create`'s `companyId` matches the company it was created under; `deviceId` matches the `X-Device-Id` header sent on each request; `actorRole` correctly reflects `COMPANY_ADMIN` vs `SUPER_ADMIN` per actor. A pre-migration row in the same query correctly shows `actorRole: null` (old data, nothing invented for it) - confirming the rename preserved history rather than silently reinterpreting it.

## Not done

- `price.change`/`refund.approve` and siblings are listed in `AUDIT_ACTIONS` but nothing calls them - no price-change or refund endpoint exists yet (same status as `CAN_CHANGE_PRICES`/`CAN_PROCESS_REFUNDS` in `planpermissions.md`).
- `capacity.reserve`/`capacity.release` (in `capacity.service.ts`) are wired to `AuditLogger` but the functions themselves are still dormant (no `Booking` model, no caller) - per `planjobqueue.md`/`planroles.md`'s running theme. When wired up, the facility's owning company still needs resolving for `companyId` (not fetched in the dormant path - noted inline).
- No querying/reporting UI over the audit log (a `GET /admin/audit-log` endpoint, filters by entity/actor/company) - the request was about the write path ("wire it everywhere from here on"), not a read surface. Worth building once there's an actual admin dashboard to put it in.
