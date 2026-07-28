# Manager-Creates-Attendant — Hardening Record

## What was already correct

Two of the four asks were already satisfied by earlier work, verified rather than rebuilt:

- **Company scoping**: `CreateAttendantInput` (`users.schemas.ts`) never had a `companyId` field — the new attendant's `companyId` has always come from `provider.companyId` (the authenticated manager's own JWT-derived company), never from the request body. There's no input path for a manager to target a different company, so "reject if it doesn't match" doesn't apply — there's nothing to compare against. Verified directly: sent a `companyId` for an unrelated company in the request body, the created attendant was scoped to the *caller's* company regardless (the extra field was silently stripped by zod). Also verified an unrelated company's manager gets a `404` (not the attendant's data) trying to act on it - existing `getCompanyAttendantOrThrow` scoping, untouched.
- **Audit logging**: already wired (`planauditlog.md`). Renamed the action from `user.create` to the more specific `attendant.create` per this request's exact wording, added to `AUDIT_ACTIONS`. `user.create` stays reserved for a future generic admin-creates-user flow (Phase 13) rather than being deleted.

## What was new: server-generated login credential

`CreateAttendantInput` had a client-supplied `password` field - a manager set the attendant's initial password directly. Removed. `lib/credentials.ts`'s `generateLoginCode()` generates an 8-character code from a 32-character alphabet excluding visually-ambiguous characters (`0`/`O`, `1`/`I`/`L`) using `crypto.randomInt` (not `Math.random` - this is a real credential), hashed with the same `bcrypt`/`PASSWORD_HASH_ROUNDS` as every other password, stored in the same `passwordHash` column. Returned exactly once, in the `201` response body (`{ attendant, loginCode }`) - never stored in plaintext anywhere, never included in the audit row's `afterState` (an audit row isn't a secrets store), no endpoint exists to retrieve it again.

### Scope decision: this is not a PIN-authentication system

The request calls this a "login PIN/employee code." Read literally, that could mean either (a) a server-generated value going through the *existing* password-based login flow, or (b) a new, separate PIN-authentication mechanism (a distinct login endpoint, its own rate-limiting, etc.) - specifically the thing `planauthentication.md` and `planDeviceSessions.md` both already flagged as an unresolved open question for the mobile attendant app. Built (a): the security properties the request actually specifies ("hash it like a password," "don't let it be client-supplied") are exactly what a generated-password pattern needs, and building (b) would mean making a real auth-architecture decision that was explicitly left open twice before, not "extending an existing endpoint." If PIN auth as a distinct mechanism gets designed later, this generated code is a reasonable default for what a first login-after-creation flow reduces to either way.

## Verified end to end against the live server and Postgres

- Created an attendant with an attacker-style payload (`password`, `companyId` for a different company both included in the request) - both silently ignored, the returned attendant is scoped to the caller's own company.
- The returned `loginCode` (`"47MY3YZV"`) successfully logs the attendant in through the normal `POST /auth/login` - confirms the hash round-trips correctly, not just that hashing happened.
- Read the `User.passwordHash` column directly from Postgres - a bcrypt hash, not the plaintext code.
- Read the `AuditLog` row directly - `action: "attendant.create"`, correct `companyId`, correct `beforeState`/`afterState`, no trace of the login code anywhere in it.
- A second, unrelated company's manager gets `404 Attendant not found` trying to deactivate the first company's attendant - confirms scoping isolation held, not just creation-time scoping.

## Not done

- No "change my password" endpoint exists for the attendant to replace the generated code with something they chose - the code is durable until a manager explicitly resets it (once that action exists) or the account is recreated. Out of scope for "extend the create endpoint," but worth flagging: right now a lost/forgotten `loginCode` has no self-service recovery path.
- No expiry or forced-rotation on the generated code (e.g., "must be changed on first login"). Not requested; noted as a natural follow-up once a password-change flow exists.
