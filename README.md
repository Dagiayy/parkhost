<p align="center">
  <img src="https://img.shields.io/badge/ParkHost-Smart%20Parking-F5C84C?style=for-the-badge&labelColor=111111" alt="ParkHost" />
</p>

<h1 align="center">🅿️ ParkHost</h1>

<p align="center">
  <strong>Smart Parking Marketplace Platform</strong><br/>
  <em>Drivers find & book spots · Providers list & manage inventory · Admins oversee the platform</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/Flutter-02569B?style=flat-square&logo=flutter&logoColor=white" alt="Flutter" />
  <img src="https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/PostGIS-4EAA25?style=flat-square&logoColor=white" alt="PostGIS" />
  <img src="https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/RabbitMQ-FF6600?style=flat-square&logo=rabbitmq&logoColor=white" alt="RabbitMQ" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
</p>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Architecture](#-architecture)
- [Repository Structure](#-repository-structure)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
  - [Docker (Recommended)](#docker-recommended)
  - [Manual Setup](#manual-setup)
- [Default Accounts](#-default-accounts)
- [API Reference](#-api-reference)
- [Security Model](#-security-model)
- [Backend Modules](#-backend-modules)
- [Mobile Apps](#-mobile-apps)
- [Web Dashboard](#-web-dashboard)
- [Infrastructure Services](#-infrastructure-services)
- [Environment Configuration](#-environment-configuration)
- [Project Status](#-project-status)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🌐 Overview

**ParkHost** is a full-stack smart parking marketplace that connects three user types:

| Role | Interface | Purpose |
|:-----|:----------|:--------|
| 🚗 **Driver** | Flutter mobile app | Search nearby spots, book in real-time, pay, leave reviews |
| 🏢 **Provider** | Next.js web dashboard | List parking facilities, manage capacity & pricing, track earnings |
| 🔐 **Super Admin** | Next.js web dashboard | Approve facilities, manage users, view platform analytics, handle disputes |
| 🧑‍🔧 **Attendant** | Flutter mobile app | Gate/lot operations, QR verification, walk-in entry, shift management |

The platform is built as a **monorepo** with a modular architecture designed for a **monolith → microservices** migration path.

---

## 🏗 Architecture

```
┌──────────────┐  ┌───────────────┐  ┌────────────────┐  ┌────────────────┐
│  Driver App  │  │ Attendant App │  │  Admin Panel   │  │ Provider Panel │
│  (Flutter)   │  │   (Flutter)   │  │   (Next.js)    │  │   (Next.js)    │
└──────┬───────┘  └───────┬───────┘  └───────┬────────┘  └───────┬────────┘
       │                  │                  │                   │
       └──────────┬───────┴──────────┬───────┘                   │
                  │    HTTPS / WSS   │◄──────────────────────────┘
           ┌──────▼──────────────────▼───────┐
           │          API Gateway            │
           │  (rate-limit, auth, routing)    │
           └──┬──────┬──────┬──────┬────┬───┘
              │      │      │      │    │
     ┌────────┘      │      │      │    └──────────┐
     ▼               ▼      ▼      ▼               ▼
┌─────────┐   ┌──────────┐ ┌────────┐  ┌───────┐ ┌──────────┐
│  Auth   │   │ Booking  │ │  Geo   │  │  Pay  │ │  Notify  │
│ Service │   │ Service  │ │ Search │  │  Svc  │ │   Svc    │
└────┬────┘   └────┬─────┘ └───┬────┘  └───┬───┘ └────┬─────┘
     │             │           │           │          │
     ▼             ▼           ▼           ▼          ▼
┌────────────────────────────────────────────────────────────┐
│                 PostgreSQL 15 + PostGIS                    │
└────────────────────────────────────────────────────────────┘
        ┌─────────────┐              ┌──────────────┐
        │  Redis 7    │              │  RabbitMQ 3  │
        │  (cache +   │              │  (events +   │
        │   sessions) │              │   queues)    │
        └─────────────┘              └──────────────┘
```

---

## 📁 Repository Structure

```
parkhost/
├── apps/
│   ├── web/                    # Next.js 16 — Super Admin & Provider dashboards
│   ├── mobile/                 # Flutter — Driver mobile app
│   ├── mobile_attendant/       # Flutter — Onsite parking attendant app
│   └── api-gateway/            # API Gateway (planned)
│
├── backend/                    # Express + TypeScript + Prisma — Core API
│   ├── prisma/
│   │   ├── schema.prisma       # Full database schema (850+ lines)
│   │   ├── migrations/         # Prisma migration history
│   │   └── seed.ts             # Demo account seeder
│   └── src/
│       ├── config/             # Environment & app configuration
│       ├── middleware/         # Auth, rate-limit, validation, upload, idempotency
│       ├── modules/            # Domain modules (19 modules)
│       │   ├── auth/           # Login, registration, JWT, refresh tokens
│       │   ├── users/          # User CRUD & profile management
│       │   ├── companies/      # Provider company management
│       │   ├── facilities/     # Parking facility CRUD & admin review
│       │   ├── bookings/       # Reservation lifecycle
│       │   ├── capacity/       # Real-time lot capacity tracking
│       │   ├── pricing/        # Dynamic pricing & price change requests
│       │   ├── payments/       # Payment processing & reconciliation
│       │   ├── drivers/        # Driver profiles & vehicles
│       │   ├── vehicles/       # Vehicle registry
│       │   ├── reviews/        # Ratings & reviews
│       │   ├── incidents/      # Incident reporting
│       │   ├── notifications/  # Push & in-app notifications
│       │   ├── reports/        # Analytics & reporting
│       │   ├── sessions/       # Device session management
│       │   ├── storage/        # File upload management
│       │   ├── sync/           # Offline data synchronization
│       │   ├── audit/          # Audit log system
│       │   └── dashboard/      # Dashboard data aggregation
│       ├── lib/                # Shared utilities (logger, redis, queue, storage, etc.)
│       ├── jobs/               # Background job processors (BullMQ)
│       ├── server.ts           # HTTP server entry point
│       └── worker.ts           # Background worker process
│
├── services/                   # NestJS microservices (Phase 2)
│   ├── auth-service/           # Dedicated auth microservice
│   ├── booking-service/        # Booking microservice
│   └── geo-search-service/     # Geo-spatial search microservice
│
├── packages/
│   └── shared-types/           # Shared TypeScript type definitions
│
├── docs/                       # System documentation
│   └── ParkHost_Backend_System_Plan.md
│
├── docker-compose.yml          # One-command local stack
└── .github/workflows/          # CI/CD pipelines
```

---

## ⚙️ Tech Stack

### Backend
| Layer | Technology |
|:------|:-----------|
| **Runtime** | Node.js 20+ |
| **Framework** | Express 4 (monolith) · NestJS (microservices) |
| **Language** | TypeScript 5 |
| **ORM** | Prisma 6 |
| **Database** | PostgreSQL 15 + PostGIS |
| **Cache & Sessions** | Redis 7 (via ioredis) |
| **Job Queue** | BullMQ |
| **Message Broker** | RabbitMQ 3 |
| **Object Storage** | AWS S3 / MinIO (S3-compatible) |
| **Auth** | JWT (access + refresh token rotation) · bcrypt |
| **Validation** | Zod |
| **Logging** | Pino + pino-http |
| **Error Tracking** | Sentry |
| **Security** | Helmet · CORS · express-rate-limit · rate-limit-redis |
| **Testing** | Vitest |

### Frontend — Web
| Layer | Technology |
|:------|:-----------|
| **Framework** | Next.js 16 |
| **Language** | TypeScript 5 |
| **UI Library** | React 19 |
| **Styling** | Tailwind CSS 4 |
| **Charts** | Recharts |
| **Icons** | Lucide React |

### Frontend — Mobile
| Layer | Technology |
|:------|:-----------|
| **Framework** | Flutter (Dart 3) |
| **State Management** | Riverpod |
| **Maps** | flutter_map + latlong2 |
| **QR Codes** | qr_flutter (driver) · mobile_scanner (attendant) |
| **Auth Storage** | flutter_secure_storage |
| **Fonts** | Google Fonts |
| **Icons** | Lucide Icons |
| **i18n** | Flutter Localizations (Amharic + English) |

### Infrastructure
| Layer | Technology |
|:------|:-----------|
| **Containerization** | Docker + Docker Compose |
| **Production** | Kubernetes (planned) |
| **Object Storage (dev)** | MinIO |
| **Payments** | Stripe / Mobile Money (mock in dev) |
| **Push Notifications** | Firebase Cloud Messaging (planned) |

---

## 🚀 Getting Started

### Prerequisites

- **Docker & Docker Compose** (recommended) _or_
- **Node.js 20+**, **PostgreSQL 15**, **Redis 7** for manual setup
- **Flutter SDK 3.x** for mobile apps

### Docker (Recommended)

Spin up the entire stack with a single command:

```bash
# 1. Clone the repository
git clone https://github.com/Dagiayy/parkhost.git
cd parkhost

# 2. Configure environment
cp backend/.env.example backend/.env

# 3. Launch all services
docker compose up -d --build
```

This starts **7 containers**: PostgreSQL + PostGIS, Redis, RabbitMQ, MinIO (S3-compatible storage), Backend API, Background Worker, and the Web Dashboard.

| Service | URL |
|:--------|:----|
| 🌐 **Web Dashboard** | [http://localhost:3000](http://localhost:3000) |
| 🔌 **API Server** | [http://localhost:4000](http://localhost:4000) |
| 🗄️ **PostgreSQL** | `localhost:5433` _(remapped to avoid conflicts)_ |
| 📦 **Redis** | `localhost:6380` _(remapped to avoid conflicts)_ |
| 🐰 **RabbitMQ Management** | [http://localhost:15672](http://localhost:15672) |
| 📁 **MinIO Console** | [http://localhost:9001](http://localhost:9001) |

The backend container automatically runs **migrations** and **seeds demo accounts** on first startup.

### Manual Setup

#### Backend API

```bash
cd backend
cp .env.example .env          # Edit secrets for anything beyond local dev
npm install
npm run prisma:migrate        # Create database tables
npm run prisma:seed           # Seed demo accounts
npm run dev                   # Start API → http://localhost:4000
```

In a separate terminal, start the background worker:

```bash
cd backend
npm run worker                # Processes background jobs (BullMQ)
```

#### Web Dashboard

```bash
cd apps/web
cp .env.example .env.local    # Set NEXT_PUBLIC_API_URL
npm install
npm run dev                   # Start dashboard → http://localhost:3000
```

#### Mobile Apps

```bash
# Driver app
cd apps/mobile
flutter pub get
flutter run

# Attendant app
cd apps/mobile_attendant
flutter pub get
flutter run
```

> **Attendant default PIN:** `1234`

---

## 👤 Default Accounts

The seeder creates the following accounts for development:

| Role | Email | Password |
|:-----|:------|:---------|
| 🔐 Super Admin | `admin@parkspot.com` | `ChangeMe!Admin123` |
| 🏢 Provider | `provider@parkspot.com` | `ChangeMe!Provider123` |
| 🚗 Driver | `driver@parkspot.com` | `ChangeMe!Driver123` |
| 🧑‍🔧 Attendant | `attendant@parkspot.com` | `ChangeMe!Attendant123` |

> [!CAUTION]
> **Rotate all seed credentials** before deploying to any shared or production environment. Additional admin role accounts (Ops Admin, Finance Admin, Support Agent, Onboarding Officer, Reporting Only) are also seeded — see `backend/.env.example` for the full list.

---

## 📡 API Reference

### Authentication Endpoints

| Method | Endpoint | Auth | Description |
|:-------|:---------|:-----|:------------|
| `POST` | `/api/auth/login` | None | Login with email + password → access token + refresh cookie |
| `POST` | `/api/auth/refresh` | Refresh cookie | Rotate refresh token → new access token |
| `POST` | `/api/auth/logout` | Refresh cookie | Revoke current refresh token |
| `GET` | `/api/auth/me` | Bearer token | Get current user profile |

### Role-Specific Endpoints

| Method | Endpoint | Required Role | Description |
|:-------|:---------|:-------------|:------------|
| `GET` | `/api/admin/overview` | `SUPER_ADMIN` | Admin dashboard overview data |
| `GET` | `/api/provider/overview` | `PROVIDER` | Provider dashboard overview data |
| `GET` | `/api/driver/overview` | `DRIVER` | Driver dashboard overview data |

> See `backend/README.md` for the complete API specification.

---

## 🔒 Security Model

ParkHost implements a **production-grade** security model:

| Layer | Implementation |
|:------|:---------------|
| **Password hashing** | bcrypt (12 rounds) — never logged, never returned in responses |
| **Access tokens** | Short-lived JWTs (15 min), sent via `Authorization: Bearer`, stored in memory only |
| **Refresh tokens** | Opaque random tokens, stored **hashed** in DB, delivered via `httpOnly` + `SameSite=Strict` + path-scoped cookies |
| **Token rotation** | Automatic on every refresh; reuse of a revoked token triggers full session family revocation (theft detection) |
| **Authorization** | Server-side per-request enforcement via `requireRole` middleware — UI is convenience, not a boundary |
| **Login protection** | Generic error messages + constant-time comparison against dummy hashes to prevent user enumeration |
| **Rate limiting** | `express-rate-limit` on `/api/auth/*` — 10 requests / 15 min / IP, backed by Redis in production |
| **Headers** | `helmet` for security headers, strict CORS allowlist |
| **Input validation** | All inputs validated with `zod` schemas before reaching business logic |
| **Audit logging** | Every auth event (login, refresh, logout) logged with actor, IP, and user agent |
| **Startup validation** | Server refuses to boot if required env vars are missing or if JWT secrets are still dev defaults in production |

---

## 🧩 Backend Modules

The backend is organized into **19 domain modules**, each with its own routes, controllers, services, and schemas:

| Module | Description |
|:-------|:------------|
| `auth` | JWT authentication, login/logout, token rotation |
| `users` | User CRUD, profile management, role assignment |
| `companies` | Provider company onboarding & management |
| `facilities` | Parking facility CRUD, admin approval workflow |
| `bookings` | Reservation lifecycle, availability checks |
| `capacity` | Real-time lot capacity tracking (reserved vs walk-in) |
| `pricing` | Dynamic pricing rules, admin-approved price changes |
| `payments` | Payment processing, reconciliation, refunds |
| `drivers` | Driver profiles, preferences |
| `vehicles` | Vehicle registry (motorcycle → minibus) |
| `reviews` | Ratings & review system |
| `incidents` | Incident reporting & escalation |
| `notifications` | Push & in-app notification delivery |
| `reports` | Analytics, data export (CSV), reporting |
| `sessions` | Device session tracking |
| `storage` | File upload management (local / MinIO / S3) |
| `sync` | Offline data synchronization |
| `audit` | Comprehensive audit log system |
| `dashboard` | Dashboard data aggregation |

---

## 📱 Mobile Apps

### Driver App (`apps/mobile`)

Flutter-based mobile application for drivers to:
- 🗺️ Browse nearby parking spots on interactive maps
- 🔍 Search by location, amenities, and vehicle type
- 📅 Book and manage reservations with QR code tickets
- 💳 Pay for parking sessions
- ⭐ Rate and review parking facilities
- 🌐 Supports **Amharic** and **English** localization

### Attendant App (`apps/mobile_attendant`)

A purpose-built Flutter app for onsite parking staff, designed for **fast one-handed operation** with a dark slate theme and large touch targets:

| Module | Feature |
|:-------|:--------|
| **A — Login & Shift** | PIN auth, clock in/out, opening & closing cash float |
| **B — Reservation Verification** | Camera QR scanner, manual code/plate/phone search |
| **C — Vehicle Entry** | Walk-in logger, vehicle type chips, damage checklist, digital tickets |
| **D — Vehicle Exit** | Duration & fee calculation, overstay flags, payment collection |
| **E — Walk-In Demand** | On-the-spot rate calculator, inventory gauge, app conversion modal |
| **F — Payment Recording** | Cash / Mobile Money / POS card logger, running cash drawer tally |
| **G — Incident Reporting** | Category & severity selection, manager escalation |
| **H — Facility Status** | Live capacity gauge, upcoming arrivals timeline, high-occupancy alerts |
| **I — Notifications** | Real-time operational alerts, manager broadcasts |
| **J — Offline Mode** | Local code verification, offline transaction queue, auto-sync |
| **K — Personal Reports** | Shift performance dashboard, financial reconciliation |

---

## 🖥️ Web Dashboard

The **Next.js 16** web dashboard serves two distinct interfaces:

### Super Admin Dashboard
- Platform-wide analytics and KPIs
- User and provider management
- Facility approval/rejection workflow
- Dispute resolution
- Financial reports and data export

### Provider Dashboard
- Facility listing and management
- Real-time capacity monitoring
- Pricing configuration (subject to admin approval)
- Earnings tracking and payout history
- Booking management

---

## 🐳 Infrastructure Services

The `docker-compose.yml` orchestrates the following services:

| Container | Image | Purpose | Ports |
|:----------|:------|:--------|:------|
| `parking_db` | `postgis/postgis:15-3.3` | Database with geospatial extensions | `5433:5432` |
| `parking_redis` | `redis:7-alpine` | Caching, sessions, rate-limit store, job queues | `6380:6379` |
| `parking_rabbitmq` | `rabbitmq:3-management-alpine` | Message broker for async events | `5672`, `15672` |
| `parking_minio` | `minio/minio:latest` | S3-compatible object storage (dev) | `9000`, `9001` |
| `parking_backend` | Custom (Express) | Core API server | `4000` |
| `parking_worker` | Custom (Express) | Background job processor (BullMQ) | — |
| `parking_web` | Custom (Next.js) | Web dashboard | `3000` |

> The **worker** runs as a separate process from the backend, designed to scale independently in production.

---

## 🔧 Environment Configuration

The backend supports **three environment tiers**, each with its own `.env` template:

| Tier | Config File | `APP_ENV` |
|:-----|:-----------|:----------|
| Local development | `.env.example` | `local` |
| Staging | `.env.staging.example` | `staging` |
| Production | `.env.production.example` | `production` |

Key configuration categories:

| Category | Variables |
|:---------|:---------|
| **Server** | `PORT`, `NODE_ENV`, `APP_ENV` |
| **Database** | `DATABASE_URL` (PostgreSQL connection string) |
| **Cache** | `REDIS_URL` |
| **Auth** | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL_DAYS` |
| **CORS** | `CORS_ORIGINS` (comma-separated allowlist) |
| **Storage** | `STORAGE_PROVIDER` (`local` / `cloud` / `s3`), `STORAGE_BUCKET`, credentials |
| **Payments** | `PAYMENT_PROVIDER` (`mock` / live), `PAYMENT_MODE` (`sandbox` / `live`) |
| **Jobs** | `QUEUE_REDIS_URL`, `QUEUE_PREFIX` |
| **Monitoring** | `SENTRY_DSN` |

> See [`backend/.env.example`](backend/.env.example) for the complete reference with inline documentation.

---

## 📊 Project Status

### What's Production-Ready ✅

- Role-based authentication & authorization (JWT + refresh token rotation)
- Complete RBAC with 9 roles and granular permissions
- Full Prisma schema with 850+ lines covering all domain entities
- Audit logging for all auth events
- Rate limiting with Redis backing
- Object storage abstraction (local → MinIO → S3)
- Background job processing (BullMQ)
- Idempotency middleware for safe retries
- Structured logging with Pino
- Error tracking with Sentry integration
- Web dashboard with admin & provider views
- Attendant mobile app with 11 operational modules
- Driver mobile app with maps, search, and booking UI

### What's Using Demo/Mock Data 🔶

- Booking & reservation flows
- Payment processing (mock provider)
- Geo-spatial search results
- Charts, earnings, and analytics data
- Push notifications
- Reviews and ratings

### Planned (Phase 2 — Microservices) 🔮

- NestJS microservice extraction (scaffolded in `services/`)
- API Gateway (scaffolded in `apps/api-gateway/`)
- Real payment provider integration (Stripe / Mobile Money)
- Firebase Cloud Messaging for push notifications
- Kubernetes deployment manifests

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'feat: add your feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

Please follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.

---

## 📄 License

This project is proprietary software. All rights reserved.

---

<p align="center">
  <strong>Built with ☕ by the ParkHost Engineering Team</strong><br/>
  <sub>Express · Next.js · Flutter · PostgreSQL · Redis · RabbitMQ</sub>
</p>
