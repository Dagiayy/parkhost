# Driver App (apps/mobile) — High-End UI Redesign Spec

## Goal
Redesign every screen of the Driver App (`apps/mobile`) to feel premium/high-end,
without changing the booking flow order or breaking offline behavior. This doc is
the source of truth for the redesign — update it if scope changes mid-work.

## Style direction: High-end / premium
Translated from the `high-end-visual-design` skill (written for web/Tailwind) into
Flutter terms. Keep what already works in `app_theme.dart` — it's already close:
Plus Jakarta Sans (light) / Space Grotesk (dark) / Noto Sans Ethiopic (am), 0
elevation, hairline borders, no harsh shadows. This is a refinement pass, not a
rip-and-replace.

**Keep:**
- Existing font choices and the light/dark "Logistics Aesthetic" vs "Aviation
  Cockpit" split — both already read as premium, not generic.
- `lucide_icons_flutter` (already a dependency app-wide; swapping icon packs is
  out of scope unless it becomes a blocker).

**Upgrade:**
- **Card architecture → "double-bezel"**: outer shell (subtle tinted background,
  hairline ring, large radius e.g. 24–28) wrapping an inner core (its own
  background, smaller radius, inset highlight). Apply to spot cards, booking
  cards, the spot-details sheet, receipt cards.
- **Spacing**: increase vertical rhythm between sections (current UI is fairly
  tight). Generous padding around card content, more breathing room between
  list items.
- **Buttons**: fully rounded pill primary buttons (already close in
  `primary_button.dart` — verify radius/padding match this and extend the
  pattern to icon-trailing CTAs, e.g. "Reserve" → nested circular arrow chip).
- **Motion**: replace default/instant transitions with spring-like curves
  (`Curves.easeOutCubic` / custom `Cubic(0.32, 0.72, 0, 1)` equivalents) on
  sheet open/close, card taps, and screen transitions. Use `AnimatedContainer`
  /`AnimatedSwitcher`/implicit animations — avoid new heavy animation
  dependencies unless justified.
- **Shadows**: soft, diffused, low-opacity ambient shadows only — no default
  Material elevation shadows.
- **Empty/loading states**: every screen should get a designed empty state and
  loading skeleton instead of a bare spinner or blank screen.

## Non-negotiable constraints (from project CLAUDE.md)
- Booking flow order stays: Search → Compare → Reserve → Pay → Navigate →
  Check in → Park → Check out. Redesign can restyle each step, not reorder or
  skip steps.
- Offline-first behavior must survive the redesign: cached booking codes,
  offline check-in/out UI states, sync/conflict indicators. If a screen has
  offline logic today, the redesign must keep an explicit offline state, even
  if simplified visually.
- Amharic/English parity: no new hardcoded English strings — every new/changed
  string goes through `l10n/app_localizations_*.dart` (am + en).
- Don't add Phase 2 features (dynamic pricing UI, loyalty/wallet, corporate
  accounts, recurring bookings) while restyling these screens.

## Execution order
1. **Design system pass** (foundation others build on):
   - `core/theme/app_theme.dart` — spacing scale, shadow tokens, radii tokens
   - `shared/widgets/primary_button.dart`, `filter_pill.dart`, `price_marker.dart`
2. **Core booking flow** (highest-traffic path):
   - `features/map/presentation/map_screen.dart` + `widgets/` (search_overlay,
     filter_bottom_sheet, spot_peek_sheet)
   - `features/spot_details/presentation/spot_details_sheet.dart`
   - `features/booking/presentation/booking_screen.dart`
   - `features/booking/presentation/active_booking_screen.dart`
   - `features/navigation/presentation/in_app_navigation_screen.dart`
3. **Secondary flow screens:**
   - `features/booking/presentation/booking_history_screen.dart`
   - `features/saved/presentation/saved_spots_screen.dart`
   - `features/profile/presentation/profile_screen.dart`,
     `edit_profile_screen.dart`
   - `features/notifications/presentation/notifications_screen.dart`
4. **Auth:**
   - `features/auth/presentation/login_screen.dart`, `signup_screen.dart`
5. **Remaining screens:**
   - `features/vehicles/presentation/vehicles_screen.dart`,
     `add_edit_vehicle_screen.dart`
   - `features/payment/presentation/receipt_screen.dart`
   - `features/reviews/presentation/review_screen.dart`
   - `features/support/presentation/support_screen.dart`
   - `features/security/presentation/active_sessions_screen.dart`

## Working method
- Go screen by screen in the order above; keep the app building after each
  screen (`flutter analyze` clean, app launches).
- Verify visually in the running app (per the `run` skill) before moving to
  the next screen — screenshot golden path + one edge case (empty/loading
  state) per screen.
- Track progress as tasks, one per screen/group above.
