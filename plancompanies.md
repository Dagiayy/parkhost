# Company (Operator) Table — Implementation Record

## What was already true vs. what's new

Most of this request was already satisfied by last turn's role-formalization work (`planroles.md`):

- `Company` table already existed (`id`, `name`, `ownerId`, `createdAt`, `updatedAt`).
- "Every non-driver, non-super-admin user row gets a `company_id` FK, NOT NULL for `company_admin`/`onfield_attendant`, NULL for `super_admin` and admin-role users" — already DB-enforced via `User_role_companyId_check`.

What's actually new here:

1. **`Company.status`** (`CompanyStatus`: `PENDING` / `ACTIVE` / `SUSPENDED`, default `PENDING`) — this field genuinely didn't exist. Added via migration `20260726100000_company_status_and_admin_uniqueness`. Minimum viable, as asked: no reviewer, reason, or timestamp fields — that's the explicit Phase 2 extension.
2. **The "can't hold company_admin and onfield_attendant on two different companies" guarantee**, made explicit rather than left implicit (see below).
3. A minimal `GET /admin/companies` / `PATCH /admin/companies/:id/status` pair, since a `status` field nobody can ever change or query isn't "minimum viable," it's inert.

## The "one company membership" guarantee, precisely

Structurally, this was already impossible before this change: `role` and `companyId` are both single scalar columns on `User`, not a membership table — one row can only ever reference one company with one role at a time. There was no mechanism by which a user could hold two roles or two company memberships simultaneously to begin with. Documented explicitly in `schema.prisma`'s `User` comment rather than left as an unstated implication, since "true because of how the columns happen to be shaped" isn't the same as "guaranteed and someone will notice if it changes."

The part that **wasn't** already closed: `PATCH /admin/users/:id/role` could set `role: COMPANY_ADMIN` on a user who already had *some* `companyId` (e.g., an existing `ONFIELD_ATTENDANT` of Company B) — last turn's guard only checked "does the target role need a company and does the user have one," not *which* company. That would produce a `COMPANY_ADMIN` whose `companyId` didn't match anything they actually own (`Company.ownerId` would still point at someone else), which is exactly the kind of "company_admin on the wrong company" scenario this request is about. Two fixes, one DB-level and one app-level:

- **`User_one_company_admin_per_company`** (partial unique index, same migration): at most one `COMPANY_ADMIN` per `companyId`, DB-enforced. `Company.ownerId` being `@unique` already implied this for the *owning* admin specifically; this closes it for any row that isn't the owner. Verified directly: forcing a second `COMPANY_ADMIN` onto an existing company's `companyId` fails with a unique-constraint violation.
- **`updateUserRole` now refuses `COMPANY_ADMIN` as a target role, full stop** (`users.service.ts`). There's no way to become a company admin through this endpoint that wouldn't either violate the new unique index or silently misrepresent ownership — the only correct way to create one is `signupProvider`, which creates the `User` and the `Company` (with matching `ownerId`) atomically. Verified: promoting a driver to `COMPANY_ADMIN` via this endpoint now returns a clean 409.

## The new company endpoints

`backend/src/modules/companies/` (schemas/service/controller/routes, mirroring the existing `parkingSpots` admin pattern exactly): `GET /admin/companies` (filterable by `status`, paginated) and `PATCH /admin/companies/:id/status` — both `SUPER_ADMIN`-only, matching every other `admin.*` route today. The status endpoint uses `idempotent()` per the CLAUDE.md idempotency convention (a retried "approve this company" call must replay, not error) and tags `facility`-style log context with the company id (`setLogContext({ companyId })`) so a company-related admin action is filterable the same way a capacity dispute is.

No transition restrictions (`PENDING` → `SUSPENDED` directly is allowed) — matches "minimum viable," and mirrors how `updateUserRole` also does a direct set with no state machine.

Restricted to `SUPER_ADMIN` rather than `ONBOARDING_OFFICER` (the CLAUDE.md-named role this conceptually belongs to) — consistent with last turn's explicit decision to leave all five Admin Dashboard roles unwired until Phase 13.

## Enforcement (added in a follow-up pass)

Initially shipped with `Company.status` tracked but not gated on anywhere - flagged explicitly as a gap. Closed: `company.service.ts` now exports `assertCompanyActive(companyId)`, which throws a `403` (`This action requires an active company account (current status: ...)`) when a company isn't `ACTIVE`.

Deliberately narrow about *which* actions it gates - only the ones that grow a company's footprint:

- `parkingSpot.service.ts::createParkingSpot` and `::addEntrancePhoto` - gated.
- `users.service.ts::createAttendant` - gated.
- **Not gated**: `listSpotsForProvider`, `listCompanyAttendants` (reads), `deactivateCompanyAttendant` (shrinks footprint, not grows it), spot approve/reject (a `SUPER_ADMIN` action on the *spot*, unrelated to whether the *company* is active). A `PENDING` or `SUSPENDED` company's admin can still see their own account and wind things down; they just can't create new spots, upload new photos, or add new attendants.

This is still not the full permission-toggle system CLAUDE.md §5 describes ("can suspend accounts" as one of several independently toggleable permissions) - it's one hardcoded rule (`status !== ACTIVE` blocks the three growth actions above), not a general framework. That framework, plus the CLAUDE.md addendum's originally-flagged reviewer/reason/timestamp fields, is still the Phase 2 extension.

## Verified end to end against the live server and Postgres

- Fresh `signupProvider` call creates a `Company` with `status: "PENDING"` by default.
- `GET /admin/companies?status=PENDING` lists it.
- `PATCH .../status` transitions `PENDING` → `ACTIVE` → `SUSPENDED` correctly, and a same-key idempotent replay returns the byte-identical response.
- `updateUserRole` rejects `COMPANY_ADMIN` as a target with a clean 409.
- The partial unique index rejects a second `COMPANY_ADMIN` on an existing company's `companyId` at the DB level.
- **Enforcement**: a `PENDING` company's admin gets `403` creating a spot or an attendant; approving the company (`ACTIVE`) makes both succeed; suspending it again brings the `403` back for attendant creation - while reading the attendant list and deactivating an existing attendant both keep working throughout.
