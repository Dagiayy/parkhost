# ParkHost — Backend System Plan

**Version:** 1.0  
**Date:** July 21, 2026  
**Project:** ParkHost Smart Parking Marketplace  
**Author:** Engineering Team

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [System Overview](#2-system-overview)
3. [Architecture](#3-architecture)
   - 3.1 High-Level Architecture
   - 3.2 Service Decomposition
   - 3.3 API Gateway
   - 3.4 Communication Patterns
4. [Database Design](#4-database-design)
   - 4.1 Entity-Relationship Model
   - 4.2 Table Definitions
   - 4.3 Indexing Strategy
5. [Service Specifications](#5-service-specifications)
   - 5.1 Auth Service
   - 5.2 Parking Spot Service
   - 5.3 Booking Service
   - 5.4 Geo-Search Service
   - 5.5 Payment Service
   - 5.6 Review & Rating Service
   - 5.7 Notification Service
   - 5.8 Analytics & Reporting Service
6. [API Specification](#6-api-specification)
   - 6.1 Authentication Endpoints
   - 6.2 Driver Endpoints
   - 6.3 Provider Endpoints
   - 6.4 Super Admin Endpoints
7. [Security Design](#7-security-design)
8. [Infrastructure & Deployment](#8-infrastructure--deployment)
9. [Monitoring & Observability](#9-monitoring--observability)
10. [Development Roadmap](#10-development-roadmap)

---

## 1. Executive Summary

ParkHost is a smart parking marketplace connecting three user roles:

- **Drivers** — find, book, and pay for parking spots via a mobile app.
- **Providers** — list parking spaces, manage availability, track earnings via a web dashboard.
- **Super Admins** — oversee the platform, approve/reject spot listings, manage users, handle disputes, and view analytics via a web dashboard.

The current backend only implements authentication and role-based access control (RBAC). This document is the complete plan for building out the remaining backend services to support all features shown in the frontend apps, including bookings, payments, geo-search, reviews, notifications, analytics, and admin operations.

---

## 2. System Overview

### 2.1 Current State

| Component | Status |
|---|---|
| Auth (JWT + refresh token rotation, RBAC) | ✅ Production-grade |
| Parking Spot CRUD + Admin review flow | ✅ Implemented |
| Booking, Payment, Geo-Search, Reviews | ❌ Mock data only |
| Notifications, Analytics, Disputes | ❌ Not implemented |
| Microservices (NestJS scaffolds in `/services`) | ❌ Scaffolded, empty |

### 2.2 Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20+ |
| Monolith API | Express + TypeScript |
| Microservices | NestJS + TypeScript |
| ORM | Prisma |
| Database | PostgreSQL 15 + PostGIS |
| Cache | Redis 7 |
| Message Broker | RabbitMQ 3 |
| Container Orchestration | Docker Compose (dev), Kubernetes (prod) |
| File Storage | AWS S3 / Cloudflare R2 |
| Payment | Stripe |
| Push Notifications | Firebase Cloud Messaging (FCM) |
| Email | SendGrid / AWS SES |

---

## 3. Architecture

### 3.1 High-Level Architecture

```
┌─────────────┐  ┌─────────────┐  ┌──────────────┐
│  Mobile App  │  │ Web Admin   │  │ Web Provider │
│  (Flutter)   │  │ (Next.js)   │  │ (Next.js)    │
└──────┬───────┘  └──────┬──────┘  └──────┬───────┘
       │                 │                │
       └────────┬────────┴────────┬───────┘
                │   HTTPS / WSS   │
         ┌──────▼─────────────────▼──────┐
         │        API Gateway            │
         │   (rate-limit, auth verify,   │
         │    route to services)         │
         └──┬───┬───┬───┬───┬───┬───┬───┘
            │   │   │   │   │   │   │
   ┌────────┘   │   │   │   │   │   └────────┐
   ▼            ▼   ▼   ▼   ▼   ▼            ▼
┌──────┐ ┌─────┐ ┌────┐ ┌───┐ ┌──────┐ ┌──────┐ ┌───────┐
│ Auth │ │Spot │ │Book│ │Geo│ │ Pay  │ │Review│ │Notify │
│ Svc  │ │ Svc │ │Svc │ │Svc│ │ Svc  │ │ Svc  │ │  Svc  │
└──┬───┘ └──┬──┘ └─┬──┘ └─┬─┘ └──┬───┘ └──┬───┘ └──┬────┘
   │        │      │      │      │        │        │
   ▼        ▼      ▼      ▼      ▼        ▼        ▼
┌──────────────────────────────────────────────────────────┐
│                    PostgreSQL + PostGIS                   │
└──────────────────────────────────────────────────────────┘
         ┌───────────┐          ┌─────────────┐
         │   Redis   │          │  RabbitMQ   │
         │  (cache)  │          │  (events)   │
         └───────────┘          └─────────────┘
```

### 3.2 Service Decomposition

The system follows a **modular monolith → microservices** migration path. Phase 1 extends the existing Express monolith. Phase 2 extracts services into NestJS microservices.

| Service | Responsibility | Database Schema |
|---|---|---|
| **Auth Service** | Registration, login, JWT sessions, RBAC, user management | `auth` |
| **Spot Service** | Parking spot CRUD, admin review, photos, amenities | `spots` |
| **Booking Service** | Reservation lifecycle, availability, scheduling, cancellation | `bookings` |
| **Geo-Search Service** | Location-based spot search, filtering, proximity sorting | `geo` (read replica) |
| **Payment Service** | Stripe integration, refunds, provider payouts, invoices | `payments` |
| **Review Service** | Ratings, reviews, dispute flagging | `reviews` |
| **Notification Service** | Push (FCM), email (SendGrid), in-app notifications | `notifications` |
| **Analytics Service** | Dashboard KPIs, reports, data aggregation | Read-only views |

### 3.3 API Gateway

The API Gateway (to be built in `apps/api-gateway`) will handle:

- **Request routing** — proxy to the correct service based on URL prefix
- **Authentication verification** — validate JWT on every request, attach user context
- **Rate limiting** — per-IP and per-user throttling
- **Request/response logging** — structured JSON logs
- **CORS enforcement** — centralised origin whitelist

### 3.4 Communication Patterns

| Pattern | Use Case |
|---|---|
| **Synchronous (HTTP)** | Client → API Gateway → Service for CRUD operations |
| **Async Events (RabbitMQ)** | `booking.created` → Notification Service, Payment Service |
| **Async Events (RabbitMQ)** | `payment.completed` → Booking Service (confirm), Provider payout |
| **Async Events (RabbitMQ)** | `spot.approved` → Notification Service (notify provider) |
| **Cache (Redis)** | Geo-search results, session blacklists, rate-limit counters |
| **WebSocket** | Real-time occupancy updates, booking status changes |

---

## 4. Database Design

### 4.1 Entity-Relationship Model

```
┌──────────┐    1:N    ┌──────────────┐    1:N    ┌───────────┐
│   User   │──────────▶│ ParkingSpot  │──────────▶│  Booking  │
│          │           │              │           │           │
│ id       │    1:N    │ id           │    1:1    │ id        │
│ email    │◀──────────│ providerId   │──────────▶│ Payment   │
│ role     │           │ latitude     │           │           │
│ ...      │           │ longitude    │    1:N    │ spotId    │
└──────────┘           │ pricePerHour │◀──────────│ driverId  │
     │                 │ status       │           │ status    │
     │                 └──────────────┘           └───────────┘
     │                        │                        │
     │ 1:N                    │ 1:N                    │ 1:1
     ▼                        ▼                        ▼
┌──────────┐           ┌──────────────┐         ┌───────────┐
│ Vehicle  │           │   Review     │         │  Receipt  │
│          │           │              │         │           │
│ plate    │           │ rating       │         │ invoiceNo │
│ make     │           │ comment      │         │ total     │
│ model    │           │ driverId     │         │ tax       │
└──────────┘           └──────────────┘         └───────────┘
```

### 4.2 Table Definitions

#### `users` (existing — extend)

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| email | VARCHAR UNIQUE | |
| passwordHash | VARCHAR | bcrypt |
| name | VARCHAR | |
| role | ENUM(SUPER_ADMIN, PROVIDER, DRIVER) | |
| phone | VARCHAR | New — for SMS/driver contact |
| avatarUrl | VARCHAR | New — profile photo |
| isActive | BOOLEAN | |
| emailVerifiedAt | TIMESTAMP | New |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

#### `parking_spots` (existing — extend)

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| providerId | UUID FK → users | |
| title | VARCHAR | |
| description | TEXT | |
| address | VARCHAR | |
| city | VARCHAR | |
| latitude | FLOAT | |
| longitude | FLOAT | |
| location | GEOGRAPHY(Point, 4326) | New — PostGIS column for spatial queries |
| pricePerHour | DECIMAL(10,2) | |
| totalSlots | INT | |
| availableSlots | INT | New — dynamic, decremented on booking |
| photos | TEXT[] | |
| spotType | ENUM(GARAGE, DRIVEWAY, LOT, COVERED, OPEN, UNDERGROUND, MULTI_LEVEL) | New |
| amenities | TEXT[] | New — ['CCTV', 'EV_CHARGING', 'COVERED', 'SECURITY', 'PAVED', 'LIT'] |
| operatingHours | JSONB | New — `{ mon: { open: "06:00", close: "22:00" }, ... }` |
| status | ENUM(PENDING, APPROVED, REJECTED, SUSPENDED) | Extended |
| rejectionReason | TEXT | |
| reviewedById | UUID FK → users | |
| reviewedAt | TIMESTAMP | |
| isActive | BOOLEAN | New — soft-deactivate by provider |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

**Indexes:** `(location)` GiST index, `(providerId)`, `(status)`, `(city)`

#### `bookings` (new)

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| bookingNumber | VARCHAR UNIQUE | Human-readable, e.g. `BK-20260721-XXXX` |
| driverId | UUID FK → users | |
| spotId | UUID FK → parking_spots | |
| vehicleId | UUID FK → vehicles | |
| startTime | TIMESTAMP | |
| endTime | TIMESTAMP | |
| duration | INT | In minutes |
| bookingType | ENUM(INSTANT, EARLY, VERY_EARLY) | |
| status | ENUM(PENDING, CONFIRMED, ACTIVE, COMPLETED, CANCELLED, NO_SHOW, DISPUTED) | |
| subtotal | DECIMAL(10,2) | pricePerHour × hours |
| serviceFee | DECIMAL(10,2) | Platform fee |
| bookingFee | DECIMAL(10,2) | Early-booking surcharge |
| deposit | DECIMAL(10,2) | Very-early deposit |
| total | DECIMAL(10,2) | |
| cancelledAt | TIMESTAMP | |
| cancellationReason | TEXT | |
| checkedInAt | TIMESTAMP | New — actual arrival |
| checkedOutAt | TIMESTAMP | New — actual departure |
| createdAt | TIMESTAMP | |
| updatedAt | TIMESTAMP | |

**Indexes:** `(driverId, status)`, `(spotId, startTime, endTime)`, `(bookingNumber)`, `(status)`

#### `payments` (new)

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| bookingId | UUID FK → bookings | |
| driverId | UUID FK → users | |
| stripePaymentIntentId | VARCHAR UNIQUE | |
| stripeChargeId | VARCHAR | |
| amount | DECIMAL(10,2) | |
| currency | VARCHAR(3) | Default `USD` |
| status | ENUM(PENDING, PROCESSING, SUCCEEDED, FAILED, REFUNDED, PARTIALLY_REFUNDED) | |
| refundAmount | DECIMAL(10,2) | |
| refundReason | TEXT | |
| paidAt | TIMESTAMP | |
| refundedAt | TIMESTAMP | |
| metadata | JSONB | |
| createdAt | TIMESTAMP | |

**Indexes:** `(bookingId)`, `(driverId)`, `(stripePaymentIntentId)`, `(status)`

#### `provider_payouts` (new)

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| providerId | UUID FK → users | |
| stripeTransferId | VARCHAR | |
| amount | DECIMAL(10,2) | |
| platformFee | DECIMAL(10,2) | |
| netAmount | DECIMAL(10,2) | |
| status | ENUM(PENDING, PROCESSING, COMPLETED, FAILED) | |
| periodStart | DATE | |
| periodEnd | DATE | |
| bookingCount | INT | |
| paidAt | TIMESTAMP | |
| createdAt | TIMESTAMP | |

#### `vehicles` (new)

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| driverId | UUID FK → users | |
| make | VARCHAR | e.g. Toyota |
| model | VARCHAR | e.g. Camry |
| year | INT | |
| color | VARCHAR | |
| licensePlate | VARCHAR | |
| isDefault | BOOLEAN | |
| createdAt | TIMESTAMP | |

#### `reviews` (new)

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| bookingId | UUID FK → bookings | One review per booking |
| spotId | UUID FK → parking_spots | |
| driverId | UUID FK → users | |
| rating | INT | 1–5 |
| comment | TEXT | |
| providerReply | TEXT | Provider response |
| providerRepliedAt | TIMESTAMP | |
| isFlagged | BOOLEAN | Flagged for admin review |
| flagReason | TEXT | |
| createdAt | TIMESTAMP | |

**Indexes:** `(spotId, createdAt)`, `(driverId)`, `(bookingId)` UNIQUE

#### `notifications` (new)

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| userId | UUID FK → users | |
| type | ENUM(BOOKING_CONFIRMED, BOOKING_CANCELLED, SPOT_APPROVED, SPOT_REJECTED, PAYMENT_RECEIVED, PAYOUT_SENT, REVIEW_RECEIVED, SYSTEM) | |
| title | VARCHAR | |
| body | TEXT | |
| data | JSONB | Deep-link payload |
| channel | ENUM(PUSH, EMAIL, IN_APP) | |
| isRead | BOOLEAN | |
| sentAt | TIMESTAMP | |
| readAt | TIMESTAMP | |
| createdAt | TIMESTAMP | |

**Indexes:** `(userId, isRead, createdAt)`, `(type)`

#### `disputes` (new)

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| bookingId | UUID FK → bookings | |
| raisedById | UUID FK → users | |
| assignedToId | UUID FK → users | Admin handling it |
| category | ENUM(BILLING, SAFETY, AVAILABILITY, DAMAGE, OTHER) | |
| description | TEXT | |
| status | ENUM(OPEN, INVESTIGATING, RESOLVED, CLOSED) | |
| resolution | TEXT | |
| resolvedAt | TIMESTAMP | |
| createdAt | TIMESTAMP | |

#### `saved_spots` (new)

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| driverId | UUID FK → users | |
| spotId | UUID FK → parking_spots | |
| createdAt | TIMESTAMP | |

**Constraint:** UNIQUE `(driverId, spotId)`

#### `provider_staff` (new)

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| providerId | UUID FK → users | The provider who owns the spot(s) |
| staffUserId | UUID FK → users | Staff member account |
| role | ENUM(MANAGER, ATTENDANT, VIEWER) | |
| assignedSpotIds | UUID[] | Which spots they can manage |
| createdAt | TIMESTAMP | |

### 4.3 Indexing Strategy

| Index | Type | Purpose |
|---|---|---|
| `parking_spots.location` | GiST (PostGIS) | Spatial proximity queries (`ST_DWithin`) |
| `bookings(spotId, startTime, endTime)` | B-tree | Overlapping booking conflict detection |
| `bookings(driverId, status)` | B-tree | Driver's active/past bookings |
| `reviews(spotId, createdAt DESC)` | B-tree | Spot review feed |
| `notifications(userId, isRead, createdAt)` | B-tree | Unread notification count + feed |
| `payments(stripePaymentIntentId)` | B-tree UNIQUE | Idempotent webhook handling |

---

## 5. Service Specifications

### 5.1 Auth Service (existing — extend)

**New Features to Add:**

- **Driver registration** — public sign-up endpoint for mobile app users
- **Email verification** — send verification link, confirm via token
- **Password reset** — request reset → email link → set new password
- **Profile management** — update name, phone, avatar
- **Admin user management** — list, activate/deactivate, change roles

### 5.2 Parking Spot Service (existing — extend)

**New Features to Add:**

- **Photo upload** — upload parking spot images to S3, store URLs
- **Amenity tagging** — standardised amenity enum
- **Operating hours** — per-day open/close times
- **Spot type classification** — Garage, Driveway, Lot, etc.
- **Provider soft-deactivation** — temporarily hide a spot without admin involvement
- **Dynamic availability** — `availableSlots` decremented/incremented by Booking Service via events
- **Suspension** — admin can suspend a spot (new status)
- **Bulk operations** — admin approve/reject multiple spots

### 5.3 Booking Service (new)

**Core Responsibilities:**

| Feature | Description |
|---|---|
| **Create Booking** | Validate availability, hold slot, create pending booking |
| **Confirm Booking** | Triggered by payment success event |
| **Cancel Booking** | Driver/provider cancellation with refund rules |
| **Check-in / Check-out** | Mark arrival and departure, calculate actual duration |
| **Extend Booking** | Add time to an active booking with additional charge |
| **Auto-expire** | Background job to mark `NO_SHOW` after grace period |
| **Booking History** | Paginated list with filters (status, date range) |
| **Active Booking** | Return current active booking for a driver |
| **Conflict Detection** | Prevent overlapping bookings for the same slot |

**Business Rules:**

- **Instant Booking:** No surcharge, slot reserved for 15 min until payment.
- **Early Booking (1–24h ahead):** $3.00 booking fee added.
- **Very Early Booking (>24h ahead):** $5.00 refundable deposit required.
- **Cancellation Policy:**
  - Free cancellation >2 hours before start time → full refund.
  - <2 hours before start → 50% refund.
  - No-show → no refund, booking fee retained.
- **Service Fee:** Fixed $2.00 per booking.

**Events Published:**

| Event | Consumers |
|---|---|
| `booking.created` | Payment Service (initiate charge) |
| `booking.confirmed` | Notification Service (push to driver + provider), Spot Service (decrement slots) |
| `booking.cancelled` | Payment Service (process refund), Spot Service (increment slots), Notification Service |
| `booking.completed` | Review Service (enable review), Analytics Service |
| `booking.no_show` | Notification Service, Analytics Service |

### 5.4 Geo-Search Service (new)

**Core Responsibilities:**

| Feature | Description |
|---|---|
| **Nearby Search** | Find spots within radius using PostGIS `ST_DWithin` |
| **Bounding Box Search** | Find spots within map viewport |
| **Filter & Sort** | Price range, spot type, amenities, availability, rating |
| **Autocomplete** | Address/place search via Google Places API |
| **Geocoding** | Address → coordinates resolution |
| **Distance Calculation** | Walking/driving time estimation |

**Query Example (PostGIS):**

```sql
SELECT *, ST_Distance(
  location::geography,
  ST_SetSRID(ST_MakePoint($longitude, $latitude), 4326)::geography
) AS distance_meters
FROM parking_spots
WHERE status = 'APPROVED'
  AND is_active = true
  AND available_slots > 0
  AND ST_DWithin(
    location::geography,
    ST_SetSRID(ST_MakePoint($longitude, $latitude), 4326)::geography,
    $radiusMeters
  )
ORDER BY distance_meters ASC
LIMIT $limit OFFSET $offset;
```

**Caching Strategy:**

- Cache hot-zone results in Redis with 30-second TTL.
- Cache invalidated on `spot.updated`, `booking.confirmed`, `booking.cancelled` events.

### 5.5 Payment Service (new)

**Core Responsibilities:**

| Feature | Description |
|---|---|
| **Payment Intent** | Create Stripe PaymentIntent when booking is created |
| **Payment Confirmation** | Handle Stripe webhook `payment_intent.succeeded` |
| **Refunds** | Process full/partial refunds via Stripe Refund API |
| **Provider Payouts** | Weekly batch transfer to provider Stripe Connect accounts |
| **Payment Methods** | Save/list driver payment methods via Stripe Customer API |
| **Receipts** | Generate receipt with breakdown (subtotal, fees, tax, total) |
| **Transaction History** | Paginated list for drivers, providers, and admins |

**Stripe Integration Flow:**

```
Driver taps "Book" → Backend creates PaymentIntent → Client confirms
     → Stripe webhook → Backend confirms booking → Notifications sent
```

**Payout Schedule:**

- Weekly batch on Monday 00:00 UTC.
- Platform takes configurable commission (default 15%).
- Minimum payout threshold: $10.00.

### 5.6 Review & Rating Service (new)

**Core Responsibilities:**

| Feature | Description |
|---|---|
| **Submit Review** | Driver rates spot (1–5 stars) + optional comment, only after completed booking |
| **Provider Reply** | Provider can respond once to a review |
| **Spot Rating Aggregate** | Maintain `averageRating` and `reviewCount` on the spot record |
| **Flag Review** | Driver or provider can flag inappropriate content |
| **Admin Moderation** | Admin reviews flagged reviews, can hide/delete |

**Business Rules:**

- One review per completed booking.
- Reviews cannot be edited after 48 hours.
- Aggregate rating updated via database trigger or application-level recalculation.

### 5.7 Notification Service (new)

**Core Responsibilities:**

| Channel | Technology | Use Cases |
|---|---|---|
| **Push** | Firebase Cloud Messaging | Booking confirmations, reminders, check-in prompts |
| **Email** | SendGrid / AWS SES | Registration welcome, receipts, payout confirmations |
| **In-App** | Database + WebSocket | All events, notification bell counter |

**Notification Templates:**

| Event | Driver | Provider | Admin |
|---|---|---|---|
| Booking confirmed | ✅ Push + email | ✅ Push | — |
| Booking cancelled | ✅ Push | ✅ Push | — |
| Check-in reminder (15 min) | ✅ Push | — | — |
| Payment received | ✅ Email (receipt) | — | — |
| Payout sent | — | ✅ Email | — |
| Spot approved | — | ✅ Push + email | — |
| Spot rejected | — | ✅ Push + email | — |
| New review | — | ✅ Push | — |
| Dispute opened | — | — | ✅ In-app |

### 5.8 Analytics & Reporting Service (new)

**KPIs Served:**

| Role | Metrics |
|---|---|
| **Super Admin** | Total users, total bookings, total revenue, active spots, occupancy rates, disputes, top cities, user growth chart, revenue trend |
| **Provider** | Monthly earnings, occupancy rate, total bookings, average rating, revenue breakdown, booking trend, top-performing spots |
| **Driver** | Total bookings, total spent, average parking duration, favourite spots |

**Implementation:**

- Read-only queries against main database.
- Pre-aggregated materialized views refreshed every 5 minutes via cron.
- Historical data in time-series format for charts (daily, weekly, monthly granularity).

---

## 6. API Specification

### 6.1 Authentication Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | None | Driver self-registration |
| POST | `/api/auth/login` | None | Email + password → access token + refresh cookie |
| POST | `/api/auth/refresh` | Refresh cookie | Rotate refresh token → new access token |
| POST | `/api/auth/logout` | Refresh cookie | Revoke refresh token |
| GET | `/api/auth/me` | Bearer | Current user profile |
| PATCH | `/api/auth/me` | Bearer | Update profile (name, phone, avatar) |
| POST | `/api/auth/verify-email` | Token param | Confirm email address |
| POST | `/api/auth/forgot-password` | None | Request password reset email |
| POST | `/api/auth/reset-password` | Token param | Set new password |

### 6.2 Driver Endpoints (Mobile App)

**Spots & Search:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/spots/nearby` | Geo-search with filters (lat, lng, radius, type, amenities, priceMin, priceMax) |
| GET | `/api/spots/:id` | Spot details with reviews summary |
| GET | `/api/spots/:id/reviews` | Paginated reviews for a spot |
| POST | `/api/spots/:id/save` | Save/bookmark a spot |
| DELETE | `/api/spots/:id/save` | Remove saved spot |
| GET | `/api/spots/saved` | List saved spots |

**Bookings:**

| Method | Path | Description |
|---|---|---|
| POST | `/api/bookings` | Create a new booking |
| GET | `/api/bookings` | Booking history (paginated, filterable by status) |
| GET | `/api/bookings/active` | Current active booking |
| GET | `/api/bookings/:id` | Booking details |
| PATCH | `/api/bookings/:id/cancel` | Cancel a booking |
| PATCH | `/api/bookings/:id/extend` | Extend active booking duration |
| POST | `/api/bookings/:id/check-in` | Mark arrival |
| POST | `/api/bookings/:id/check-out` | Mark departure |

**Reviews:**

| Method | Path | Description |
|---|---|---|
| POST | `/api/bookings/:id/review` | Submit a review for a completed booking |

**Payments:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/payments/methods` | List saved payment methods |
| POST | `/api/payments/methods` | Add a payment method |
| DELETE | `/api/payments/methods/:id` | Remove a payment method |
| GET | `/api/bookings/:id/receipt` | Download receipt for a booking |

**Vehicles:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/vehicles` | List driver's vehicles |
| POST | `/api/vehicles` | Add a vehicle |
| PATCH | `/api/vehicles/:id` | Update vehicle details |
| DELETE | `/api/vehicles/:id` | Remove a vehicle |
| PATCH | `/api/vehicles/:id/default` | Set as default vehicle |

**Notifications:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/notifications` | List notifications (paginated) |
| GET | `/api/notifications/unread-count` | Unread notification count |
| PATCH | `/api/notifications/:id/read` | Mark as read |
| PATCH | `/api/notifications/read-all` | Mark all as read |
| POST | `/api/devices` | Register FCM device token |

**Support:**

| Method | Path | Description |
|---|---|---|
| POST | `/api/support/tickets` | Submit a support ticket |
| GET | `/api/support/tickets` | List my tickets |

### 6.3 Provider Endpoints (Web Dashboard)

**Spot Management:**

| Method | Path | Description |
|---|---|---|
| POST | `/api/provider/spots` | Create/submit a new parking spot |
| GET | `/api/provider/spots` | List my spots (with status filter) |
| GET | `/api/provider/spots/:id` | Spot details |
| PATCH | `/api/provider/spots/:id` | Update spot details |
| PATCH | `/api/provider/spots/:id/deactivate` | Temporarily hide spot |
| PATCH | `/api/provider/spots/:id/activate` | Re-activate spot |
| POST | `/api/provider/spots/:id/photos` | Upload photos (multipart) |
| DELETE | `/api/provider/spots/:id/photos/:photoId` | Remove a photo |

**Bookings & Occupancy:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/provider/bookings` | Bookings for my spots (paginated, filterable) |
| GET | `/api/provider/spots/:id/occupancy` | Real-time occupancy for a spot |
| GET | `/api/provider/calendar` | Calendar view of upcoming bookings |

**Earnings & Finance:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/provider/earnings` | Earnings summary (monthly, all-time) |
| GET | `/api/provider/payouts` | Payout history |
| GET | `/api/provider/transactions` | Detailed transaction list |

**Reviews:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/provider/reviews` | Reviews across all my spots |
| POST | `/api/provider/reviews/:id/reply` | Reply to a review |

**Staff:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/provider/staff` | List staff members |
| POST | `/api/provider/staff` | Add staff member |
| PATCH | `/api/provider/staff/:id` | Update staff role/assignments |
| DELETE | `/api/provider/staff/:id` | Remove staff member |

**Dashboard:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/provider/dashboard` | Aggregated dashboard KPIs |

### 6.4 Super Admin Endpoints (Web Dashboard)

**User Management:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/users` | Paginated user list with search and role filter |
| GET | `/api/admin/users/:id` | User details |
| PATCH | `/api/admin/users/:id` | Update user (role, active status) |
| PATCH | `/api/admin/users/:id/deactivate` | Deactivate a user |

**Spot Management:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/spots` | All spots with filters (status, city, provider) |
| GET | `/api/admin/spots/:id` | Spot details |
| PATCH | `/api/admin/spots/:id/approve` | Approve a pending spot |
| PATCH | `/api/admin/spots/:id/reject` | Reject a pending spot |
| PATCH | `/api/admin/spots/:id/suspend` | Suspend an approved spot |

**Bookings:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/bookings` | All bookings with search and filters |
| GET | `/api/admin/bookings/:id` | Booking details |

**Finance:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/finance/overview` | Platform revenue, fees collected, payouts |
| GET | `/api/admin/finance/transactions` | All transactions |
| GET | `/api/admin/finance/payouts` | All provider payouts |

**Disputes:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/disputes` | List all disputes |
| GET | `/api/admin/disputes/:id` | Dispute details |
| PATCH | `/api/admin/disputes/:id/assign` | Assign to admin |
| PATCH | `/api/admin/disputes/:id/resolve` | Resolve with outcome |

**Analytics:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/analytics/overview` | High-level KPIs |
| GET | `/api/admin/analytics/revenue` | Revenue chart data (daily/weekly/monthly) |
| GET | `/api/admin/analytics/users` | User growth chart data |
| GET | `/api/admin/analytics/bookings` | Booking trends |
| GET | `/api/admin/analytics/cities` | Top cities by revenue |

**System & Settings:**

| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/settings` | Platform settings (fees, commissions, etc.) |
| PATCH | `/api/admin/settings` | Update platform settings |
| GET | `/api/admin/audit-logs` | Audit log (paginated, filterable) |

---

## 7. Security Design

### 7.1 Authentication & Session Security (existing — retain)

| Measure | Implementation |
|---|---|
| Password hashing | bcrypt, 12 rounds |
| Access tokens | JWT, 15 min TTL, in-memory on client |
| Refresh tokens | Opaque, hashed in DB, httpOnly + SameSite=Strict cookie |
| Token rotation | Refresh token rotated on every use |
| Theft detection | Reuse of revoked token revokes entire session family |
| Login enumeration | Generic error + constant-time dummy hash comparison |
| Rate limiting | 10 req / 15 min / IP on auth endpoints |

### 7.2 New Security Additions

| Measure | Implementation |
|---|---|
| **Input validation** | Zod schemas on every endpoint (body, query, params) |
| **SQL injection** | Prisma parameterised queries (no raw SQL) |
| **File upload** | Max 5MB per image, mime-type validation, virus scan (ClamAV), S3 presigned URLs |
| **Payment security** | Stripe handles PCI compliance; backend never sees raw card data |
| **Webhook verification** | Stripe webhook signature verification (`stripe-signature` header) |
| **RBAC** | Middleware `requireRole(...)` on every protected route |
| **Resource ownership** | Middleware `requireOwnership(...)` — providers can only manage their own spots/bookings |
| **API Gateway auth** | JWT verified at the gateway level, user context forwarded via headers |
| **Secrets management** | Environment variables, never committed; production uses Vault / AWS Secrets Manager |
| **Audit logging** | All state-changing operations logged with actor, IP, user-agent, metadata |
| **CORS** | Strict origin whitelist; no wildcards in production |
| **Helmet** | Standard security headers (CSP, HSTS, X-Frame-Options, etc.) |

---

## 8. Infrastructure & Deployment

### 8.1 Development Environment

```yaml
# docker-compose.yml (extend existing)
services:
  postgres:      # PostGIS 15 — port 5433
  redis:         # Redis 7 — port 6380
  rabbitmq:      # RabbitMQ 3 — ports 5672 + 15672 (management)
  backend:       # Express monolith — port 4000
  web:           # Next.js — port 3000
  # Future microservices:
  booking-svc:   # NestJS — port 4001
  geo-svc:       # NestJS — port 4002
  payment-svc:   # NestJS — port 4003
  notification-svc: # NestJS — port 4004
```

### 8.2 Production Architecture

| Component | Service |
|---|---|
| **Container Orchestration** | Kubernetes (GKE / EKS / AKS) |
| **Database** | Managed PostgreSQL (Cloud SQL / RDS) with read replicas |
| **Cache** | Managed Redis (Memorystore / ElastiCache) |
| **Message Broker** | Managed RabbitMQ (CloudAMQP) or Amazon MQ |
| **File Storage** | AWS S3 / Cloudflare R2 |
| **CDN** | CloudFront / Cloudflare |
| **DNS** | Cloudflare |
| **CI/CD** | GitHub Actions |
| **Container Registry** | GitHub Container Registry / ECR |
| **Secrets** | HashiCorp Vault / AWS Secrets Manager |

### 8.3 CI/CD Pipeline

```
Push to main → Lint + Type-check → Unit Tests → Integration Tests
  → Build Docker images → Push to registry
  → Deploy to staging (auto) → Smoke tests
  → Manual approval → Deploy to production (blue-green)
```

### 8.4 Scaling Strategy

| Service | Scaling Approach |
|---|---|
| API Gateway | Horizontal pod autoscaler (HPA), 2–10 replicas |
| Auth Service | HPA, 2–5 replicas |
| Booking Service | HPA, 3–10 replicas (peak hours) |
| Geo-Search Service | HPA + read replicas, 3–15 replicas |
| Payment Service | Fixed 3 replicas (consistency critical) |
| Notification Service | Event-driven, 2–8 replicas |
| PostgreSQL | Vertical scaling + read replicas for geo/analytics |
| Redis | Cluster mode for high-throughput cache |

---

## 9. Monitoring & Observability

### 9.1 Logging

| Layer | Tool |
|---|---|
| Application logs | Pino (structured JSON) → shipped via Fluentd |
| Log aggregation | ELK Stack (Elasticsearch, Logstash, Kibana) or Grafana Loki |

### 9.2 Metrics

| Metric | Source |
|---|---|
| Request rate, latency, error rate | Prometheus + Grafana |
| Database query performance | `pg_stat_statements` + Prisma metrics |
| Queue depth, consumer lag | RabbitMQ management + Prometheus exporter |
| Cache hit ratio | Redis INFO + Prometheus exporter |

### 9.3 Alerting

| Alert | Condition | Channel |
|---|---|---|
| Error rate spike | >5% 5xx responses in 5 min window | PagerDuty + Slack |
| Database connection pool | >80% utilised | Slack |
| Payment webhook failure | Any failed webhook processing | PagerDuty |
| Queue depth | >1000 unprocessed messages | Slack |
| Disk usage | >85% | Slack |

### 9.4 Distributed Tracing

- **Tool:** OpenTelemetry SDK → Jaeger / Tempo
- **Trace propagation:** `traceparent` header through all services

---

## 10. Development Roadmap

### Phase 1 — Core Backend (Weeks 1–4)

Extend the existing Express monolith to support the full booking flow.

| Week | Deliverable |
|---|---|
| 1 | Database migration (all new tables), Vehicle CRUD, Spot model extensions (PostGIS, amenities, spotType) |
| 2 | Booking Service (create, cancel, conflict detection, status lifecycle) |
| 3 | Payment Service (Stripe integration, PaymentIntent flow, webhooks, receipts) |
| 4 | Geo-Search (PostGIS queries, filters, Redis caching), Saved spots |

### Phase 2 — Engagement Features (Weeks 5–6)

| Week | Deliverable |
|---|---|
| 5 | Review Service (submit, reply, aggregation), Notification Service (in-app + push) |
| 6 | Email notifications (SendGrid), Support tickets, Driver profile management |

### Phase 3 — Admin & Provider Tools (Weeks 7–8)

| Week | Deliverable |
|---|---|
| 7 | Admin analytics endpoints, Provider earnings + payout system, Dispute management |
| 8 | Provider staff management, Audit log viewer, Admin user management, Platform settings |

### Phase 4 — Microservice Extraction (Weeks 9–12)

| Week | Deliverable |
|---|---|
| 9–10 | Extract Booking Service + Payment Service into NestJS microservices, RabbitMQ integration |
| 11 | Extract Geo-Search into standalone NestJS service with dedicated read replica |
| 12 | API Gateway implementation, end-to-end testing, load testing, production deployment prep |

---

*End of Document*
