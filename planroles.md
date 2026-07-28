# Formalizing the Role Model — Implementation Record

## What changed in the DB

`backend/prisma/schema.prisma`'s `Role` enum, via two migrations:

- **`20260726090000_formalize_roles`**: renamed `PROVIDER` → `COMPANY_ADMIN` and `ATTENDANT` → `ONFIELD_ATTENDANT` (`ALTER TYPE ... RENAME VALUE` — every existing `User` row keeps its role automatically, no data migration needed), added the five stubbed Admin Dashboard roles (`OPS_ADMIN`, `FINANCE_ADMIN`, `SUPPORT_AGENT`, `ONBOARDING_OFFICER`, `REPORTING_ONLY` — CLAUDE.md §5's existing list, just not backed by a DB value until now), and added `User_role_companyId_check`: a CHECK constraint requiring `companyId IS NOT NULL` for `COMPANY_ADMIN`/`ONFIELD_ATTENDANT` and `IS NULL` for every other role. "Belongs to exactly one company" is now a database guarantee, not a convention every future code path has to remember.
- **`20260726091500_defer_user_company_fk`**: a follow-up the CHECK constraint necessitated (see below) — made `User.companyId`'s foreign key `DEFERRABLE INITIALLY DEFERRED`.

Not modeled declaratively in `schema.prisma` (this Prisma version has no stable multi-column `@@check` syntax) — the CHECK constraint only exists in the migration SQL, with a comment on the `User` model pointing at it so it isn't missed.

## The bootstrapping problem the CHECK constraint created, and how it's solved

`signupProvider` (and `prisma/seed.ts`'s provider seed) used to create the `User` row first with no `companyId`, then create the `Company`, then `UPDATE` the user's `companyId` — three sequential statements, each valid on its own before this change. The new CHECK constraint broke this: a `COMPANY_ADMIN` row can never legally have `companyId IS NULL`, not even for the instant between step 1 and step 3, and Postgres CHECK constraints can't be deferred to commit time the way foreign keys can.

Fixed by generating the `Company`'s id in application code before either insert and setting it on the `User` row's *first* insert, with `Company` created in the same transaction:

```ts
const companyId = randomUUID();
await prisma.$transaction(async (tx) => {
  const created = await tx.user.create({ data: { ..., role: Role.COMPANY_ADMIN, companyId } });
  await tx.company.create({ data: { id: companyId, name, ownerId: created.id } });
  return created;
});
```

This only works because `User.companyId`'s FK is now `DEFERRABLE INITIALLY DEFERRED` — without that, the first insert would still fail (the `Company` row it points at doesn't exist yet). The FK is deferred to commit, not the CHECK constraint; the CHECK constraint is satisfied immediately because `companyId` is non-null from the very first statement. `prisma/seed.ts`'s provider/company seeding was restructured the same way (and got simpler as a side effect — two statements in a transaction instead of three sequential ones).

`createAttendant` in `users.service.ts` never had this problem: an attendant is always created against an *already-existing* company (`companyId: provider.companyId` is set on the same insert as `role`), so there's no circular bootstrap there.

## `updateUserRole`'s new guard

`PATCH /admin/users/:id/role` only ever changes `role`, never `companyId`. Before this change that was fine; now, setting a companyless user's role to `COMPANY_ADMIN`/`ONFIELD_ATTENDANT`, or setting a company-having user's role to anything else, would hit the raw DB constraint and surface as an ugly `500`. `users.service.ts::updateUserRole` now checks this first (via `lib/roles.ts`'s `isCompanyScopedRole()`) and returns a clean `409` explaining what's wrong instead. Verified against the live server: promoting a companyless driver to `COMPANY_ADMIN` and demoting a company-owning admin to `DRIVER` both correctly `409`; a valid transition (`DRIVER` → `OPS_ADMIN`, no company on either side) succeeds.

## `lib/roles.ts`

New: `ADMIN_DASHBOARD_ROLES` (the six platform-side roles) and `COMPANY_SCOPED_ROLES`/`isCompanyScopedRole()` (the two that require a company). Nothing calls `ADMIN_DASHBOARD_ROLES` yet — it exists so Phase 13's admin routes start with `requireRole(...ADMIN_DASHBOARD_ROLES)` instead of composing a fresh role list, matching how `planjobqueue.md` and `planobjectstorage.md` left ready-but-unwired scaffolding for their own blocked-on-a-future-model pieces.

## Seed data

`prisma/seed.ts` now seeds all nine roles as real, loginable accounts (five new `SEED_*` env var pairs — `OPS_ADMIN`, `FINANCE_ADMIN`, `SUPPORT_AGENT`, `ONBOARDING_OFFICER`, `REPORTING_ONLY` — added to `.env`, `.env.example`, `.env.staging.example`; deliberately not added to `.env.production.example`, which already documents "no `SEED_*` vars in production"). Re-run idempotently against the live DB twice during this work with no errors or duplicate rows.

## Verified end to end against the live server and Postgres

- Fresh `signupProvider` call: `role: "COMPANY_ADMIN"`, `companyId` set correctly, in one transaction.
- `createAttendant`: `role: "ONFIELD_ATTENDANT"` with the manager's `companyId`.
- The CHECK constraint actually rejects bad data: inserting `COMPANY_ADMIN` with `companyId: null` and inserting `DRIVER` with a non-null `companyId` both fail with Postgres `23514` (check_violation) — confirmed directly, not just inferred.
- `updateUserRole`'s app-level guard (above).

## Scope boundary: what was deliberately *not* renamed

The enum values changed because that was the explicit ask. Everything downstream of the enum that says "provider"/"attendant" as a colloquial name — route paths (`/auth/signup/provider`, `/provider/attendants`, the web app's `/provider` URL section), function/variable names (`signupProvider`, `createAttendant`, `listCompanyAttendants`), audit action strings (`auth.signup.provider`) — was left as-is. Renaming those adds churn without adding correctness (an FK error or a compile error doesn't care what a route is called), and touching public API paths is a materially bigger breaking change than renaming an internal enum member. If the terminology cleanup should go further, that's a separate, explicit call to make - not folded into this one.

## Cross-app blast radius (not optional to skip - a role rename breaks anyone comparing role strings)

Grepped the whole repo, not just the backend, since the mobile attendant app hard-gates on the literal string `'ATTENDANT'`:

- **`apps/web`** (6 files: `AuthContext.tsx`, `signup/page.tsx`, `login/page.tsx`, `RoleGuard.tsx`, `provider/layout.tsx`, `middleware.ts`) — all simple string-literal type unions and comparisons (`role === 'PROVIDER'` style), fixed to match. `tsc --noEmit` clean afterward. URL paths (`/provider`) and the API path (`/auth/signup/provider`) deliberately untouched, per the scope boundary above.
- **`apps/mobile_attendant`** (`auth_controller.dart`) — two hard checks (`session.user.role != 'ATTENDANT'`) that would have rejected every attendant login the moment the backend shipped `ONFIELD_ATTENDANT` instead. Fixed; `dart analyze` clean.
- Checked and found nothing to fix in: `apps/mobile` (driver app - no role-string references at all), `services/*` (NestJS scaffolds - confirmed empty/unused in `planauthentication.md`, still true), `apps/api-gateway`.
