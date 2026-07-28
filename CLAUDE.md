# CLAUDE.md

This file gives Claude Code the full context of the **Smart Parking Platform** project. Read this before working on any part of the codebase — it explains what the product is, why it exists, how the pieces fit together, and which rules must never be violated when writing code.

---

## 1. What This Project Is

A verified parking reservation and management platform for Ethiopia, launching with a focused pilot in **Addis Ababa**.

**Core product principle (the single most important sentence in this document):**
> A confirmed reservation must represent real, protected parking capacity when the driver arrives.

Everything in this system — data models, booking logic, offline sync, UI flows — exists to protect that promise. The platform's competitive advantage is not feature count; it's a booking experience that never fails at the gate.

**Critical design principle:** The most important workflow is **capacity control, not payment**. The system must prevent a space from being sold twice and must ensure onsite staff protect reserved inventory from walk-in demand.

---

## 2. Product Surfaces (4 Apps, One Platform)

The platform is delivered as four connected applications sharing a common backend:

| App | Used by | Core job |
|---|---|---|
| **Admin Dashboard** | Platform company (Anthropic-style internal ops team) | Manage users, operators, facilities, bookings, payments, disputes, pricing, roles, reports |
| **Driver App** | Customers | Search, compare, reserve, pay, navigate, check in, park, check out |
| **Parking Manager App** | Facility owners/managers | Facility setup, staffing, pricing requests, multi-shift oversight, facility-wide reporting |
| **Onsite Attendant App** | Guards/attendants at the gate | Fast reservation verification, vehicle entry/exit, walk-ins, incident reporting — single-shift scope only |

These are **not independent products** — they all read/write against the same booking, facility, and payment state in real time. A booking created in the Driver App must be immediately visible and actionable in the Attendant App, including offline.

### Why the Attendant App is separate from the Manager App
The Parking Manager App is built for facility oversight (pricing requests, staffing, multi-facility management, daily reconciliation). The Onsite Attendant App is deliberately a stripped-down, single-purpose tool for whoever is physically standing at the gate:

| | Parking Manager App | Onsite Attendant App |
|---|---|---|
| Scope | Full facility control, staffing, pricing requests | Single active shift: entry, exit, walk-ins, incidents |
| Pricing | Can request price changes | Read-only — applies approved prices only |
| Staff management | Can add/remove attendants | Cannot manage other staff |
| Reports | Facility-wide, multi-shift | Personal, current-shift only |

Do not merge these two apps' permission models. An attendant should never be able to reach a pricing or staffing screen, even accidentally.

---

## 3. The Customer Journey (Driver App)

```
Search -> Compare -> Reserve -> Pay -> Navigate -> Check in -> Park -> Check out
```

Every feature in the Driver App maps to a step in this flow. When building or modifying Driver App features, place them in the correct step and don't skip steps (e.g., never let a booking reach "Confirmed" status without payment resolution, per the booking status list in §6).

---

## 4. Non-Negotiable Business Rules

These rules must be enforced in the data layer, not just the UI. Any feature or refactor that could weaken one of these needs explicit sign-off before merging.

1. A confirmed reservation must reduce reservable capacity **immediately** — no eventual consistency for this specific write.
2. Walk-in customers must **never** consume capacity reserved for upcoming bookings. Reserved and walk-in inventory are tracked as separate pools, always.
3. Every manual change — not just bookings, platform-wide — must be written to an audit log: actor, actor's role at the time, action, entity affected, before/after state, timestamp. The single write path is `AuditLogger.record()` (`backend/src/lib/audit.ts`) — no endpoint writes an audit row any other way. See `planauditlog.md`.
4. Parking managers and attendants may update availability but must **not** freely change approved prices. Price changes go through the admin approval workflow.
5. Every booking has an arrival grace period (15–30 min, configurable).
6. A no-show booking releases its space automatically once the grace period expires.
7. Overstays must trigger alerts **before** they affect the next reservation on that space.
8. Offline transactions must synchronize without ever creating duplicate bookings or duplicate check-ins. Idempotency keys are required on every offline-queued write.
9. Refunds above a configurable threshold require administrative approval — never auto-approve large refunds.
10. Every active parking session must be linked to a vehicle, an employee, and a facility — no orphaned sessions.

**API style: REST.** Decided once, not revisited per feature — REST keeps offline sync and idempotency-key semantics simple to reason about, which this project leans on heavily. No GraphQL.

