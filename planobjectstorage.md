# Object Storage — Implementation Prompt

## Task

Set up S3-compatible object storage for the platform's photo and document uploads, behind a single storage interface with three swappable backends so local dev, small-scale/staging testing, and production can each use the right one without touching call sites.

## Background & Current State

Grounded against the current schema (`backend/prisma/schema.prisma`) and modules (`backend/src/modules/`):

- Only `User`, `Company`, `ParkingSpot`, `RefreshToken`, `AuditLog` exist today. There is **no** `Booking`, `ParkingSession`, `Incident`, or `Payment` model yet — those are prerequisites for the `vehicle-photos/{session_id}/`, `incident-photos/{incident_id}/`, and `receipts/{payment_id}/` prefixes to have a real foreign key to key off. `license-docs/{company_id}/` can be wired up today since `Company` already exists.
- `ParkingSpot.photos` is currently a bare `String[]` — presumably raw URLs/paths. This needs to move to keys resolved through the new storage interface rather than stored as public URLs, so `entrance-photos/{facility_id}/` (facility = `ParkingSpot.id` in the current schema — there is no separate `Facility` model) becomes the first real consumer.
- No object-storage SDK is in `backend/package.json` yet. No storage client exists under `backend/src/lib/` (compare with the existing `redis.ts`, which is the pattern to follow: a thin client wrapper with a comment explaining its failure-mode contract).
- `docker-compose.yml` has `postgres`, `redis`, `rabbitmq`, `backend`, `web` — no object-storage service yet.

## Buckets / Prefixes

Create separate buckets or prefixes now so retention/lifecycle policies can differ later even though they share one interface today:

| Prefix | Keyed by | Notes |
|---|---|---|
| `entrance-photos/{facility_id}/` | `ParkingSpot.id` | facility == ParkingSpot until a dedicated Facility model exists |
| `vehicle-photos/{session_id}/` | future `ParkingSession.id` | blocked on session model |
| `incident-photos/{incident_id}/` | future `Incident.id` | blocked on incident model |
| `receipts/{payment_id}/` | future `Payment.id` | blocked on payment model |
| `license-docs/{company_id}/` | `Company.id` | **sensitive** — signed URLs only, never a public bucket policy |

Apply the signed-URL-only rule to `license-docs/` at minimum; default the rest to signed URLs too unless a prefix has an explicit product reason to be public (none currently do).

## Required: a single `StorageProvider` interface, three backends

Add one interface (e.g. `backend/src/lib/storage/` following the existing `lib/` convention) with three interchangeable implementations, selected by env var — not by editing call sites:

1. **Local backend** — stores bytes directly in Postgres (or on local disk, keyed in Postgres) for local development and tests. No external service required. This is the default for `NODE_ENV=development`/`test`.
2. **Small-scale cloud backend** — an S3-compatible service (e.g. MinIO via docker-compose, or a low-cost managed bucket) for staging/small-scale testing without touching real AWS infra.
3. **Amazon S3 backend** — production, using the real AWS SDK against real buckets.

Design notes:
- All three implement the same interface (put/get/delete/getSignedUrl at minimum) so business logic never branches on which backend is active.
- Selection via an env var following the existing `env.ts` zod-schema pattern (e.g. `STORAGE_PROVIDER=local|cloud|s3`), validated at startup the same way `env.ts` currently refuses to boot on bad config.
- `license-docs/` signed-URL generation must work identically across all three backends — including the local one, so dev/test can exercise the same access-control code path as production.
- Follow the `redis.ts` precedent: document the backend's failure-mode contract in a short comment (what happens if the store is unreachable), don't over-engineer beyond what's needed to satisfy the interface.

## Non-negotiables (from CLAUDE.md §7)

- Encrypted at rest and in transit for all uploaded content.
- `license-docs/` restricted via signed URLs only — never a public bucket policy, in any of the three backends.
- No feature here should assume constant connectivity — if this interface is ever called from an offline-capable flow (Attendant/Driver apps), uploads must queue and sync rather than fail hard.

## Open questions — resolved during implementation

> [!IMPORTANT]
> **Session/Incident/Payment models don't exist yet.** Resolved as (a): built the interface plus key-builders for all five prefixes, but only wired a real endpoint for `entrance-photos` (the one backed by an existing model, `ParkingSpot`). `vehicle-photos`, `incident-photos`, and `receipts` are ready-to-use functions in `backend/src/lib/storage/prefixes.ts` with no caller yet. `license-docs` has a key-builder too, but no upload endpoint — there's no `company` module (routes/controller) to hang it on yet; `Company` today is only touched from the auth/signup flow.

> [!IMPORTANT]
> **Small-scale cloud backend choice**: resolved as MinIO, added to `docker-compose.yml` (`minio` + a one-shot `minio-init` that creates the `parkspot-uploads` bucket). Zero AWS dependency for local/staging, and `S3StorageProvider` talks to it with the exact same code path used against real S3 in production — only `STORAGE_ENDPOINT`/`STORAGE_FORCE_PATH_STYLE`/credentials differ.

> [!IMPORTANT]
> **`ParkingSpot.photos: String[]` migration**: left untouched. The new `POST /api/provider/parking-spots/:id/entrance-photo` endpoint returns `{ key, signedUrl }` directly rather than writing into `photos`, since `photos` currently holds permanent client-supplied URLs and a signed URL expires — conflating the two needs a real product decision (backfill vs. resolve-on-read vs. drop), not an implicit choice made inside this task.

## What was implemented

- `backend/src/lib/storage/` — `StorageProvider` interface (`types.ts`), prefix key-builders for all five categories (`prefixes.ts`), and three backends: `LocalStorageProvider` (Postgres-backed, via the new `StoredObject` model/migration), `S3StorageProvider` (used for both `cloud`/MinIO and `s3`/production — same class, different config), selected by `getStorageProvider()` in `index.ts` based on `STORAGE_PROVIDER`.
- `STORAGE_PROVIDER=local` generates real signed URLs too (`localSignedUrl.ts`, HMAC-based), served through `GET /api/storage/local-objects/*` (`modules/storage/`), so dev/test exercises the same access-control shape as production instead of an unauthenticated shortcut.
- `backend/src/config/env.ts` validates storage config at startup and refuses to boot with `STORAGE_PROVIDER=local` in production, or with `cloud`/`s3` missing bucket/credentials.
- `docker-compose.yml` gained a `minio` + `minio-init` service pair for the small-scale backend.
- One real integration point: `POST /api/provider/parking-spots/:id/entrance-photo` (provider-owned, multipart, image-only, 8MB cap via `middleware/upload.ts`) uploads through the interface using `entrancePhotoKey()` and returns a signed URL.
- Not done: no endpoint for `license-docs` (no company module exists yet), no wiring for the three prefixes blocked on missing models.
