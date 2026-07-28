# API Style & Idempotency Convention — Implementation Record

## API style: REST

Confirmed REST (already the de facto style — every existing route is a plain Express/REST endpoint). Recorded as a durable decision in `CLAUDE.md` (§4 addendum) so it doesn't get re-litigated per feature. No code change beyond the doc — there was never any GraphQL in this codebase to migrate away from.

## Idempotency convention

`backend/src/middleware/idempotency.ts` — `idempotent()`, an optional Express middleware. If a request has no `Idempotency-Key` header it's a no-op (`next()`); existing callers are unaffected. If present:

- Claims the key by inserting a row (`key`, `endpoint`, `userId`, `requestHash`, status `PENDING`) before the handler runs — a concurrent duplicate (same key, request still in flight) hits the unique constraint and gets **409 `RequestInProgress`**, not a second execution.
- A duplicate key with a **different** request body/file gets **422 `IdempotencyKeyReuse`** rather than silently replaying the wrong response.
- A duplicate key with the same request gets the stored response replayed verbatim (status, body, and any `Set-Cookie` headers) — the handler never runs a second time.
- Responses **≥ 500 are not cached** — the pending row is deleted instead, so a transient failure can be retried for real rather than replaying the same failure forever. This also covers a dropped connection (`res.on('close')` before `finish`).
- Records expire after 24h (`expiresAt` column, indexed) — no active cleanup job yet, see "Not done" below.

Storage: `IdempotencyKey` Prisma model / Postgres (`prisma/migrations/20260725090000_idempotency_keys`, `.../20260725100000_idempotency_key_response_headers`), not Redis — a lost idempotency record could mean a duplicate charge or duplicate booking later, so it needs the same durability guarantee as the mutation it's guarding, not a cache's "fine to lose" contract (see `lib/redis.ts`'s comment on what Redis is and isn't trusted for).

### Beyond the literal spec, and why

The request described `(idempotency_key, endpoint, response, created_at)` — the concurrent-request handling (409), the request-hash mismatch check (422), and the "don't cache 5xx" rule aren't explicitly asked for but are well-known correctness gaps in a naive version of this pattern (this is how Stripe's idempotency keys actually behave). Given "Phase 10 depends on it," it seemed right to close these now rather than leave them as a second pass.

### Cookie replay (fixed)

A replayed response short-circuits before the handler runs, so it originally returned the cached JSON body only — it did not re-run response side effects like setting cookies, and `auth.controller.ts`'s signup handlers set a refresh-token cookie for web clients. Fixed: the `res.json` override now also captures `res.getHeader('set-cookie')` at response time (whatever the handler queued via `res.cookie()` before calling `res.json`) and stores it in a new `responseHeaders` column (`{ "set-cookie": string[] }` — deliberately not a general header replay; most headers like `Content-Length`, rate-limit counters, or `Date` shouldn't be replayed verbatim, but a browser-facing signup/login must still get its refresh-token cookie). On replay, `res.setHeader('Set-Cookie', ...)` is called before the body is sent.

Verified against the live server: a web-client signup and its idempotent replay produced **byte-identical** `Set-Cookie` headers (same token, same `Max-Age`/`Expires`) on both requests. Mobile clients are unaffected (they never call `res.cookie()`, so there's nothing to capture or replay).

## What's wired today

No `Booking`/`ParkingSession`/`Payment` model exists yet, so the endpoints actually named in the request — check-in, check-out, walk-in registration, cash payment — don't exist to wire. Same situation as `planobjectstorage.md`/`planjobqueue.md`: the convention is built and proven against every mutating endpoint that exists today and has a real reason to need it:

- `POST /auth/signup/driver`, `POST /auth/signup/provider` — a retried signup without this would 409 on its own success (`assertEmailAvailable`); with it, a replay returns the original 201 + session instead.
- `POST /provider/parking-spots` — create.
- `POST /provider/parking-spots/:id/entrance-photo` — upload (request hash includes file metadata, not full file bytes — see comment in `idempotency.ts`).
- `PATCH /admin/parking-spots/:id/approve`, `PATCH /admin/parking-spots/:id/reject` — same reasoning as signup: `getPendingSpotOrThrow` 409s on a second review, so a network-drop retry of a *successful* review needs the replay to avoid looking like a client error.
- `POST /provider/attendants` — create, same email-uniqueness reasoning as signup.

Verified end to end against the local Postgres: first request succeeds, a replay with the same key+body returns the byte-identical response (confirmed via the actual JWT in the response, not just "a token"), a same-key-different-body request gets 422, two concurrent identical requests produce exactly one 201 and one 409, and a second identical parking-spot creation resulted in exactly one row (not two).

**Deliberately not wired**: `login`/`refresh` (refresh already has its own, stronger reuse-detection security response — layering generic idempotency replay on top would let a stolen key holder get a stale token back instead of triggering theft detection) and `deactivate`/`role-update` endpoints (already idempotent by construction — setting a fixed end state twice is harmless without this middleware).

## Not done

- No cleanup job for expired `IdempotencyKey` rows. The table will grow unbounded without one. Adding a 9th named BullMQ queue for this felt like scope creep for "fix the idempotency convention" specifically — the natural place is a small repeatable job alongside `capacity-reconciliation` in `lib/queue/scheduler.ts` (see `planjobqueue.md`) whenever that's picked up.
- Not applied to `check-in`/`check-out`/`walk-in-registration`/`cash-payment` — they don't exist yet. Per the addendum now in `CLAUDE.md`, whoever builds them must use `idempotent()`, not a bespoke dedup check.
