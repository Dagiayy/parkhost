# ParkSpot Backend

Role-based authentication & authorization API for ParkSpot. Express + TypeScript + Prisma + PostgreSQL.

Everything outside auth (spots, bookings, earnings, etc.) is intentionally out of scope here — the web/mobile
frontends still render that with demo data. This service is production-grade for the one thing it does:
login, sessions, and role enforcement for three roles: `SUPER_ADMIN`, `PROVIDER`, `DRIVER`.

## Security model

- Passwords hashed with bcrypt (12 rounds), never logged, never returned in any response.
- Access tokens: short-lived (15 min) JWTs sent in the `Authorization: Bearer` header, kept in memory on the client (never in `localStorage`).
- Refresh tokens: opaque random tokens, stored **hashed** in the DB, delivered only via an `httpOnly`, `SameSite=Strict`, path-scoped (`/api/auth`) cookie. Rotated on every use; reuse of a revoked token revokes the whole session family (theft detection).
- Authorization is enforced server-side per request (`requireRole`) — the frontend hiding a button is a UX nicety, not a security boundary.
- Generic "invalid email or password" on login failure with constant-time-ish comparison against a dummy hash, so the API doesn't leak which emails exist.
- `express-rate-limit` on `/api/auth/*` (10 req / 15 min / IP) to blunt brute force.
- `helmet` for security headers, strict CORS allowlist (`CORS_ORIGINS`), 100kb JSON body limit.
- Every login/refresh/logout (success and failure) is written to `AuditLog` with actor, IP, and user agent.
- All input validated server-side with `zod` before it touches business logic.
- Startup fails fast if required env vars are missing or (in production) if JWT secrets are still the dev defaults.

## Setup

```bash
cp .env.example .env      # then edit secrets for anything beyond local dev
npm install
docker compose -f ../docker-compose.yml up -d postgres
npm run prisma:migrate      # creates tables
npm run prisma:seed         # creates the 3 demo users (admin/provider/driver)
npm run dev                 # http://localhost:4000
```

## API

| Method | Path                | Auth              | Description |
|--------|----------------------|-------------------|--------------|
| POST   | `/api/auth/login`    | none              | Body `{ email, password }` → `{ accessToken, user }` + sets refresh cookie |
| POST   | `/api/auth/refresh`  | refresh cookie    | Rotates refresh token → new `{ accessToken, user }` |
| POST   | `/api/auth/logout`   | refresh cookie    | Revokes the current refresh token |
| GET    | `/api/auth/me`       | Bearer token      | Current user profile |
| GET    | `/api/admin/overview`    | Bearer token, role `SUPER_ADMIN` | Demo admin dashboard payload |
| GET    | `/api/provider/overview` | Bearer token, role `PROVIDER`    | Demo provider dashboard payload |
| GET    | `/api/driver/overview`   | Bearer token, role `DRIVER`      | Demo driver dashboard payload |

## Seed accounts (development only)

Defined in `.env` (`SEED_*`). Defaults ship in `.env.example` — change them before deploying anywhere shared.
