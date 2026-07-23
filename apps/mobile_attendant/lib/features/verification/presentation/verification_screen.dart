import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/status_badge.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/verification/application/verification_controller.dart';

class VerificationScreen extends ConsumerStatefulWidget {
  const VerificationScreen({super.key});

  @override
  ConsumerState<VerificationScreen> createState() => _VerificationScreenState();
}

class _VerificationScreenState extends ConsumerState<VerificationScreen> {
  final TextEditingController _searchController = TextEditingController();
  bool _isScanning = false;
  BookingReservation? _verifiedResult;

  void _performSearch(String query) {
    if (query.isEmpty) return;
    final result = ref.read(verificationControllerProvider.notifier).searchBooking(query);
    setState(() {
      _verifiedResult = result;
      _isScanning = false;
    });
  }

  void _simulateScan(String sampleCode) {
    _searchController.text = sampleCode;
    _performSearch(sampleCode);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Verify Reservation'),
        actions: [
          IconButton(
            icon: Icon(_isScanning ? LucideIcons.search : LucideIcons.qrCode, color: AttendantTheme.primary),
            onPressed: () => setState(() => _isScanning = !_isScanning),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (_isScanning) ...[
              // QR Code Field Scanner Simulator
              Container(
                height: 220,
                width: double.infinity,
                decoration: BoxDecoration(
                  color: Colors.black,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: AttendantTheme.primary, width: 2),
                ),
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    const Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(LucideIcons.scan, size: 80, color: AttendantTheme.primary),
                        SizedBox(height: 12),
                        Text('Point Camera at Driver QR Code', style: TextStyle(color: Colors.white70, fontSize: 13)),
                      ],
                    ),
                    Positioned(
                      bottom: 12,
                      child: Row(
                        children: [
                          ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(backgroundColor: AttendantTheme.success),
                            icon: const Icon(LucideIcons.checkCircle, size: 16),
                            label: const Text('Scan Valid QR', style: TextStyle(fontSize: 11)),
                            onPressed: () => _simulateScan('PS-8921'),
                          ),
                          const SizedBox(width: 8),
                          ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(backgroundColor: AttendantTheme.warning),
                            icon: const Icon(LucideIcons.alertTriangle, size: 16),
                            label: const Text('Scan Expired QR', style: TextStyle(fontSize: 11)),
                            onPressed: () => _simulateScan('PS-3104'),
                          ),
                          const SizedBox(width: 8),
                          ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(backgroundColor: AttendantTheme.danger),
                            icon: const Icon(LucideIcons.xCircle, size: 16),
                            label: const Text('Wrong Lot QR', style: TextStyle(fontSize: 11)),
                            onPressed: () => _simulateScan('PS-4411'),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
            ],

            // Manual Search Inputs (Code, Plate, Phone)
            const Text('Manual Lookup (Booking Code / Plate / Phone)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _searchController,
                    decoration: InputDecoration(
                      hintText: 'e.g. PS-8921 or KBC-492A',
                      prefixIcon: const Icon(LucideIcons.search, color: AttendantTheme.textMuted),
                      filled: true,
                      fillColor: AttendantTheme.surfaceDark,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: const BorderSide(color: AttendantTheme.borderDark),
                      ),
                    ),
                    onSubmitted: _performSearch,
                  ),
                ),
                const SizedBox(width: 10),
                AttendantButton(
                  label: 'VERIFY',
                  isFullWidth: false,
                  height: 54,
                  onPressed: () => _performSearch(_searchController.text),
                ),
              ],
            ),
            const SizedBox(height: 16),

            // Quick Samples Bar
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  const Text('Quick Test: ', style: TextStyle(fontSize: 12, color: AttendantTheme.textMuted)),
                  ActionChip(
                    label: const Text('PS-8921 (Valid)', style: TextStyle(fontSize: 12)),
                    backgroundColor: AttendantTheme.success.withOpacity(0.2),
                    onPressed: () => _simulateScan('PS-8921'),
                  ),
                  const SizedBox(width: 6),
                  ActionChip(
                    label: const Text('PS-3104 (Expired)', style: TextStyle(fontSize: 12)),
                    backgroundColor: AttendantTheme.warning.withOpacity(0.2),
                    onPressed: () => _simulateScan('PS-3104'),
                  ),
                  const SizedBox(width: 6),
                  ActionChip(
                    label: const Text('PS-4411 (Wrong Lot)', style: TextStyle(fontSize: 12)),
                    backgroundColor: AttendantTheme.danger.withOpacity(0.2),
                    onPressed: () => _simulateScan('PS-4411'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Verification Result Card
            if (_verifiedResult != null) _buildResultCard(_verifiedResult!),

            const SizedBox(height: 20),
            // Phase 2 Tag
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: const Row(
                children: [
                  Icon(LucideIcons.camera, color: AttendantTheme.info, size: 20),
                  SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'Phase 2: ANPR Camera Automatic Plate Match & Facial ID Verification enabled in hardware mode.',
                      style: TextStyle(fontSize: 12, color: AttendantTheme.textMuted),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildResultCard(BookingReservation res) {
    final bool isValid = res.status == 'valid';
    final bool isExpired = res.status == 'expired';
    final bool isMismatch = res.status == 'mismatch';

    Color cardBorderColor = AttendantTheme.success;
    IconData statusIcon = LucideIcons.checkCircle;
    String statusTitle = 'MATCH VERIFIED — PERMIT ENTRY';

    if (isExpired) {
      cardBorderColor = AttendantTheme.warning;
      statusIcon = LucideIcons.clock;
      statusTitle = 'RESERVATION EXPIRED';
    } else if (isMismatch) {
      cardBorderColor = AttendantTheme.danger;
      statusIcon = LucideIcons.alertOctagon;
      statusTitle = 'FACILITY / VEHICLE MISMATCH';
    } else if (res.status == 'not_found') {
      cardBorderColor = AttendantTheme.danger;
      statusIcon = LucideIcons.xCircle;
      statusTitle = 'NO BOOKING FOUND';
    }

    return Container(
      decoration: BoxDecoration(
        color: AttendantTheme.surfaceDark,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: cardBorderColor, width: 2),
      ),
      child: Column(
        children: [
          // Banner
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: cardBorderColor.withOpacity(0.2),
              borderRadius: const BorderRadius.vertical(top: Radius.circular(14)),
            ),
            child: Row(
              children: [
                Icon(statusIcon, color: cardBorderColor, size: 24),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    statusTitle,
                    style: TextStyle(color: cardBorderColor, fontWeight: FontWeight.bold, fontSize: 13),
                  ),
                ),
                StatusBadge(
                  label: res.spaceType,
                  color: AttendantTheme.info,
                ),
              ],
            ),
          ),

          Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(res.plateNumber, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800, letterSpacing: 1.5)),
                        Text(res.vehicleType, style: const TextStyle(color: AttendantTheme.textMuted, fontSize: 13)),
                      ],
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text('Code: ${res.bookingCode}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AttendantTheme.primary)),
                        Text('Paid: \$${res.amountPaid.toStringAsFixed(2)}', style: const TextStyle(color: AttendantTheme.success, fontWeight: FontWeight.bold)),
                      ],
                    ),
                  ],
                ),
                const Divider(height: 24, color: AttendantTheme.borderDark),
                Row(
                  children: [
                    const Icon(LucideIcons.user, size: 16, color: AttendantTheme.textMuted),
                    const SizedBox(width: 8),
                    Text('Driver: ${res.driverName} (${res.driverPhone})', style: const TextStyle(fontSize: 13)),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    const Icon(LucideIcons.building, size: 16, color: AttendantTheme.textMuted),
                    const SizedBox(width: 8),
                    Expanded(child: Text('Assigned: ${res.facilityName}', style: const TextStyle(fontSize: 13))),
                  ],
                ),

                if (res.mismatchReason != null) ...[
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: cardBorderColor.withOpacity(0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(
                      children: [
                        Icon(LucideIcons.info, color: cardBorderColor, size: 18),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            res.mismatchReason!,
                            style: TextStyle(color: cardBorderColor, fontWeight: FontWeight.w600, fontSize: 12),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],

                const SizedBox(height: 20),
                if (isValid) ...[
                  AttendantButton(
                    label: 'CONFIRM ENTRY & OPEN SESSION',
                    backgroundColor: AttendantTheme.success,
                    icon: LucideIcons.key,
                    onPressed: () {
                      ref.read(verificationControllerProvider.notifier).openSessionForReservation(res);
                      ref.read(shiftControllerProvider.notifier).incrementEntry();
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Session opened for ${res.plateNumber}. Barrier trigger signal sent!')),
                      );
                      setState(() => _verifiedResult = null);
                    },
                  ),
                ] else ...[
                  AttendantButton(
                    label: 'CONVERT TO WALK-IN RATE',
                    backgroundColor: AttendantTheme.warning,
                    icon: LucideIcons.refreshCw,
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Redirecting to Walk-in registration...')),
                      );
                    },
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
