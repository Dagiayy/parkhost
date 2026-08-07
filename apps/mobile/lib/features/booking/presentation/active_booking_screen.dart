import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:park_spot/features/bookings/data/booking_models.dart';
import 'package:park_spot/features/facilities/data/facilities_api.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Real qrCode/numericCode from the confirmed Booking - the actual value
/// bookings.service.ts generates and the Onsite Attendant App's Verify screen (this
/// session's other Flutter app) decodes via POST /sessions/check-in/code. The old
/// screen hardcoded 'ENTRY CODE: 8472' / '#PK-847291' and never showed a real QR image
/// at all - "Extend"/"Notify Facility"/"SMS Code"/"Check-out" were all dead buttons
/// (check-in/out is staff-initiated per sessions.routes.ts's STAFF_ROLES, so there is no
/// real driver-side check-out call to wire - that button correctly just navigates back).
class ActiveBookingScreen extends ConsumerStatefulWidget {
  final Booking booking;

  const ActiveBookingScreen({super.key, required this.booking});

  @override
  ConsumerState<ActiveBookingScreen> createState() => _ActiveBookingScreenState();
}

class _ActiveBookingScreenState extends ConsumerState<ActiveBookingScreen> {
  late Timer _timer;
  Duration _timeLeft = Duration.zero;
  // True once the reservation's parking clock has actually started (checked in, or the
  // scheduled start time has arrived) - before that we count down TO the start time
  // instead, so a booking made for tomorrow doesn't show its whole duration ticking away
  // starting the moment it's paid for.
  bool _hasStarted = false;
  double? _facilityLat;
  double? _facilityLng;

  @override
  void initState() {
    super.initState();
    _updateTimeLeft();
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) => _updateTimeLeft());
    _loadFacilityCoordinates();
  }

  Future<void> _loadFacilityCoordinates() async {
    final facilityId = widget.booking.facility?.id;
    if (facilityId == null) return;
    try {
      final detail = await ref.read(facilitiesApiProvider).getById(facilityId);
      if (mounted) setState(() {
        _facilityLat = detail.latitude;
        _facilityLng = detail.longitude;
      });
    } catch (_) {}
  }

  void _updateTimeLeft() {
    final booking = widget.booking;
    final now = DateTime.now();
    // Walk-ins never reach this screen at all - they have no Booking record (see
    // ParkingSession on the attendant side), so every booking here is a scheduled
    // reservation. Its parking clock starts at check-in, or - if the attendant hasn't
    // scanned them in yet - once the scheduled start time itself arrives.
    final hasStarted = booking.status == BookingStatus.checkedIn || !now.isBefore(booking.startTime);
    setState(() {
      _hasStarted = hasStarted;
      _timeLeft = hasStarted ? booking.endTime.difference(now) : booking.startTime.difference(now);
      if (_timeLeft.isNegative) _timeLeft = Duration.zero;
    });
  }

  @override
  void dispose() {
    _timer.cancel();
    super.dispose();
  }

  String _formatDuration(Duration duration) {
    String twoDigits(int n) => n.toString().padLeft(2, "0");
    return "${twoDigits(duration.inHours)}:${twoDigits(duration.inMinutes.remainder(60))}:${twoDigits(duration.inSeconds.remainder(60))}";
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final booking = widget.booking;

    return Scaffold(
      appBar: AppBar(
        title: Text('Active Reservation'),
        centerTitle: true,
        automaticallyImplyLeading: false,
        actions: [IconButton(icon: Icon(LucideIcons.x), onPressed: () => Navigator.pop(context))],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(vertical: 36),
              decoration: BoxDecoration(
                color: theme.brightness == Brightness.dark
                    ? const Color(0xFFFFFFFF)
                    : const Color(0xFF111111),
                borderRadius: BorderRadius.circular(24),
                boxShadow: AppTheme.softShadow(dark: theme.brightness == Brightness.dark),
              ),
              child: Column(
                children: [
                  Text(
                    _hasStarted ? 'Time Remaining' : 'Starts In',
                    style: TextStyle(
                      color: theme.brightness == Brightness.dark
                          ? const Color(0xFF4B5563)
                          : Colors.white70,
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    _formatDuration(_timeLeft),
                    style: TextStyle(
                      color: theme.brightness == Brightness.dark
                          ? const Color(0xFF111111)
                          : Colors.white,
                      fontSize: 44,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 2,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 32),
            Text(booking.facility?.name ?? '', style: theme.textTheme.displayLarge?.copyWith(fontSize: 20)),
            const SizedBox(height: 8),
            Text(booking.facility?.address ?? '', style: TextStyle(color: theme.textTheme.bodyMedium?.color)),
            const SizedBox(height: 32),
            PremiumCard(
              outerRadius: AppTheme.radiusLg,
              innerPadding: const EdgeInsets.all(24),
              child: Column(
                children: [
                  Text('Show this to the gate attendant', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w500)),
                  const SizedBox(height: 16),
                  if (booking.qrCode != null)
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(AppTheme.radiusMd)),
                      child: QrImageView(data: booking.qrCode!, size: 180, backgroundColor: Colors.white),
                    ),
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                    decoration: BoxDecoration(color: Colors.grey.withOpacity(0.1), borderRadius: BorderRadius.circular(AppTheme.radiusSm), border: Border.all(color: Colors.grey.withOpacity(0.3))),
                    child: Text(booking.numericCode ?? '------', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, letterSpacing: 4)),
                  ),
                  const SizedBox(height: 12),
                  Text('Booking ${booking.bookingNumber}', style: TextStyle(color: theme.textTheme.bodyMedium?.color)),
                  if (booking.vehicle != null) ...[
                    const SizedBox(height: 4),
                    Text('${booking.vehicle!.plateNumber}', style: TextStyle(color: theme.textTheme.bodyMedium?.color, fontWeight: FontWeight.bold)),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 24),
            Row(
              children: [
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: (_facilityLat != null && _facilityLng != null)
                        ? () async {
                            final url = Uri.parse('https://www.google.com/maps/dir/?api=1&destination=$_facilityLat,$_facilityLng');
                            if (await canLaunchUrl(url)) await launchUrl(url, mode: LaunchMode.externalApplication);
                          }
                        : null,
                    icon: Icon(LucideIcons.navigation),
                    label: Text('Directions'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: theme.colorScheme.secondary,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusXl)),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            TextButton.icon(
              onPressed: () => Navigator.pop(context),
              icon: Icon(LucideIcons.arrowLeft),
              label: Text('Back to Bookings'),
            ),
          ],
        ),
      ),
    );
  }
}