**Idempotency convention (the concrete mechanism behind Rule #8):** every mutating endpoint that could plausibly be retried (check-in, check-out, walk-in registration, cash payment, and by extension any create or state-transition endpoint reachable over a flaky connection) accepts an `Idempotency-Key` header. The server stores `(key, endpoint, response, created_at)` and replays the stored response on a duplicate key instead of re-executing. Implementation: `backend/src/middleware/idempotency.ts` (the `idempotent()` middleware — add it to a route's middleware chain, it's additive and optional per-request). Design rationale: `planidempotency.md`. New mutating endpoints — including check-in/check-out/walk-in/cash-payment once their models exist — must use this middleware, not a bespoke one-off dedup check.

---

## 5. Roles & Permission Boundaries

- **Admin Dashboard roles:** Super Administrator, Operations Administrator, Finance Administrator, Customer Support Agent, Parking Onboarding Officer, Reporting-only User.
- **Parking Manager App:** Manager Mode (facility settings, staff, pricing requests, exceptions) vs. Attendant/Guard Mode (day-to-day operations only) — this dual-mode exists inside the Manager app for facilities that don't need a separate attendant device.
- **Onsite Attendant App:** single role, no mode switching. Explicitly excludes: pricing edits, staff management, facility configuration, financial report access beyond own shift.

When implementing auth/permissions, treat "can view financial reports," "can approve parking operators," "can change prices," "can process refunds," "can suspend accounts," "can export data," "can manage staff," and "can edit facility" as independently toggleable permissions, not bundled into a single "admin" flag — the source spec calls these out as distinct controllable permissions.

**Permission flags (DB-backed, `UserPermission` — see `planpermissions.md`):** a sparse per-user grants table (`backend/prisma/schema.prisma`'s `Permission` enum + `UserPermission` model), not role-name checks in code. `lib/permissions.ts`'s `ROLE_DEFAULT_PERMISSIONS` is the **only** place a role implies a permission, and only at user-creation/re-role time (`setDefaultPermissions()`) — `SUPER_ADMIN` gets all 8, `COMPANY_ADMIN` gets `CAN_MANAGE_STAFF`/`CAN_EDIT_FACILITY` (never `CAN_CHANGE_PRICES` — they can only request, per Rule #4), `ONFIELD_ATTENDANT`/`DRIVER`/every stubbed Admin Dashboard role gets none yet. `middleware/permission.ts`'s `requirePermission()` is the enforcement side and **never reads `req.user.role`** — checking role there would be the exact "if role == super_admin, allow everything" shortcut this paragraph warns against, and it silently breaks the moment Ops/Finance/Support/Onboarding/Reporting (Phase 13) need a permission set that doesn't match their role name. Any new mutating endpoint should pair `requireRole()` (what kind of actor) with `requirePermission()` (what they're specifically allowed to do) — the two are independent layers, not one replacing the other.

**Role model (DB-backed, `backend/prisma/schema.prisma`'s `Role` enum — see `planroles.md`):** `SUPER_ADMIN` (platform company, no `companyId` ever) · `OPS_ADMIN` / `FINANCE_ADMIN` / `SUPPORT_AGENT` / `ONBOARDING_OFFICER` / `REPORTING_ONLY` (the five Admin Dashboard roles above — stubbed, real accounts exist via `prisma/seed.ts`, but nothing gates on them until Phase 13) · `COMPANY_ADMIN` a.k.a. Parking Manager (owns exactly one `Company`) · `ONFIELD_ATTENDANT` (belongs to exactly one `Company`, created by that company's `COMPANY_ADMIN` — the existing `POST /provider/attendants` flow) · `DRIVER`. "Belongs to exactly one company" is DB-enforced (`User_role_companyId_check`), not just app logic: `COMPANY_ADMIN`/`ONFIELD_ATTENDANT` always have a `companyId`, every other role never does. A second constraint (`User_one_company_admin_per_company`, a partial unique index) caps it at exactly one `COMPANY_ADMIN` per `Company` — never route a second admin onto an existing company's `companyId` without also transferring `Company.ownerId`, or the insert will fail. Any new code path that creates or re-roles a `User` must go through `lib/roles.ts`'s `isCompanyScopedRole()` (or hit the constraint directly) — don't hand-roll the company/role consistency check again. `COMPANY_ADMIN` specifically can never be assigned via `PATCH /admin/users/:id/role` — only `signupProvider` may create one, since only it creates the matching `Company` atomically.

**`POST /provider/attendants` (see `planattendantcreate.md`):** `CreateAttendantInput` has no `password` or `companyId` field, on purpose — the manager can't supply either. `companyId` is always the manager's own (`users.service.ts::createAttendant`); the initial login credential is generated server-side (`lib/credentials.ts`'s `generateLoginCode()`), hashed exactly like a normal password, and returned exactly once in the response for the manager to relay to the attendant — never stored or logged in plaintext, never retrievable again. Any future "X creates a Y's account" endpoint should reuse `generateLoginCode()`, not invent a new client-supplied-credential path.

**Shift-start PIN, `POST /auth/pin/verify` (`ONFIELD_ATTENDANT` only, see `planpinauth.md`):** created alongside the login credential above — `createAttendant` also generates a 4-digit PIN (`lib/credentials.ts`'s `generatePin()`), hashes it (`User.pinHash`), and returns it once in the same response, never stored/logged in plaintext. This is deliberately **not** a second login mechanism: it's a post-auth "you're physically at this terminal" gate the mobile attendant app asks for after a real credentialed login, so the endpoint sits behind `requireAuth` + `requireRole(ONFIELD_ATTENDANT)` — a leaked or guessed PIN can never establish a session on its own, only confirm one that already exists. That's what makes a 4-digit space (10,000 combos) an acceptable tradeoff, backed by `pinRateLimiter` (5 attempts/15 min, keyed by user id) and a DB-level `User_pin_role_check` CHECK constraint restricting `pinHash` to `ONFIELD_ATTENDANT` rows. Both outcomes audit (`attendant.shift_start` / `attendant.shift_start_failed`). Any future PIN-reset flow should call the existing `POST /provider/attendants/:id/revoke-sessions` (see the device/session bullet in §7) to force re-auth, then reuse `generatePin()` — don't invent a second PIN-issuance path.

**Company (Operator) — minimum viable (`backend/src/modules/companies`, see `plancompanies.md`):** `id`, `name`, `status` (`PENDING` default / `ACTIVE` / `SUSPENDED`, no transition restrictions), `ownerId`, `createdAt`. `GET /admin/companies` and `PATCH /admin/companies/:id/status` are `SUPER_ADMIN`-only. `status` is enforced, narrowly: `company.service.ts`'s `assertCompanyActive()` blocks the three actions that grow a company's footprint — creating a parking spot, uploading an entrance photo, creating an attendant — with a `403` unless the company is `ACTIVE`. Reads and cleanup actions (listing, deactivating an attendant) are never blocked. Any new mutating endpoint on the `COMPANY_ADMIN`/`ONFIELD_ATTENDANT` side that *creates or expands* something should call `assertCompanyActive(companyId)` too — it isn't automatic. Reviewer/reason/timestamp fields on `Company`, and the broader independently-toggleable-permission system this paragraph's first sentence describes, are still the named Phase 2 extension.

---

## 6. Key Data Concepts

**Booking statuses** (use these exact states — don't invent new ones without updating this file):
`Pending payment → Confirmed → Checked in → Completed`, with side branches to `Cancelled`, `Expired`, `No-show`, `Disputed`, `Refunded`.

**Dispute categories:** reserved space unavailable, parking location closed, incorrect charge, payment completed but booking not confirmed, vehicle damage, overstay disagreement, staff behavior, wrong location information.

**Capacity model per facility:** `total capacity = reservable capacity + walk-in capacity`, tracked separately at all times (see Rule 2 above). Phase 2 adds zone/floor/individual-space granularity — don't hardcode a flat capacity number in a way that blocks that later.

**Vehicle categories:** motorcycle, small car, sedan, SUV, minibus, delivery vehicle.

---

## 7. Cross-Cutting Requirements (apply to all four apps)

- **Localization:** Amharic and English from day one. Local date/time/currency formats. Ethiopian phone-number formatting. Landmark-based addressing (GPS alone is often insufficient in Addis Ababa) — every facility needs written/photo landmark directions, not just coordinates.
- **Low-connectivity / offline-first:** The Driver App and Attendant App must function with intermittent connectivity — cached booking codes, offline check-in/check-out, automatic background sync, conflict detection, duplicate prevention. Design offline sync as a first-class concern, not an afterthought bolted on later.
- **Payments:** Mobile money, bank payment, and cash all need first-class support — cash isn't a fallback, it's a primary payment path for walk-ins and many drivers.
- **Notifications:** Push, SMS, and in-app — SMS matters as much as push given connectivity variance.
- **Security:** Phone-number/OTP verification, role-based permissions, audit logs on all administrative and booking-modifying actions, session expiration, encrypted data at rest and in transit.
- **Device/session tracking (`DeviceSession`, see `planDeviceSessions.md`):** one row per (user, device), separate from `RefreshToken`'s per-rotation audit chain (which is unchanged — theft-reuse detection still works exactly as before). `lastLoginAt` only moves on a real credentialed login; `tokenIssuedAt`/`tokenExpiresAt` move on every silent refresh. Self-service `GET/DELETE /api/auth/sessions` ("security settings"); `POST /api/provider/attendants/:id/revoke-sessions` and `POST /api/admin/users/:id/revoke-sessions` force re-authentication without deactivating the account — the latter is Phase 13's suspicious-login building block, the former is what any future "reset attendant PIN" flow should call before reissuing (PIN auth itself now exists — see the shift-start PIN paragraph in §5). All three clients (`apps/web`'s `lib/deviceId.ts`, `apps/mobile`/`apps/mobile_attendant`'s `core/device/device_id_storage.dart`) persist and send a real `X-Device-Id` — falls back to a fresh per-login id only if a header is somehow missing.
- **Logging & error tracking:** every log line is tagged `request_id`/`actor_id`/`company_id`/`facility_id` (whichever apply) via `backend/src/lib/logContext.ts` — this is what makes "filter by facility" possible when debugging a capacity dispute; don't bypass it by logging through a differently-scoped logger. Error tracking is Sentry (`backend/src/lib/errorTracking.ts`, `SENTRY_DSN`-gated, safe to leave unset in local/staging without one). "Capacity counter went negative" has a standing alert (`lib/alerts.ts`, tag `alert=capacity-counter-negative`) — this must never happen per the core principle in §1; any new code path that mutates `ParkingSpot`'s occupied columns must go through `capacity.service.ts`, not a raw update, or it loses this alert. See `planlogging.md`.

---

## 8. Build Priority (MVP first — do not build Phase 2 features early)

Priorities are labeled in the source spec as **MVP**, **Phase 2**, and **Advanced**. Default to MVP scope unless explicitly told otherwise.

**MVP cuts across all four apps as follows:**

- **Admin Dashboard:** user management; operator approval; facility management; booking management; basic payment/refund management; commission and settlement reports; complaint management; basic reporting; roles and permissions.
- **Driver App:** phone registration; vehicle management; search by location/date; parking details; reservation; payment; QR/numeric codes; entrance navigation; check-in/check-out; cancellation; notifications; support.
- **Parking Manager App:** facility occupancy; upcoming reservations; QR/code verification; vehicle entry/exit; walk-in registration; cash and digital payment recording; shift management; daily reconciliation; incident reporting; offline operation.
- **Onsite Attendant App:** shift start/end; reservation verification (QR, code, plate, phone lookup); vehicle entry/exit; walk-in registration with separate capacity pool; cash/mobile-money/bank payment recording; incident reporting; offline verification and sync; personal shift reports.

**Explicitly deferred past MVP:** dynamic pricing, recurring/monthly bookings, corporate accounts, loyalty/wallet systems, ANPR/gate-barrier automation, sensor-based occupancy, advanced analytics (heatmaps, forecasting), two-factor auth, multi-facility management for a single manager.

---

## 9. When Working on This Codebase

- If a change touches booking state, capacity counts, or payment status, check it against §4 (Business Rules) before writing it.
- If a change adds a new screen/feature, check §8 to confirm it's actually MVP scope before building it — flag Phase 2 asks rather than silently building them.
- If a change affects the Attendant App, keep its permission surface minimal per §5 — resist the urge to "just add" a manager-level control for convenience.
- Assume intermittent connectivity is the norm for the Driver App and Attendant App, not the exception — new features on these apps need an explicit offline behavior, even if it's just "gracefully disabled until reconnect."
- Prefer Amharic/English parity in any UI-facing string changes; don't hardcode English-only copy.

---

*Source: Smart Parking Platform — Functional Requirements for Ethiopia (July 21, 2026), plus the Onsite Parking Attendant App addendum.*