# Device/Session Tracking — Implementation Record

## Why not just add columns to `RefreshToken`

`RefreshToken` already tracks most of the requested shape per-token (`userId`, `expiresAt`≈`token_expires_at`, `revokedAt`≈`is_revoked`, `createdAt`≈`token_issued_at`, `userAgent`, `ip`) — but it creates a **new row on every rotation**, chained via `replacedBy`, specifically so a reused/already-rotated token is detectable as theft (`auth.service.ts`'s existing reuse-detection check). Adding `device_id`/`device_type` directly to that table would conflate two different concerns: a security audit trail of every token ever issued (correctly append-only) vs. "what devices does this user currently have," which needs to be a small, mutable, per-device summary that survives rotation.

Built as a separate `DeviceSession` model instead: one row per `(userId, deviceId)` (`@@unique`), linked forward from `RefreshToken` via a new nullable `deviceSessionId` FK. The rotation/theft-detection mechanism in `auth.service.ts` is completely unchanged — `DeviceSession` just rides along.

## Fields, and how each one gets its value

| Field | Source |
|---|---|
| `user_id` | as given |
| `device_id` | `X-Device-Id` header if the client sends one, else a fresh UUID per login (see limitation below) |
| `device_type` | `X-Device-Type` header (`ios`/`android`/`web`, case-insensitive), defaults `WEB` if absent or unrecognized |
| `last_login_at` | set only in `startDeviceSession()` — called from `login()` and `issueSession()` (both signup paths). Never touched by token refresh. |
| `token_issued_at` / `token_expires_at` | set in `startDeviceSession()` at login, updated in `continueDeviceSession()` on every silent refresh |
| `is_revoked` | flipped by: self-service revoke, `logout()`, `revokeAllTokensForUser()` (deactivation, admin/manager-initiated bulk revoke) |

`RefreshToken.deviceSessionId` is how `continueDeviceSession()` finds the right row during rotation *without* depending on the client resending `X-Device-Id` on every refresh call — only the initial login needs it. The link is carried forward automatically: each new `RefreshToken` row created during rotation inherits the previous one's `deviceSessionId`.

## Client-side device id persistence (all three apps, added in a follow-up pass)

Originally shipped with clients not sending `X-Device-Id` at all - flagged explicitly as a gap rather than glossed over. Closed:

- **`apps/web`** — `lib/deviceId.ts`: `crypto.randomUUID()`, persisted in `localStorage` (not memory, unlike `authToken.ts`'s access token - a device id needs to survive a hard refresh, and unlike the access token it isn't a bearer credential, so XSS-memory-only isn't the relevant threat model here). Sent from the one centralized `rawRequest()` in `lib/api.ts`, so every API call carries it, not just auth ones.
- **`apps/mobile`** and **`apps/mobile_attendant`** — `core/device/device_id_storage.dart`: reuses the same `flutter_secure_storage` backing as `TokenStorage` (Keychain/Keystore) rather than adding a second storage dependency for one value, generates a random 128-bit hex id (not a canonical UUID - the backend doesn't care about format, `Random.secure()` needs no new package). `AuthApi`'s `_baseHeaders` getter became `async` to read it (small, mechanical ripple to every call site inside that one file: `headers: _baseHeaders` → `headers: await _baseHeaders`). Also sends `X-Device-Type` via `defaultTargetPlatform`.

Not verified against a running emulator/simulator (none available in this environment) - verified via `dart analyze`/`tsc --noEmit` (all three clean) and code review against the already-proven backend behavior (the previous curl-based verification with these exact headers already confirmed the DeviceSession side works; this pass is "make the real client send what curl was simulating," not new backend logic).

With this in place, "this device" is now actually recognized across separate logins in every client, not just within one login's token-refresh chain - the `deviceSessionId` FK chain (below) was already robust to that; the header propagation was the missing piece for the `startDeviceSession()` upsert to find the same row across two unrelated logins in the same app.

## The two named use cases

**Self-service ("security settings"):** `GET /api/auth/sessions` lists the caller's own sessions; `DELETE /api/auth/sessions/:id` revokes one (scoped to `userId`, 404s on someone else's session id, no special permission needed since it's self-scoped). Wired through `idempotent()` on the revoke call per the CLAUDE.md idempotency convention.

**"Reset attendant PIN" / Phase 13 suspicious-login handling:** there's no PIN auth system in this backend at all yet (email+password is the only mechanism, including for attendants) — building a fake PIN system just to wire this up would be scope creep into an unrelated, unresolved design question (`planauthentication.md` left PIN-vs-password for attendants as an open question, never resolved). What *is* real and buildable: the session-revocation primitive both features need.

- `POST /api/provider/attendants/:id/revoke-sessions` (`COMPANY_ADMIN`, `CAN_MANAGE_STAFF`, scoped to their own company's attendant via the existing `getCompanyAttendantOrThrow`) — forces re-auth without touching `isActive`. This is deliberately a *different* function from `deactivateCompanyAttendant` (which also disables the account) — a PIN reset should let the attendant straight back in with the new PIN, not lock them out.
- `POST /api/admin/users/:id/revoke-sessions` (`SUPER_ADMIN`, `CAN_SUSPEND_ACCOUNTS`) — the general Phase 13 case, any user.

Both are thin wrappers around the existing `revokeAllTokensForUser()`, which now also revokes `DeviceSession` rows (previously it only touched `RefreshToken`) — so `deactivateCompanyAttendant`/`deactivateUserAsAdmin`, which already called it, got this for free.

## Verified end to end against the live server and Postgres

- Login with `X-Device-Id`/`X-Device-Type` headers → `GET /auth/sessions` shows the exact device id/type, `lastLoginAt` set.
- Refresh → `lastLoginAt` unchanged, `tokenIssuedAt` advanced (confirmed with real timestamps, not just code review).
- Self-revoke a session → the underlying refresh token immediately stops working (`401 Invalid or expired refresh token`).
- Full "PIN reset" scenario: attendant logs in from a device → company admin calls `revoke-sessions` → attendant's old refresh token is dead → attendant logs in again successfully (account was never deactivated).

## Not done

- No PIN authentication system - "reset attendant PIN" only got the session-revocation half; the PIN mechanism itself is still an open question from `planauthentication.md`.
- No pagination/filtering on `GET /auth/sessions` (a user's device list is small; not worth the complexity yet).
- Existing `RefreshToken` rows issued before this migration have `deviceSessionId = NULL` permanently - no backfill was possible (no device id was ever captured for them). They'll naturally rotate into linked sessions on next refresh, or age out on expiry.
