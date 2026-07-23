"""
Generate ParkHost_Backend_System_Plan.docx from the Markdown source.
Uses python-docx to create a professionally formatted Word document.
"""
import re
from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.section import WD_ORIENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import os

def set_cell_shading(cell, color_hex):
    """Apply shading to a table cell."""
    shading_elm = OxmlElement('w:shd')
    shading_elm.set(qn('w:fill'), color_hex)
    shading_elm.set(qn('w:val'), 'clear')
    cell._tc.get_or_add_tcPr().append(shading_elm)

def set_cell_border(cell, **kwargs):
    """Set cell borders."""
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    tcBorders = OxmlElement('w:tcBorders')
    for edge, val in kwargs.items():
        element = OxmlElement(f'w:{edge}')
        element.set(qn('w:val'), val.get('val', 'single'))
        element.set(qn('w:sz'), val.get('sz', '4'))
        element.set(qn('w:color'), val.get('color', '000000'))
        element.set(qn('w:space'), val.get('space', '0'))
        tcBorders.append(element)
    tcPr.append(tcBorders)

def add_styled_table(doc, headers, rows, header_color='1B5E20', stripe_color='F1F8E9'):
    """Add a professionally styled table."""
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True

    # Style header
    for i, header in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = ''
        p = cell.paragraphs[0]
        run = p.add_run(header)
        run.bold = True
        run.font.color.rgb = RGBColor(255, 255, 255)
        run.font.size = Pt(9)
        run.font.name = 'Calibri'
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        set_cell_shading(cell, header_color)

    # Style rows
    for r_idx, row_data in enumerate(rows):
        for c_idx, cell_text in enumerate(row_data):
            cell = table.rows[r_idx + 1].cells[c_idx]
            cell.text = ''
            p = cell.paragraphs[0]
            run = p.add_run(str(cell_text))
            run.font.size = Pt(9)
            run.font.name = 'Calibri'
            if r_idx % 2 == 1:
                set_cell_shading(cell, stripe_color)

    return table


