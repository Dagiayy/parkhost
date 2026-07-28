# Permission Flags — Implementation Record

## Storage model chosen

A sparse per-user grants table, not a role-keyed table: `Permission` enum (8 values) + `UserPermission` (`userId`, `permission`, unique on the pair). A row means "this user has this permission"; absence means false. This is the "jsonb column on the user" option's normalized-table sibling — chosen over jsonb for the same reason the rest of this codebase prefers typed columns over jsonb where the shape is fixed and known: `@@unique([userId, permission])`, foreign-key cascade on user deletion, and `z.nativeEnum`-style type safety all come for free with an enum+table, not with jsonb.

Not a literal `role_permissions` table keyed by role — the request's "super_admin = all flags true **at row-creation time**" language specifically implies permissions are materialized onto the user at creation, not looked up live from a role→permission mapping. A live role-keyed lookup would also reintroduce exactly the "role implies permission" coupling the request explicitly warns against for the authorization check.

## The rule that matters most: never branch on role at check time

`lib/permissions.ts`'s `ROLE_DEFAULT_PERMISSIONS` is the **only** place a role implies a permission, and it only ever runs at two moments: user creation (`signupDriver`, `signupProvider`, `createAttendant`, `prisma/seed.ts`) and explicit re-roling (`updateUserRole`). `setDefaultPermissions(client, userId, role)` does a full delete-then-insert of that role's defaults — chosen over a merge because there's no per-user custom-permission override to preserve yet (nothing grants outside of role defaults today), so a full reset is the correct, simplest choice.

`middleware/permission.ts`'s `requirePermission(...permissions)` — the enforcement side — never reads `req.user.role`. It queries `UserPermission` directly. This is the literal thing the request is protecting against: a middleware that special-cases `role === 'SUPER_ADMIN'` looks identical in behavior today (since super_admin's rows already have everything) but silently breaks the day a Phase 13 role needs a permission set that doesn't match assumptions baked into a role check.

## A real gap this surfaced: `updateUserRole` didn't touch permissions

Before this pass, `PATCH /admin/users/:id/role` only ever updated the `role` column. A `SUPER_ADMIN` demoted to `DRIVER` this way would have kept all 8 permission grants — a genuine privilege-escalation bug, not a cosmetic gap. Fixed: `updateUserRole` now calls `setDefaultPermissions()` after the role update, so permissions always track the current role. Verified directly (bypassing the rate-limited HTTP login, calling the service function against the live DB): manually granted two extra permissions to a test user, promoted then demoted them via `updateUserRole`, confirmed the manually-granted permissions were wiped on the second transition.

## Defaults, exactly as specified

| Role | Permissions |
|---|---|
| `SUPER_ADMIN` | all 8 |
| `COMPANY_ADMIN` | `CAN_MANAGE_STAFF`, `CAN_EDIT_FACILITY` (not `CAN_CHANGE_PRICES` — "they can only request," CLAUDE.md Rule #4) |
| `ONFIELD_ATTENDANT` | none of these 8 (their actual day-to-day capability is `requireRole`, not this permission set — none of the 8 named flags are attendant operational scopes) |
| `DRIVER` | none |
| `OPS_ADMIN` / `FINANCE_ADMIN` / `SUPPORT_AGENT` / `ONBOARDING_OFFICER` / `REPORTING_ONLY` | none — "even if only super_admin has all of them right now." Real defaults are Phase 13's job, once what each role actually needs is defined; guessing now would just mean rewriting `ROLE_DEFAULT_PERMISSIONS` twice. |

Backfilled onto every existing user (dev/test data predating this migration) via a data-migration `INSERT ... SELECT` in `20260726110000_permission_flags`, keyed off each user's current role — same defaults as above, not a separate ad hoc backfill policy.

## Wired into real endpoints

Of the 8 flags, 4 have a real endpoint to gate today; the other 4 don't (no financial-reports, price-change, refund, or data-export endpoint exists anywhere yet — same "ready but nothing to wire to" situation as `planjobqueue.md`'s stub queues):

- **`CAN_EDIT_FACILITY`** → `POST /provider/parking-spots`, `POST /provider/parking-spots/:id/entrance-photo`.
- **`CAN_MANAGE_STAFF`** → `POST /provider/attendants`, `PATCH /provider/attendants/:id/deactivate`.
- **`CAN_SUSPEND_ACCOUNTS`** → `PATCH /admin/users/:id/deactivate`, and conditionally `PATCH /admin/companies/:id/status` when the target status is `SUSPENDED`.
- **`CAN_APPROVE_OPERATORS`** → conditionally `PATCH /admin/companies/:id/status` when the target status is `ACTIVE`/`PENDING`.

The company-status endpoint's permission requirement is the one that couldn't be a static route-level `requirePermission(...)` — the same endpoint handles both "approve/reactivate" and "suspend," and CLAUDE.md §5 lists those as independently controllable. Checked inside `company.service.ts::updateCompanyStatus` instead, since only the service layer has the request body (the target status) to decide which permission applies.

Both `requireRole()` and `requirePermission()` are used together, not one replacing the other: role proves "you're the right kind of actor" (a `COMPANY_ADMIN`, not a `DRIVER`), permission proves "you specifically are allowed to do this" (this `COMPANY_ADMIN` still has `CAN_EDIT_FACILITY`). Today every `COMPANY_ADMIN` has both flags by default, so there's no behavior change for existing users - but the layering is what lets a future role (or a future per-user permission revocation) work without touching the route.

**Not gated** (unchanged from `plancompanies.md`'s reasoning): reads, and `PATCH /admin/users/:id/role` itself (no permission flag maps to "can change roles" among the 8 given).

## Verified end to end against the live server and Postgres

- Backfill: `SUPER_ADMIN` seed user has exactly 8 permission rows; `COMPANY_ADMIN` has exactly `CAN_MANAGE_STAFF`/`CAN_EDIT_FACILITY`; `DRIVER`/`ONFIELD_ATTENDANT` have none.
- Fresh `signupProvider` → company approved (`CAN_APPROVE_OPERATORS`, held by the approving `SUPER_ADMIN`) → spot creation succeeds (`CAN_EDIT_FACILITY`, held by default).
- Manually revoked `CAN_EDIT_FACILITY` from a `COMPANY_ADMIN` whose company was already `ACTIVE` → spot creation now correctly `403`s with `Missing required permission(s): CAN_EDIT_FACILITY`, proving the permission check is independent of (and additional to) the company-status check from `plancompanies.md`.
- `updateUserRole`'s permission-sync fix (above).
- `prisma/seed.ts` re-run twice, idempotent, no errors.

## Not done

- No endpoint to individually grant/revoke a specific permission on a user — only whole-role-default resets via `setDefaultPermissions()`. Every user's permission set today is exactly whatever their role's defaults are; there's no "custom override" concept yet. Building that (an admin UI/endpoint for fine-grained grants) is Phase 13 territory.
- No caching layer for `requirePermission()`'s per-request DB lookup - unlike `sessionCache.ts`'s pattern for `/auth/me`. Not needed yet at current traffic; a natural future optimization once there's a real reason to measure it, not a default to build ahead of need.
- `CAN_VIEW_FINANCIAL_REPORTS`, `CAN_CHANGE_PRICES`, `CAN_PROCESS_REFUNDS`, `CAN_EXPORT_DATA` are stored and could be checked, but nothing calls `requirePermission()` with them - there's no financial-reports, price-change-request, refund, or data-export endpoint to gate yet.
