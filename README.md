# parkhost

Smart parking marketplace platform for drivers and parking spot providers.

A parking marketplace: drivers find and book spots, providers list and manage spots, a super
admin oversees the platform. This monorepo holds the web dashboard, the driver mobile app, and
the backend that authenticates and authorizes all three.

```
apps/web       Next.js - Super Admin and Provider web dashboards
apps/mobile    Flutter - Driver mobile app
backend        Express + TypeScript + Prisma + PostgreSQL - auth & RBAC API
packages       Shared TypeScript types
docker-compose.yml   One-command local stack: Postgres, Redis, RabbitMQ, backend, web
```

## What's real vs. demo

Role-based authentication, JWT sessions, and authorization are fully implemented and
production-grade (see `backend/README.md` for the security model). Everything else - the
charts, bookings, spot listings, earnings, etc. - runs on demo/mock data on purpose, so the UI
has something to show without a full booking/payments backend behind it.

## Run everything with Docker

```bash
cp backend/.env.example backend/.env
docker compose up -d --build
```

- Web: http://localhost:3000
- API: http://localhost:4000
- Postgres: localhost:5433 (remapped from 5432 to avoid clashing with other local projects)

The backend container runs migrations and seeds three accounts on startup:

| Role | Email | Password |
|---|---|---|
| Super Admin | `admin@parkspot.com` | `ChangeMe!Admin123` |
| Provider | `provider@parkspot.com` | `ChangeMe!Provider123` |
| Driver | `driver@parkspot.com` | `ChangeMe!Driver123` |

Rotate these before using the stack anywhere beyond your own machine - see `backend/.env.example`.

## Run without Docker

See `backend/README.md` for the API, and each app's own README/AGENTS.md (`apps/web`,
`apps/mobile`) for its dev server / `flutter run` instructions.