def build_docx():
    doc = Document()

    # Page setup
    section = doc.sections[0]
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.54)
    section.bottom_margin = Cm(2.54)
    section.left_margin = Cm(2.54)
    section.right_margin = Cm(2.54)

    # Default font
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Calibri'
    font.size = Pt(11)
    font.color.rgb = RGBColor(33, 33, 33)

    # Heading styles
    for level in range(1, 5):
        h_style = doc.styles[f'Heading {level}']
        h_style.font.name = 'Calibri'
        h_style.font.color.rgb = RGBColor(27, 94, 32)  # Dark green
        if level == 1:
            h_style.font.size = Pt(22)
        elif level == 2:
            h_style.font.size = Pt(16)
        elif level == 3:
            h_style.font.size = Pt(13)
        else:
            h_style.font.size = Pt(11)

    # ══════════════════════════════════════════════════════════════
    # COVER PAGE
    # ══════════════════════════════════════════════════════════════
    for _ in range(6):
        doc.add_paragraph('')

    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title.add_run('ParkHost')
    run.font.size = Pt(42)
    run.bold = True
    run.font.color.rgb = RGBColor(27, 94, 32)
    run.font.name = 'Calibri'

    subtitle = doc.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = subtitle.add_run('Backend System Plan')
    run.font.size = Pt(24)
    run.font.color.rgb = RGBColor(100, 100, 100)
    run.font.name = 'Calibri'

    doc.add_paragraph('')

    line = doc.add_paragraph()
    line.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = line.add_run('━' * 40)
    run.font.color.rgb = RGBColor(76, 175, 80)
    run.font.size = Pt(14)

    doc.add_paragraph('')

    meta_items = [
        ('Version', '1.0'),
        ('Date', 'July 21, 2026'),
        ('Project', 'ParkHost Smart Parking Marketplace'),
        ('Classification', 'Internal — Engineering'),
    ]
    for label, value in meta_items:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(f'{label}: ')
        run.bold = True
        run.font.size = Pt(11)
        run.font.color.rgb = RGBColor(80, 80, 80)
        run = p.add_run(value)
        run.font.size = Pt(11)
        run.font.color.rgb = RGBColor(33, 33, 33)

    doc.add_page_break()

    # ══════════════════════════════════════════════════════════════
    # TABLE OF CONTENTS (manual)
    # ══════════════════════════════════════════════════════════════
    doc.add_heading('Table of Contents', level=1)
    toc_items = [
        '1. Executive Summary',
        '2. System Overview',
        '3. Architecture',
        '4. Database Design',
        '5. Service Specifications',
        '6. API Specification',
        '7. Security Design',
        '8. Infrastructure & Deployment',
        '9. Monitoring & Observability',
        '10. Development Roadmap',
    ]
    for item in toc_items:
        p = doc.add_paragraph()
        run = p.add_run(item)
        run.font.size = Pt(12)
        run.font.color.rgb = RGBColor(27, 94, 32)

    doc.add_page_break()

    # ══════════════════════════════════════════════════════════════
    # 1. EXECUTIVE SUMMARY
    # ══════════════════════════════════════════════════════════════
    doc.add_heading('1. Executive Summary', level=1)
    doc.add_paragraph(
        'ParkHost is a smart parking marketplace connecting three user roles:'
    )
    roles = [
        ('Drivers', 'find, book, and pay for parking spots via a mobile app.'),
        ('Providers', 'list parking spaces, manage availability, track earnings via a web dashboard.'),
        ('Super Admins', 'oversee the platform, approve/reject spot listings, manage users, handle disputes, and view analytics via a web dashboard.'),
    ]
    for role, desc in roles:
        p = doc.add_paragraph(style='List Bullet')
        run = p.add_run(f'{role} — ')
        run.bold = True
        p.add_run(desc)

    doc.add_paragraph(
        'The current backend only implements authentication and role-based access control (RBAC). '
        'This document is the complete plan for building out the remaining backend services to support '
        'all features shown in the frontend apps, including bookings, payments, geo-search, reviews, '
        'notifications, analytics, and admin operations.'
    )

    doc.add_page_break()

    # ══════════════════════════════════════════════════════════════
    # 2. SYSTEM OVERVIEW
    # ══════════════════════════════════════════════════════════════
    doc.add_heading('2. System Overview', level=1)

    doc.add_heading('2.1 Current State', level=2)
    add_styled_table(doc,
        ['Component', 'Status'],
        [
            ['Auth (JWT + refresh token rotation, RBAC)', '✅ Production-grade'],
            ['Parking Spot CRUD + Admin review flow', '✅ Implemented'],
            ['Booking, Payment, Geo-Search, Reviews', '❌ Mock data only'],
            ['Notifications, Analytics, Disputes', '❌ Not implemented'],
            ['Microservices (NestJS scaffolds in /services)', '❌ Scaffolded, empty'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('2.2 Tech Stack', level=2)
    add_styled_table(doc,
        ['Layer', 'Technology'],
        [
            ['Runtime', 'Node.js 20+'],
            ['Monolith API', 'Express + TypeScript'],
            ['Microservices', 'NestJS + TypeScript'],
            ['ORM', 'Prisma'],
            ['Database', 'PostgreSQL 15 + PostGIS'],
            ['Cache', 'Redis 7'],
            ['Message Broker', 'RabbitMQ 3'],
            ['Container Orchestration', 'Docker Compose (dev), Kubernetes (prod)'],
            ['File Storage', 'AWS S3 / Cloudflare R2'],
            ['Payment', 'Stripe'],
            ['Push Notifications', 'Firebase Cloud Messaging (FCM)'],
            ['Email', 'SendGrid / AWS SES'],
        ]
    )

    doc.add_page_break()

    # ══════════════════════════════════════════════════════════════
    # 3. ARCHITECTURE
    # ══════════════════════════════════════════════════════════════
    doc.add_heading('3. Architecture', level=1)

    doc.add_heading('3.1 High-Level Architecture', level=2)
    doc.add_paragraph(
        'The platform follows a layered architecture with clients (mobile app, web dashboards) '
        'communicating through an API Gateway that routes requests to the appropriate backend services. '
        'All services share a PostgreSQL database (with schema-level separation) and communicate '
        'asynchronously via RabbitMQ for event-driven workflows.'
    )

    arch_desc = doc.add_paragraph()
    arch_desc.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = arch_desc.add_run(
        'Clients (Flutter Mobile, Next.js Web)\n'
        '    └─→ API Gateway (auth verify, rate-limit, routing)\n'
        '          ├─→ Auth Service\n'
        '          ├─→ Spot Service\n'
        '          ├─→ Booking Service\n'
        '          ├─→ Geo-Search Service\n'
        '          ├─→ Payment Service\n'
        '          ├─→ Review Service\n'
        '          └─→ Notification Service\n'
        '                ↕\n'
        '    PostgreSQL + PostGIS  |  Redis (cache)  |  RabbitMQ (events)'
    )
    run.font.name = 'Consolas'
    run.font.size = Pt(9)
    run.font.color.rgb = RGBColor(60, 60, 60)

    doc.add_heading('3.2 Service Decomposition', level=2)
    doc.add_paragraph(
        'The system follows a modular monolith → microservices migration path. Phase 1 extends the '
        'existing Express monolith. Phase 2 extracts services into NestJS microservices.'
    )
    add_styled_table(doc,
        ['Service', 'Responsibility', 'DB Schema'],
        [
            ['Auth Service', 'Registration, login, JWT sessions, RBAC, user management', 'auth'],
            ['Spot Service', 'Parking spot CRUD, admin review, photos, amenities', 'spots'],
            ['Booking Service', 'Reservation lifecycle, availability, scheduling, cancellation', 'bookings'],
            ['Geo-Search Service', 'Location-based spot search, filtering, proximity sorting', 'geo (read replica)'],
            ['Payment Service', 'Stripe integration, refunds, provider payouts, invoices', 'payments'],
            ['Review Service', 'Ratings, reviews, dispute flagging', 'reviews'],
            ['Notification Service', 'Push (FCM), email (SendGrid), in-app notifications', 'notifications'],
            ['Analytics Service', 'Dashboard KPIs, reports, data aggregation', 'Read-only views'],
        ]
    )

    doc.add_heading('3.3 API Gateway', level=2)
    p = doc.add_paragraph('The API Gateway handles:')
    for item in [
        'Request routing — proxy to the correct service based on URL prefix',
        'Authentication verification — validate JWT on every request, attach user context',
        'Rate limiting — per-IP and per-user throttling',
        'Request/response logging — structured JSON logs',
        'CORS enforcement — centralised origin whitelist',
    ]:
        doc.add_paragraph(item, style='List Bullet')

    doc.add_heading('3.4 Communication Patterns', level=2)
    add_styled_table(doc,
        ['Pattern', 'Use Case'],
        [
            ['Synchronous (HTTP)', 'Client → API Gateway → Service for CRUD operations'],
            ['Async Events (RabbitMQ)', 'booking.created → Notification Service, Payment Service'],
            ['Async Events (RabbitMQ)', 'payment.completed → Booking Service (confirm), Provider payout'],
            ['Async Events (RabbitMQ)', 'spot.approved → Notification Service (notify provider)'],
            ['Cache (Redis)', 'Geo-search results, session blacklists, rate-limit counters'],
            ['WebSocket', 'Real-time occupancy updates, booking status changes'],
        ]
    )

    doc.add_page_break()

    # ══════════════════════════════════════════════════════════════
    # 4. DATABASE DESIGN
    # ══════════════════════════════════════════════════════════════
    doc.add_heading('4. Database Design', level=1)

    doc.add_heading('4.1 Entity-Relationship Overview', level=2)
    doc.add_paragraph(
        'The database centers around the User, ParkingSpot, and Booking entities. '
        'A User with role PROVIDER creates ParkingSpots. A User with role DRIVER creates Bookings '
        'against available ParkingSpots. Payments, Reviews, Vehicles, and Notifications extend '
        'these core entities.'
    )

    # Users table
    doc.add_heading('4.2 Table: users (extend existing)', level=2)
    add_styled_table(doc,
        ['Column', 'Type', 'Notes'],
        [
            ['id', 'UUID PK', ''],
            ['email', 'VARCHAR UNIQUE', ''],
            ['passwordHash', 'VARCHAR', 'bcrypt'],
            ['name', 'VARCHAR', ''],
            ['role', 'ENUM(SUPER_ADMIN, PROVIDER, DRIVER)', ''],
            ['phone', 'VARCHAR', 'New — for SMS/driver contact'],
            ['avatarUrl', 'VARCHAR', 'New — profile photo'],
            ['isActive', 'BOOLEAN', ''],
            ['emailVerifiedAt', 'TIMESTAMP', 'New'],
            ['createdAt', 'TIMESTAMP', ''],
            ['updatedAt', 'TIMESTAMP', ''],
        ]
    )

    doc.add_paragraph('')

    # Parking Spots table
    doc.add_heading('4.3 Table: parking_spots (extend existing)', level=2)
    add_styled_table(doc,
        ['Column', 'Type', 'Notes'],
        [
            ['id', 'UUID PK', ''],
            ['providerId', 'UUID FK → users', ''],
            ['title', 'VARCHAR', ''],
            ['description', 'TEXT', ''],
            ['address / city', 'VARCHAR', ''],
            ['latitude / longitude', 'FLOAT', ''],
            ['location', 'GEOGRAPHY(Point, 4326)', 'New — PostGIS spatial'],
            ['pricePerHour', 'DECIMAL(10,2)', ''],
            ['totalSlots', 'INT', ''],
            ['availableSlots', 'INT', 'New — dynamic count'],
            ['photos', 'TEXT[]', ''],
            ['spotType', 'ENUM(GARAGE, DRIVEWAY, ...)', 'New'],
            ['amenities', 'TEXT[]', 'New — CCTV, EV, etc.'],
            ['operatingHours', 'JSONB', 'New — per-day schedule'],
            ['status', 'ENUM(PENDING, APPROVED, REJECTED, SUSPENDED)', 'Extended'],
            ['isActive', 'BOOLEAN', 'New — provider toggle'],
        ]
    )

    doc.add_paragraph('')

    # Bookings table
    doc.add_heading('4.4 Table: bookings (new)', level=2)
    add_styled_table(doc,
        ['Column', 'Type', 'Notes'],
        [
            ['id', 'UUID PK', ''],
            ['bookingNumber', 'VARCHAR UNIQUE', 'Human-readable, e.g. BK-20260721-XXXX'],
            ['driverId', 'UUID FK → users', ''],
            ['spotId', 'UUID FK → parking_spots', ''],
            ['vehicleId', 'UUID FK → vehicles', ''],
            ['startTime / endTime', 'TIMESTAMP', ''],
            ['duration', 'INT', 'In minutes'],
            ['bookingType', 'ENUM(INSTANT, EARLY, VERY_EARLY)', ''],
            ['status', 'ENUM(PENDING, CONFIRMED, ACTIVE, COMPLETED, CANCELLED, NO_SHOW, DISPUTED)', ''],
            ['subtotal', 'DECIMAL(10,2)', 'pricePerHour × hours'],
            ['serviceFee', 'DECIMAL(10,2)', 'Platform fee ($2.00)'],
            ['bookingFee', 'DECIMAL(10,2)', 'Early-booking surcharge'],
            ['deposit', 'DECIMAL(10,2)', 'Very-early deposit'],
            ['total', 'DECIMAL(10,2)', ''],
            ['checkedInAt / checkedOutAt', 'TIMESTAMP', 'Actual arrival/departure'],
        ]
    )

    doc.add_paragraph('')

    # Payments table
    doc.add_heading('4.5 Table: payments (new)', level=2)
    add_styled_table(doc,
        ['Column', 'Type', 'Notes'],
        [
            ['id', 'UUID PK', ''],
            ['bookingId', 'UUID FK → bookings', ''],
            ['driverId', 'UUID FK → users', ''],
            ['stripePaymentIntentId', 'VARCHAR UNIQUE', ''],
            ['amount', 'DECIMAL(10,2)', ''],
            ['currency', 'VARCHAR(3)', 'Default USD'],
            ['status', 'ENUM(PENDING, PROCESSING, SUCCEEDED, FAILED, REFUNDED, PARTIALLY_REFUNDED)', ''],
            ['refundAmount', 'DECIMAL(10,2)', ''],
            ['paidAt / refundedAt', 'TIMESTAMP', ''],
        ]
    )

    doc.add_paragraph('')

    # Other tables brief
    doc.add_heading('4.6 Additional Tables (new)', level=2)
    add_styled_table(doc,
        ['Table', 'Key Columns', 'Purpose'],
        [
            ['provider_payouts', 'providerId, stripeTransferId, amount, platformFee, netAmount, status', 'Weekly provider payouts via Stripe Connect'],
            ['vehicles', 'driverId, make, model, licensePlate, isDefault', 'Driver vehicle registry'],
            ['reviews', 'bookingId (unique), spotId, driverId, rating (1-5), comment', 'Post-booking ratings and reviews'],
            ['notifications', 'userId, type, title, body, channel, isRead', 'Push, email, and in-app notifications'],
            ['disputes', 'bookingId, raisedById, category, status, resolution', 'Booking dispute management'],
            ['saved_spots', 'driverId, spotId (unique together)', 'Driver bookmarks'],
            ['provider_staff', 'providerId, staffUserId, role, assignedSpotIds', 'Provider team management'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('4.7 Indexing Strategy', level=2)
    add_styled_table(doc,
        ['Index', 'Type', 'Purpose'],
        [
            ['parking_spots.location', 'GiST (PostGIS)', 'Spatial proximity queries (ST_DWithin)'],
            ['bookings(spotId, startTime, endTime)', 'B-tree', 'Overlapping booking conflict detection'],
            ['bookings(driverId, status)', 'B-tree', "Driver's active/past bookings"],
            ['reviews(spotId, createdAt DESC)', 'B-tree', 'Spot review feed'],
            ['notifications(userId, isRead, createdAt)', 'B-tree', 'Unread notification count + feed'],
            ['payments(stripePaymentIntentId)', 'B-tree UNIQUE', 'Idempotent webhook handling'],
        ]
    )

    doc.add_page_break()

    # ══════════════════════════════════════════════════════════════
    # 5. SERVICE SPECIFICATIONS
    # ══════════════════════════════════════════════════════════════
    doc.add_heading('5. Service Specifications', level=1)

    # 5.1 Auth
    doc.add_heading('5.1 Auth Service (existing — extend)', level=2)
    doc.add_paragraph('New features to add:')
    for item in [
        'Driver registration — public sign-up endpoint for mobile app users',
        'Email verification — send verification link, confirm via token',
        'Password reset — request reset → email link → set new password',
        'Profile management — update name, phone, avatar',
        'Admin user management — list, activate/deactivate, change roles',
    ]:
        doc.add_paragraph(item, style='List Bullet')

    # 5.2 Spot
    doc.add_heading('5.2 Parking Spot Service (existing — extend)', level=2)
    doc.add_paragraph('New features to add:')
    for item in [
        'Photo upload — upload parking spot images to S3, store URLs',
        'Amenity tagging — standardised amenity enum',
        'Operating hours — per-day open/close times',
        'Spot type classification — Garage, Driveway, Lot, etc.',
        'Provider soft-deactivation — temporarily hide a spot',
        'Dynamic availability — availableSlots decremented/incremented via events',
        'Suspension — admin can suspend a spot (new status)',
        'Bulk operations — admin approve/reject multiple spots',
    ]:
        doc.add_paragraph(item, style='List Bullet')

    # 5.3 Booking
    doc.add_heading('5.3 Booking Service (new)', level=2)
    add_styled_table(doc,
        ['Feature', 'Description'],
        [
            ['Create Booking', 'Validate availability, hold slot, create pending booking'],
            ['Confirm Booking', 'Triggered by payment success event'],
            ['Cancel Booking', 'Driver/provider cancellation with refund rules'],
            ['Check-in / Check-out', 'Mark arrival and departure, calculate actual duration'],
            ['Extend Booking', 'Add time to an active booking with additional charge'],
            ['Auto-expire', 'Background job to mark NO_SHOW after grace period'],
            ['Booking History', 'Paginated list with filters (status, date range)'],
            ['Active Booking', 'Return current active booking for a driver'],
            ['Conflict Detection', 'Prevent overlapping bookings for the same slot'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('Business Rules', level=3)
    for item in [
        'Instant Booking: No surcharge, slot reserved for 15 min until payment.',
        'Early Booking (1–24h ahead): $3.00 booking fee added.',
        'Very Early Booking (>24h ahead): $5.00 refundable deposit required.',
        'Cancellation: Free >2h before start (full refund); <2h (50% refund); No-show (no refund).',
        'Service Fee: Fixed $2.00 per booking.',
    ]:
        doc.add_paragraph(item, style='List Bullet')

    doc.add_paragraph('')
    doc.add_heading('Events Published', level=3)
    add_styled_table(doc,
        ['Event', 'Consumers'],
        [
            ['booking.created', 'Payment Service (initiate charge)'],
            ['booking.confirmed', 'Notification Service, Spot Service (decrement slots)'],
            ['booking.cancelled', 'Payment Service (refund), Spot Service (increment slots), Notifications'],
            ['booking.completed', 'Review Service (enable review), Analytics Service'],
            ['booking.no_show', 'Notification Service, Analytics Service'],
        ]
    )

    # 5.4 Geo-Search
    doc.add_paragraph('')
    doc.add_heading('5.4 Geo-Search Service (new)', level=2)
    add_styled_table(doc,
        ['Feature', 'Description'],
        [
            ['Nearby Search', 'Find spots within radius using PostGIS ST_DWithin'],
            ['Bounding Box Search', 'Find spots within map viewport'],
            ['Filter & Sort', 'Price range, spot type, amenities, availability, rating'],
            ['Autocomplete', 'Address/place search via Google Places API'],
            ['Geocoding', 'Address → coordinates resolution'],
            ['Distance Calculation', 'Walking/driving time estimation'],
        ]
    )

    doc.add_paragraph('')
    doc.add_paragraph(
        'Caching Strategy: Cache hot-zone results in Redis with 30-second TTL. '
        'Cache invalidated on spot.updated, booking.confirmed, booking.cancelled events.'
    )

    # 5.5 Payment
    doc.add_heading('5.5 Payment Service (new)', level=2)
    add_styled_table(doc,
        ['Feature', 'Description'],
        [
            ['Payment Intent', 'Create Stripe PaymentIntent when booking is created'],
            ['Payment Confirmation', 'Handle Stripe webhook payment_intent.succeeded'],
            ['Refunds', 'Process full/partial refunds via Stripe Refund API'],
            ['Provider Payouts', 'Weekly batch transfer to provider Stripe Connect accounts'],
            ['Payment Methods', 'Save/list driver payment methods via Stripe Customer API'],
            ['Receipts', 'Generate receipt with breakdown (subtotal, fees, tax, total)'],
            ['Transaction History', 'Paginated list for drivers, providers, and admins'],
        ]
    )

    doc.add_paragraph('')
    doc.add_paragraph(
        'Stripe Integration Flow: Driver taps "Book" → Backend creates PaymentIntent → '
        'Client confirms → Stripe webhook → Backend confirms booking → Notifications sent.'
    )
    doc.add_paragraph(
        'Payout Schedule: Weekly batch on Monday 00:00 UTC. Platform takes 15% commission. '
        'Minimum payout threshold: $10.00.'
    )

    # 5.6 Review
    doc.add_heading('5.6 Review & Rating Service (new)', level=2)
    for item in [
        'Submit Review — Driver rates spot (1–5 stars) + optional comment, only after completed booking.',
        'Provider Reply — Provider can respond once to a review.',
        'Spot Rating Aggregate — Maintain averageRating and reviewCount on the spot record.',
        'Flag Review — Driver or provider can flag inappropriate content.',
        'Admin Moderation — Admin reviews flagged reviews, can hide/delete.',
        'One review per completed booking. Reviews cannot be edited after 48 hours.',
    ]:
        doc.add_paragraph(item, style='List Bullet')

    # 5.7 Notification
    doc.add_heading('5.7 Notification Service (new)', level=2)
    add_styled_table(doc,
        ['Channel', 'Technology', 'Use Cases'],
        [
            ['Push', 'Firebase Cloud Messaging', 'Booking confirmations, reminders, check-in prompts'],
            ['Email', 'SendGrid / AWS SES', 'Registration welcome, receipts, payout confirmations'],
            ['In-App', 'Database + WebSocket', 'All events, notification bell counter'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('Notification Matrix', level=3)
    add_styled_table(doc,
        ['Event', 'Driver', 'Provider', 'Admin'],
        [
            ['Booking confirmed', '✅ Push + email', '✅ Push', '—'],
            ['Booking cancelled', '✅ Push', '✅ Push', '—'],
            ['Check-in reminder (15 min)', '✅ Push', '—', '—'],
            ['Payment received', '✅ Email (receipt)', '—', '—'],
            ['Payout sent', '—', '✅ Email', '—'],
            ['Spot approved', '—', '✅ Push + email', '—'],
            ['Spot rejected', '—', '✅ Push + email', '—'],
            ['New review', '—', '✅ Push', '—'],
            ['Dispute opened', '—', '—', '✅ In-app'],
        ]
    )

    # 5.8 Analytics
    doc.add_heading('5.8 Analytics & Reporting Service (new)', level=2)
    add_styled_table(doc,
        ['Role', 'Metrics'],
        [
            ['Super Admin', 'Total users, bookings, revenue, active spots, occupancy rates, disputes, top cities, growth charts'],
            ['Provider', 'Monthly earnings, occupancy rate, total bookings, avg rating, revenue breakdown, booking trend'],
            ['Driver', 'Total bookings, total spent, average parking duration, favourite spots'],
        ]
    )
    doc.add_paragraph(
        'Implementation: Read-only queries against main database. Pre-aggregated materialized views '
        'refreshed every 5 minutes via cron. Historical data in time-series format for charts.'
    )

    doc.add_page_break()

    # ══════════════════════════════════════════════════════════════
    # 6. API SPECIFICATION
    # ══════════════════════════════════════════════════════════════
    doc.add_heading('6. API Specification', level=1)

    doc.add_heading('6.1 Authentication Endpoints', level=2)
    add_styled_table(doc,
        ['Method', 'Path', 'Auth', 'Description'],
        [
            ['POST', '/api/auth/register', 'None', 'Driver self-registration'],
            ['POST', '/api/auth/login', 'None', 'Email + password → tokens'],
            ['POST', '/api/auth/refresh', 'Cookie', 'Rotate refresh token'],
            ['POST', '/api/auth/logout', 'Cookie', 'Revoke refresh token'],
            ['GET', '/api/auth/me', 'Bearer', 'Current user profile'],
            ['PATCH', '/api/auth/me', 'Bearer', 'Update profile'],
            ['POST', '/api/auth/verify-email', 'Token', 'Confirm email'],
            ['POST', '/api/auth/forgot-password', 'None', 'Request password reset'],
            ['POST', '/api/auth/reset-password', 'Token', 'Set new password'],
        ]
    )

    doc.add_heading('6.2 Driver Endpoints (Mobile App)', level=2)

    doc.add_heading('Spots & Search', level=3)
    add_styled_table(doc,
        ['Method', 'Path', 'Description'],
        [
            ['GET', '/api/spots/nearby', 'Geo-search with filters'],
            ['GET', '/api/spots/:id', 'Spot details with reviews'],
            ['GET', '/api/spots/:id/reviews', 'Paginated reviews'],
            ['POST', '/api/spots/:id/save', 'Save/bookmark a spot'],
            ['DELETE', '/api/spots/:id/save', 'Remove saved spot'],
            ['GET', '/api/spots/saved', 'List saved spots'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('Bookings', level=3)
    add_styled_table(doc,
        ['Method', 'Path', 'Description'],
        [
            ['POST', '/api/bookings', 'Create a new booking'],
            ['GET', '/api/bookings', 'Booking history (paginated)'],
            ['GET', '/api/bookings/active', 'Current active booking'],
            ['GET', '/api/bookings/:id', 'Booking details'],
            ['PATCH', '/api/bookings/:id/cancel', 'Cancel a booking'],
            ['PATCH', '/api/bookings/:id/extend', 'Extend active booking'],
            ['POST', '/api/bookings/:id/check-in', 'Mark arrival'],
            ['POST', '/api/bookings/:id/check-out', 'Mark departure'],
            ['POST', '/api/bookings/:id/review', 'Submit a review'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('Payments & Vehicles', level=3)
    add_styled_table(doc,
        ['Method', 'Path', 'Description'],
        [
            ['GET', '/api/payments/methods', 'List saved payment methods'],
            ['POST', '/api/payments/methods', 'Add a payment method'],
            ['DELETE', '/api/payments/methods/:id', 'Remove a payment method'],
            ['GET', '/api/bookings/:id/receipt', 'Download receipt'],
            ['GET', '/api/vehicles', 'List vehicles'],
            ['POST', '/api/vehicles', 'Add a vehicle'],
            ['PATCH', '/api/vehicles/:id', 'Update vehicle'],
            ['DELETE', '/api/vehicles/:id', 'Remove vehicle'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('Notifications & Support', level=3)
    add_styled_table(doc,
        ['Method', 'Path', 'Description'],
        [
            ['GET', '/api/notifications', 'List notifications'],
            ['GET', '/api/notifications/unread-count', 'Unread count'],
            ['PATCH', '/api/notifications/:id/read', 'Mark as read'],
            ['PATCH', '/api/notifications/read-all', 'Mark all as read'],
            ['POST', '/api/devices', 'Register FCM token'],
            ['POST', '/api/support/tickets', 'Submit support ticket'],
            ['GET', '/api/support/tickets', 'List my tickets'],
        ]
    )

    doc.add_heading('6.3 Provider Endpoints (Web Dashboard)', level=2)
    add_styled_table(doc,
        ['Method', 'Path', 'Description'],
        [
            ['POST', '/api/provider/spots', 'Create/submit a new spot'],
            ['GET', '/api/provider/spots', 'List my spots'],
            ['PATCH', '/api/provider/spots/:id', 'Update spot'],
            ['PATCH', '/api/provider/spots/:id/deactivate', 'Temporarily hide'],
            ['POST', '/api/provider/spots/:id/photos', 'Upload photos'],
            ['GET', '/api/provider/bookings', 'Bookings for my spots'],
            ['GET', '/api/provider/spots/:id/occupancy', 'Real-time occupancy'],
            ['GET', '/api/provider/calendar', 'Calendar of bookings'],
            ['GET', '/api/provider/earnings', 'Earnings summary'],
            ['GET', '/api/provider/payouts', 'Payout history'],
            ['GET', '/api/provider/reviews', 'Reviews across spots'],
            ['POST', '/api/provider/reviews/:id/reply', 'Reply to review'],
            ['GET', '/api/provider/staff', 'List staff members'],
            ['POST', '/api/provider/staff', 'Add staff member'],
            ['GET', '/api/provider/dashboard', 'Dashboard KPIs'],
        ]
    )

    doc.add_heading('6.4 Super Admin Endpoints (Web Dashboard)', level=2)
    add_styled_table(doc,
        ['Method', 'Path', 'Description'],
        [
            ['GET', '/api/admin/users', 'User list with search/filter'],
            ['PATCH', '/api/admin/users/:id', 'Update user role/status'],
            ['GET', '/api/admin/spots', 'All spots with filters'],
            ['PATCH', '/api/admin/spots/:id/approve', 'Approve spot'],
            ['PATCH', '/api/admin/spots/:id/reject', 'Reject spot'],
            ['PATCH', '/api/admin/spots/:id/suspend', 'Suspend spot'],
            ['GET', '/api/admin/bookings', 'All bookings'],
            ['GET', '/api/admin/finance/overview', 'Platform revenue'],
            ['GET', '/api/admin/finance/transactions', 'All transactions'],
            ['GET', '/api/admin/disputes', 'List disputes'],
            ['PATCH', '/api/admin/disputes/:id/resolve', 'Resolve dispute'],
            ['GET', '/api/admin/analytics/overview', 'KPIs'],
            ['GET', '/api/admin/analytics/revenue', 'Revenue chart'],
            ['GET', '/api/admin/analytics/users', 'User growth chart'],
            ['GET', '/api/admin/settings', 'Platform settings'],
            ['PATCH', '/api/admin/settings', 'Update settings'],
            ['GET', '/api/admin/audit-logs', 'Audit log'],
        ]
    )

    doc.add_page_break()

    # ══════════════════════════════════════════════════════════════
    # 7. SECURITY DESIGN
    # ══════════════════════════════════════════════════════════════
    doc.add_heading('7. Security Design', level=1)

    doc.add_heading('7.1 Authentication & Session Security (existing)', level=2)
    add_styled_table(doc,
        ['Measure', 'Implementation'],
        [
            ['Password hashing', 'bcrypt, 12 rounds'],
            ['Access tokens', 'JWT, 15 min TTL, in-memory on client'],
            ['Refresh tokens', 'Opaque, hashed in DB, httpOnly + SameSite=Strict cookie'],
            ['Token rotation', 'Refresh token rotated on every use'],
            ['Theft detection', 'Reuse of revoked token revokes entire session family'],
            ['Login enumeration', 'Generic error + constant-time dummy hash comparison'],
            ['Rate limiting', '10 req / 15 min / IP on auth endpoints'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('7.2 New Security Additions', level=2)
    add_styled_table(doc,
        ['Measure', 'Implementation'],
        [
            ['Input validation', 'Zod schemas on every endpoint (body, query, params)'],
            ['SQL injection', 'Prisma parameterised queries (no raw SQL)'],
            ['File upload', 'Max 5MB/image, mime-type validation, virus scan, S3 presigned URLs'],
            ['Payment security', 'Stripe handles PCI compliance; backend never sees raw card data'],
            ['Webhook verification', 'Stripe webhook signature verification'],
            ['RBAC', 'requireRole(...) middleware on every protected route'],
            ['Resource ownership', 'requireOwnership(...) — providers manage only their own resources'],
            ['API Gateway auth', 'JWT verified at gateway, user context forwarded via headers'],
            ['Secrets management', 'Env vars in dev; Vault / AWS Secrets Manager in prod'],
            ['Audit logging', 'All state-changing operations logged with actor, IP, user-agent'],
            ['CORS', 'Strict origin whitelist; no wildcards in production'],
            ['Helmet', 'Standard security headers (CSP, HSTS, X-Frame-Options, etc.)'],
        ]
    )

    doc.add_page_break()

    # ══════════════════════════════════════════════════════════════
    # 8. INFRASTRUCTURE & DEPLOYMENT
    # ══════════════════════════════════════════════════════════════
    doc.add_heading('8. Infrastructure & Deployment', level=1)

    doc.add_heading('8.1 Development Environment', level=2)
    doc.add_paragraph(
        'Docker Compose orchestrates all services locally: PostgreSQL + PostGIS (port 5433), '
        'Redis (port 6380), RabbitMQ (ports 5672 + 15672), Backend (port 4000), Web (port 3000), '
        'and future microservices on ports 4001–4004.'
    )

    doc.add_heading('8.2 Production Architecture', level=2)
    add_styled_table(doc,
        ['Component', 'Service'],
        [
            ['Container Orchestration', 'Kubernetes (GKE / EKS / AKS)'],
            ['Database', 'Managed PostgreSQL (Cloud SQL / RDS) with read replicas'],
            ['Cache', 'Managed Redis (Memorystore / ElastiCache)'],
            ['Message Broker', 'Managed RabbitMQ (CloudAMQP) or Amazon MQ'],
            ['File Storage', 'AWS S3 / Cloudflare R2'],
            ['CDN', 'CloudFront / Cloudflare'],
            ['CI/CD', 'GitHub Actions'],
            ['Secrets', 'HashiCorp Vault / AWS Secrets Manager'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('8.3 CI/CD Pipeline', level=2)
    doc.add_paragraph(
        'Push to main → Lint + Type-check → Unit Tests → Integration Tests → '
        'Build Docker images → Push to registry → Deploy to staging (auto) → '
        'Smoke tests → Manual approval → Deploy to production (blue-green).'
    )

    doc.add_heading('8.4 Scaling Strategy', level=2)
    add_styled_table(doc,
        ['Service', 'Scaling Approach'],
        [
            ['API Gateway', 'HPA, 2–10 replicas'],
            ['Auth Service', 'HPA, 2–5 replicas'],
            ['Booking Service', 'HPA, 3–10 replicas (peak hours)'],
            ['Geo-Search Service', 'HPA + read replicas, 3–15 replicas'],
            ['Payment Service', 'Fixed 3 replicas (consistency critical)'],
            ['Notification Service', 'Event-driven, 2–8 replicas'],
            ['PostgreSQL', 'Vertical scaling + read replicas'],
            ['Redis', 'Cluster mode for high-throughput cache'],
        ]
    )

    doc.add_page_break()

    # ══════════════════════════════════════════════════════════════
    # 9. MONITORING & OBSERVABILITY
    # ══════════════════════════════════════════════════════════════
    doc.add_heading('9. Monitoring & Observability', level=1)

    doc.add_heading('9.1 Logging', level=2)
    add_styled_table(doc,
        ['Layer', 'Tool'],
        [
            ['Application logs', 'Pino (structured JSON) → Fluentd'],
            ['Log aggregation', 'ELK Stack or Grafana Loki'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('9.2 Metrics', level=2)
    add_styled_table(doc,
        ['Metric', 'Source'],
        [
            ['Request rate, latency, error rate', 'Prometheus + Grafana'],
            ['Database query performance', 'pg_stat_statements + Prisma metrics'],
            ['Queue depth, consumer lag', 'RabbitMQ management + Prometheus exporter'],
            ['Cache hit ratio', 'Redis INFO + Prometheus exporter'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('9.3 Alerting', level=2)
    add_styled_table(doc,
        ['Alert', 'Condition', 'Channel'],
        [
            ['Error rate spike', '>5% 5xx in 5 min', 'PagerDuty + Slack'],
            ['DB connection pool', '>80% utilised', 'Slack'],
            ['Payment webhook failure', 'Any failed webhook', 'PagerDuty'],
            ['Queue depth', '>1000 unprocessed', 'Slack'],
            ['Disk usage', '>85%', 'Slack'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('9.4 Distributed Tracing', level=2)
    doc.add_paragraph(
        'Tool: OpenTelemetry SDK → Jaeger / Tempo. '
        'Trace propagation via traceparent header through all services.'
    )

    doc.add_page_break()

    # ══════════════════════════════════════════════════════════════
    # 10. DEVELOPMENT ROADMAP
    # ══════════════════════════════════════════════════════════════
    doc.add_heading('10. Development Roadmap', level=1)

    doc.add_heading('Phase 1 — Core Backend (Weeks 1–4)', level=2)
    doc.add_paragraph('Extend the existing Express monolith to support the full booking flow.')
    add_styled_table(doc,
        ['Week', 'Deliverable'],
        [
            ['1', 'Database migration (all new tables), Vehicle CRUD, Spot model extensions (PostGIS, amenities, spotType)'],
            ['2', 'Booking Service (create, cancel, conflict detection, status lifecycle)'],
            ['3', 'Payment Service (Stripe integration, PaymentIntent flow, webhooks, receipts)'],
            ['4', 'Geo-Search (PostGIS queries, filters, Redis caching), Saved spots'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('Phase 2 — Engagement Features (Weeks 5–6)', level=2)
    add_styled_table(doc,
        ['Week', 'Deliverable'],
        [
            ['5', 'Review Service (submit, reply, aggregation), Notification Service (in-app + push)'],
            ['6', 'Email notifications (SendGrid), Support tickets, Driver profile management'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('Phase 3 — Admin & Provider Tools (Weeks 7–8)', level=2)
    add_styled_table(doc,
        ['Week', 'Deliverable'],
        [
            ['7', 'Admin analytics endpoints, Provider earnings + payout system, Dispute management'],
            ['8', 'Provider staff management, Audit log viewer, Admin user management, Platform settings'],
        ]
    )

    doc.add_paragraph('')
    doc.add_heading('Phase 4 — Microservice Extraction (Weeks 9–12)', level=2)
    add_styled_table(doc,
        ['Week', 'Deliverable'],
        [
            ['9–10', 'Extract Booking + Payment into NestJS microservices, RabbitMQ integration'],
            ['11', 'Extract Geo-Search into standalone NestJS service with dedicated read replica'],
            ['12', 'API Gateway implementation, end-to-end testing, load testing, production deployment prep'],
        ]
    )

    # ══════════════════════════════════════════════════════════════
    # SAVE
    # ══════════════════════════════════════════════════════════════
    output_path = os.path.join(os.path.dirname(__file__), 'ParkHost_Backend_System_Plan.docx')
    doc.save(output_path)
    print(f'Document saved to: {output_path}')


if __name__ == '__main__':
    build_docx()
