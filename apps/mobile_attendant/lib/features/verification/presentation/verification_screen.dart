import 'package:flutter/material.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/shimmer_skeleton.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/sessions/data/session_models.dart';
import 'package:park_spot_attendant/features/sessions/data/sessions_api.dart';

/// Verification IS entry for a reservation - the backend's checkInByCode/checkInByPhone
/// atomically verifies and opens the session in one call (there is no "peek" endpoint
/// that checks a code without committing). A driver whose code doesn't resolve gets a
/// real, actionable error message telling them to use walk-in registration instead
/// (sessions.service.ts's own wording, matching Rule #2: never silently fall back
/// across capacity pools).
class VerificationScreen extends ConsumerStatefulWidget {
  const VerificationScreen({super.key});

  @override
  ConsumerState<VerificationScreen> createState() => _VerificationScreenState();
}

class _VerificationScreenState extends ConsumerState<VerificationScreen> {
  final TextEditingController _searchController = TextEditingController();
  bool _loading = false;
  ParkingSession? _result;
  String? _error;
  bool _isScanning = false;
  bool _scanHandled = false;
  MobileScannerController? _scannerController;

  @override
  void dispose() {
    _scannerController?.dispose();
    super.dispose();
  }

  void _toggleScanning() {
    setState(() {
      _isScanning = !_isScanning;
      _scanHandled = false;
      if (_isScanning) {
        _scannerController = MobileScannerController(detectionSpeed: DetectionSpeed.noDuplicates);
      } else {
        _scannerController?.dispose();
        _scannerController = null;
      }
    });
  }

  void _onQrDetected(BarcodeCapture capture) {
    if (_scanHandled) return;
    final code = capture.barcodes.isNotEmpty ? capture.barcodes.first.rawValue : null;
    if (code == null || code.isEmpty) return;
    _scanHandled = true;
    _searchController.text = code;
    setState(() {
      _isScanning = false;
      _scannerController?.dispose();
      _scannerController = null;
    });
    _performSearch(code);
  }

  // Numeric booking codes are exactly 6 digits (bookings.service.ts's numeric-code
  // generator) - a phone number is either +-prefixed or a locally-formatted number with
  // considerably more digits, so requiring 9+ digits (or a leading +) keeps a 6-digit
  // code from being misread as a phone number.
  bool _looksLikePhone(String q) => RegExp(r'^(\+[0-9][0-9\s-]{7,}|0[0-9\s-]{8,})$').hasMatch(q);

  Future<void> _performSearch(String rawQuery) async {
    final query = rawQuery.trim();
    if (query.isEmpty) return;
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) return;

    setState(() {
      _loading = true;
      _error = null;
      _result = null;
    });

    try {
      final api = ref.read(sessionsApiProvider);
      final session = _looksLikePhone(query) ? await api.checkInByPhone(query, facilityId) : await api.checkInByCode(query, facilityId);
      setState(() {
        _result = session;
        _loading = false;
      });
    } catch (err) {
      setState(() {
        _error = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong;
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final facility = ref.watch(shiftControllerProvider).selectedFacility;

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.verifyReservation),
        actions: [
          IconButton(
            icon: Icon(_isScanning ? LucideIcons.x : LucideIcons.qrCode, color: Theme.of(context).primaryColor),
            onPressed: _toggleScanning,
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (_isScanning) ...[
              Container(
                height: 280,
                width: double.infinity,
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(borderRadius: BorderRadius.circular(20), border: Border.all(color: Theme.of(context).primaryColor, width: 2)),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    MobileScanner(controller: _scannerController, onDetect: _onQrDetected),
                    IgnorePointer(
                      child: Center(
                        child: Container(
                          width: 200,
                          height: 200,
                          decoration: BoxDecoration(border: Border.all(color: AttendantTheme.success, width: 3), borderRadius: BorderRadius.circular(16)),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(height: 12),
              Text(AppLocalizations.of(context)!.pointCameraAtDriver, style: Theme.of(context).textTheme.bodyMedium, textAlign: TextAlign.center),
              SizedBox(height: 24),
            ],

            if (facility != null)
              Padding(
                padding: EdgeInsets.only(bottom: 16),
                child: Row(
                  children: [
                    Icon(LucideIcons.building, size: 16, color: Theme.of(context).textTheme.bodyMedium?.color),
                    SizedBox(width: 8),
                    Text(facility.name, style: Theme.of(context).textTheme.bodyMedium),
                  ],
                ),
              ),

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
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                    ),
                    onSubmitted: _performSearch,
                  ),
                ),
                SizedBox(width: 12),
                AttendantButton(
                  label: AppLocalizations.of(context)!.verify,
                  isFullWidth: false,
                  height: 54,
                  onPressed: _loading ? null : () => _performSearch(_searchController.text),
                ),
              ],
            ),
            SizedBox(height: 8),
            Text(AppLocalizations.of(context)!.codeOrPhoneHint, style: Theme.of(context).textTheme.bodySmall),
            SizedBox(height: 32),

            if (_loading) const Padding(padding: EdgeInsets.symmetric(vertical: 16), child: AttendantCardSkeleton()),

            if (_error != null)
              Card(
                margin: EdgeInsets.zero,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20), side: BorderSide(color: Theme.of(context).colorScheme.error, width: 2)),
                child: Padding(
                  padding: EdgeInsets.all(20),
                  child: Row(
                    children: [
                      Icon(LucideIcons.xCircle, color: Theme.of(context).colorScheme.error),
                      SizedBox(width: 12),
                      Expanded(child: Text(_error!, style: Theme.of(context).textTheme.bodyMedium)),
                    ],
                  ),
                ),
              ),

            if (_result != null) _buildResultCard(_result!),

            SizedBox(height: 24),
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Row(
                  children: [
                    Icon(LucideIcons.camera, color: AttendantTheme.info, size: 20),
                    SizedBox(width: 12),
                    Expanded(child: Text(AppLocalizations.of(context)!.anprCameraPhase2, style: Theme.of(context).textTheme.bodyMedium)),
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

  Widget _buildResultCard(ParkingSession session) {
    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20), side: BorderSide(color: AttendantTheme.success, width: 2)),
      child: Column(
        children: [
          Container(
            padding: EdgeInsets.symmetric(horizontal: 20, vertical: 16),
            color: AttendantTheme.success.withOpacity(0.15),
            child: Row(
              children: [
                Icon(LucideIcons.checkCircle, color: AttendantTheme.success, size: 24),
                SizedBox(width: 12),
                Expanded(child: Text(AppLocalizations.of(context)!.matchVerified, style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AttendantTheme.success))),
              ],
            ),
          ),
          Padding(
            padding: EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(session.plateNumber, style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800, letterSpacing: 1.5)),
                if (session.vehicle != null) Text(session.vehicle!.vehicleType, style: Theme.of(context).textTheme.bodyMedium),
                Divider(height: 32, color: Theme.of(context).dividerColor),
                if (session.booking != null)
                  Row(
                    children: [
                      Icon(LucideIcons.hash, size: 18, color: Theme.of(context).textTheme.bodyMedium?.color),
                      SizedBox(width: 12),
                      Text(session.booking!.bookingNumber, style: Theme.of(context).textTheme.bodyLarge),
                    ],
                  ),
                SizedBox(height: 12),
                Row(
                  children: [
                    Icon(LucideIcons.clock, size: 18, color: Theme.of(context).textTheme.bodyMedium?.color),
                    SizedBox(width: 12),
                    Text(AppLocalizations.of(context)!.sessionOpenedMessage(session.plateNumber), style: Theme.of(context).textTheme.bodyLarge),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
