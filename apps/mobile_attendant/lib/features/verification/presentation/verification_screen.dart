import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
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
        title: Text(AppLocalizations.of(context)!.verifyReservation),
        actions: [
          IconButton(
            icon: Icon(_isScanning ? LucideIcons.search : LucideIcons.qrCode, color: Theme.of(context).primaryColor),
            onPressed: () => setState(() => _isScanning = !_isScanning),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (_isScanning) ...[
              // QR Code Field Scanner Simulator
              Container(
                height: 220,
                width: double.infinity,
                decoration: BoxDecoration(
                  color: Colors.black, // Camera feed is black
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: Theme.of(context).primaryColor, width: 2),
                ),
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(LucideIcons.scan, size: 80, color: Theme.of(context).primaryColor),
                        SizedBox(height: 12),
                        Text(AppLocalizations.of(context)!.pointCameraAtDriver, style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: Colors.white70)),
                      ],
                    ),
                    Positioned(
                      bottom: 12,
                      child: Row(
                        children: [
                          ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(backgroundColor: AttendantTheme.success),
                            icon: Icon(LucideIcons.checkCircle, size: 16),
                            label: Text(AppLocalizations.of(context)!.scanValidQr, style: TextStyle(fontSize: 11)),
                            onPressed: () => _simulateScan('PS-8921'),
                          ),
                          SizedBox(width: 8),
                          ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(backgroundColor: AttendantTheme.warning),
                            icon: Icon(LucideIcons.alertTriangle, size: 16),
                            label: Text(AppLocalizations.of(context)!.scanExpired, style: TextStyle(fontSize: 11)),
                            onPressed: () => _simulateScan('PS-3104'),
                          ),
                          SizedBox(width: 8),
                          ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(backgroundColor: AttendantTheme.danger),
                            icon: Icon(LucideIcons.xCircle, size: 16),
                            label: Text(AppLocalizations.of(context)!.wrongLot, style: TextStyle(fontSize: 11)),
                            onPressed: () => _simulateScan('PS-4411'),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(height: 24),
            ],

            // Manual Search Inputs (Code, Plate, Phone)
            Text(AppLocalizations.of(context)!.manualLookup, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _searchController,
                    decoration: InputDecoration(
                      hintText: AppLocalizations.of(context)!.lookupHint,
                      prefixIcon: Icon(LucideIcons.search, color: Theme.of(context).textTheme.bodyMedium?.color),
                      filled: true,
                      fillColor: Theme.of(context).cardColor,
                      contentPadding: EdgeInsets.symmetric(vertical: 16, horizontal: 16),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                        borderSide: BorderSide(color: Theme.of(context).dividerColor),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                        borderSide: BorderSide(color: Theme.of(context).dividerColor),
                      ),
                    ),
                    onSubmitted: _performSearch,
                  ),
                ),
                SizedBox(width: 12),
                AttendantButton(
                  label: AppLocalizations.of(context)!.verify,
                  isFullWidth: false,
                  height: 54,
                  onPressed: () => _performSearch(_searchController.text),
                ),
              ],
            ),
            SizedBox(height: 20),

            // Quick Samples Bar
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  Text(AppLocalizations.of(context)!.quickTest, style: Theme.of(context).textTheme.bodyMedium),
                  ActionChip(
                    label: Text('PS-8921' + AppLocalizations.of(context)!.validStatus, style: TextStyle(fontSize: 12)),
                    backgroundColor: AttendantTheme.success.withOpacity(0.2),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: Colors.transparent)),
                    onPressed: () => _simulateScan('PS-8921'),
                  ),
                  SizedBox(width: 8),
                  ActionChip(
                    label: Text('PS-3104' + AppLocalizations.of(context)!.expiredStatus, style: TextStyle(fontSize: 12)),
                    backgroundColor: AttendantTheme.warning.withOpacity(0.2),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: Colors.transparent)),
                    onPressed: () => _simulateScan('PS-3104'),
                  ),
                  SizedBox(width: 8),
                  ActionChip(
                    label: Text('PS-4411' + AppLocalizations.of(context)!.wrongLotStatus, style: TextStyle(fontSize: 12)),
                    backgroundColor: AttendantTheme.danger.withOpacity(0.2),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: Colors.transparent)),
                    onPressed: () => _simulateScan('PS-4411'),
                  ),
                ],
              ),
            ),
            SizedBox(height: 32),

            // Verification Result Card
            if (_verifiedResult != null) _buildResultCard(_verifiedResult!),

            SizedBox(height: 24),
            // Phase 2 Tag
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Row(
                  children: [
                    Icon(LucideIcons.camera, color: AttendantTheme.info, size: 20),
                    SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        AppLocalizations.of(context)!.anprCameraPhase2,
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: 40),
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
    String statusTitle = AppLocalizations.of(context)!.matchVerified;

    if (isExpired) {
      cardBorderColor = AttendantTheme.warning;
      statusIcon = LucideIcons.clock;
      statusTitle = AppLocalizations.of(context)!.reservationExpired;
    } else if (isMismatch) {
      cardBorderColor = AttendantTheme.danger;
      statusIcon = LucideIcons.alertOctagon;
      statusTitle = AppLocalizations.of(context)!.facilityVehicleMismatch;
    } else if (res.status == 'not_found') {
      cardBorderColor = AttendantTheme.danger;
      statusIcon = LucideIcons.xCircle;
      statusTitle = AppLocalizations.of(context)!.noBookingFound;
    }

    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(color: cardBorderColor, width: 2),
      ),
      child: Column(
        children: [
          // Banner
          Container(
            padding: EdgeInsets.symmetric(horizontal: 20, vertical: 16),
            color: cardBorderColor.withOpacity(0.15),
            child: Row(
              children: [
                Icon(statusIcon, color: cardBorderColor, size: 24),
                SizedBox(width: 12),
                Expanded(
                  child: Text(
                    statusTitle,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(color: cardBorderColor),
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
            padding: EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(res.plateNumber, style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800, letterSpacing: 1.5)),
                        SizedBox(height: 4),
                        Text(res.vehicleType, style: Theme.of(context).textTheme.bodyMedium),
                      ],
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(AppLocalizations.of(context)!.codeLabel(res.bookingCode), style: Theme.of(context).textTheme.titleMedium?.copyWith(color: Theme.of(context).primaryColor)),
                        SizedBox(height: 4),
                        Text(AppLocalizations.of(context)!.paidLabel(res.amountPaid.toStringAsFixed(2)), style: Theme.of(context).textTheme.titleSmall?.copyWith(color: AttendantTheme.success)),
                      ],
                    ),
                  ],
                ),
                Divider(height: 32, color: Theme.of(context).dividerColor),
                Row(
                  children: [
                    Icon(LucideIcons.user, size: 18, color: Theme.of(context).textTheme.bodyMedium?.color),
                    SizedBox(width: 12),
                    Text(AppLocalizations.of(context)!.driverLabel(res.driverName, res.driverPhone), style: Theme.of(context).textTheme.bodyLarge),
                  ],
                ),
                SizedBox(height: 12),
                Row(
                  children: [
                    Icon(LucideIcons.building, size: 18, color: Theme.of(context).textTheme.bodyMedium?.color),
                    SizedBox(width: 12),
                    Expanded(child: Text(AppLocalizations.of(context)!.assignedLabel(res.facilityName), style: Theme.of(context).textTheme.bodyLarge)),
                  ],
                ),

                if (res.mismatchReason != null) ...[
                  SizedBox(height: 20),
                  Container(
                    padding: EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: cardBorderColor.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Row(
                      children: [
                        Icon(LucideIcons.info, color: cardBorderColor, size: 20),
                        SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            res.mismatchReason!,
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: cardBorderColor, fontWeight: FontWeight.w700),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],

                SizedBox(height: 32),
                if (isValid) ...[
                  SizedBox(
                    width: double.infinity,
                    child: AttendantButton(
                      label: AppLocalizations.of(context)!.confirmEntryOpenSession,
                      backgroundColor: AttendantTheme.success,
                      icon: LucideIcons.key,
                      onPressed: () {
                        ref.read(verificationControllerProvider.notifier).openSessionForReservation(res);
                        ref.read(shiftControllerProvider.notifier).incrementEntry();
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text(AppLocalizations.of(context)!.sessionOpenedMessage(res.plateNumber))),
                        );
                        setState(() => _verifiedResult = null);
                      },
                    ),
                  ),
                ] else ...[
                  SizedBox(
                    width: double.infinity,
                    child: AttendantButton(
                      label: AppLocalizations.of(context)!.convertToWalkInRate,
                      backgroundColor: AttendantTheme.warning,
                      icon: LucideIcons.refreshCw,
                      onPressed: () {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text(AppLocalizations.of(context)!.redirectingWalkIn)),
                        );
                      },
                    ),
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
