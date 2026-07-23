# Onsite Parking Attendant App (`park_spot_attendant`)

A standalone, lightweight Flutter mobile application designed specifically for gate and lot staff working on their feet at parking entrances and exits.

---

## Key Highlights & Ergonomics
- **Fast One-Handed Operation**: High contrast Slate Dark Theme (`#0F172A`), large touch targets, single-tap QR verification, and quick numpads.
- **Frontend-Only Mock Engine**: Powered by Flutter Riverpod state controllers with 100% functional, reactive mock data for all MVP modules A through K.
- **Strict Capacity Separation**: Reserved capacity vs Walk-in inventory managed separately in real time.
- **Offline Synchronization**: Instant local verification and transaction queue counter with background sync simulator.

---

## App Modules Implemented

- **Module A (Login and Shift)**: PIN authentication (`1234`), facility auto-detection, clock in/out with opening & closing cash float tracking, and shift closeout summary.
- **Module B (Reservation Verification)**: Camera QR scanner simulator (with sample valid, expired, and wrong facility codes), manual code/plate/phone search, instant Match/No-Match feedback card, and mismatch flags.
- **Module C (Vehicle Entry)**: Reservation session confirmation, walk-in vehicle entry logger with plate keyboard, vehicle type chips (Sedan, SUV, Truck, Motorcycle, EV), damage photo/notes checklist, and digital ticket generator.
- **Module D (Vehicle Exit)**: Active session search, auto-calculated duration & amount due, overstay fee flags, payment collection, and instant spot liberation.
- **Module E (Walk-In Demand)**: On-the-spot walk-in rate calculator, inventory gauge, cash/mobile money collector, and optional app user conversion modal with 15% discount voucher.
- **Module F (Payment Recording)**: Multi-method logger (Cash, Mobile Money, POS card), retry failed payment handler, and live running cash drawer tally.
- **Module G (Incident & Exception Reporting)**: Category selector (space occupied, vehicle damage, dispute, hardware failure), severity chips (Low, Medium, Critical), manager escalation toggle, and incident tracker list.
- **Module H (Real-Time Facility Status)**: Live available capacity gauge (reserved vs walk-in split), upcoming 30-60 min arrival timeline, spot maintenance block out trigger, and high occupancy (>75%) alert banner.
- **Module I (Communication & Notifications)**: Real-time operational alerts for approaching drivers, walk-in demand spikes, lot full alerts, manager broadcast messages, and shift reminders.
- **Module J (Offline Functionality)**: Online/Offline connectivity toggle in header banner, local code verification, offline transaction queue counter, and auto-sync trigger.
- **Module K (Personal Reports)**: Shift performance dashboard (vehicles in/out count, walk-ins, incidents), financial reconciliation (opening float + physical cash = drawer total), and printable shift summary export.

---

## Running the App

```bash
cd apps/mobile_attendant
flutter pub get
flutter run
```

Default PIN for instant login: **`1234`**
