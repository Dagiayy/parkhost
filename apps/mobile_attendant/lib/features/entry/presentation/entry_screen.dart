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
import 'package:park_spot_attendant/features/facilities/data/facilities_api.dart';
import 'package:park_spot_attendant/features/facilities/data/facility_models.dart';
import 'package:park_spot_attendant/features/sessions/data/session_models.dart';
import 'package:park_spot_attendant/features/sessions/data/sessions_api.dart';

/// Vehicle entry - one screen, two ways to find a reservation (QR/code/phone, or plate),
/// because they're the same job: open a session for an arriving vehicle. This used to be
/// split across two tabs - a "Verify QR" screen for code/phone and a separate "Entry"
/// screen for plate-only - which just meant guessing which tab to use, and a code/phone
/// lookup that came up empty had no walk-in fallback at all (only the plate path offered
/// one). Walk-in fallback still only applies to the plate path: a failed code/QR/phone
/// lookup can't be reinterpreted as a plate number, so that just reports the error and
/// points the attendant at plate or phone lookup instead.
class EntryScreen extends ConsumerStatefulWidget {
  const EntryScreen({super.key});

  @override
  ConsumerState<EntryScreen> createState() => _EntryScreenState();
}

class _EntryScreenState extends ConsumerState<EntryScreen> {
  final TextEditingController _codeController = TextEditingController();
  final TextEditingController _plateController = TextEditingController();

  bool _loading = false;
  String? _error;
  bool _noReservationFound = false;
  ParkingSession? _result;
  FacilityCapacity? _capacity;

  bool _isScanning = false;
  bool _scanHandled = false;
  MobileScannerController? _scannerController;

  @override
  void initState() {
    super.initState();
    _loadCapacity();
  }

  @override
  void dispose() {
    _scannerController?.dispose();
    _codeController.dispose();
    _plateController.dispose();
    super.dispose();
  }

  Future<void> _loadCapacity() async {
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) return;
    try {
      final capacity = await ref.read(facilitiesApiProvider).getCapacity(facilityId);
      if (mounted) setState(() => _capacity = capacity);
    } catch (_) {
      // Non-fatal - the entry form still works without the header stat.
    }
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
    _codeController.text = code;
    setState(() {
      _isScanning = false;
      _scannerController?.dispose();
      _scannerController = null;
    });
    _performCodeSearch(code);
  }

  // Numeric booking codes are exactly 6 digits (bookings.service.ts's numeric-code
  // generator) - a phone number is either +-prefixed or a locally-formatted number with
  // considerably more digits, so requiring 9+ digits (or a leading +) keeps a 6-digit
  // code from being misread as a phone number.
  bool _looksLikePhone(String q) => RegExp(r'^(\+[0-9][0-9\s-]{7,}|0[0-9\s-]{8,})$').hasMatch(q);

  Future<void> _performCodeSearch(String rawQuery) async {
    final query = rawQuery.trim();
    if (query.isEmpty) return;
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) return;

    setState(() {
      _loading = true;
      _error = null;
      _noReservationFound = false;
      _result = null;
    });

    try {
      final api = ref.read(sessionsApiProvider);
      final session = _looksLikePhone(query) ? await api.checkInByPhone(query, facilityId) : await api.checkInByCode(query, facilityId);
      setState(() {
        _result = session;
        _loading = false;
      });
      _loadCapacity();
    } catch (err) {
      setState(() {
        _error = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong;
        _loading = false;
      });
    }
  }

  Future<void> _performPlateSearch() async {
    final plate = _plateController.text.trim();
    if (plate.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(AppLocalizations.of(context)!.enterLicensePlate)));
      return;
    }
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) return;

    setState(() {
      _loading = true;
      _error = null;
      _noReservationFound = false;
      _result = null;
    });

    try {
      final session = await ref.read(sessionsApiProvider).checkInByPlate(plate, facilityId);
      setState(() {
        _result = session;
        _loading = false;
      });
      _loadCapacity();
    } catch (err) {
      final isNotFound = err is ApiException && err.status == 404;
      setState(() {
        _loading = false;
        _noReservationFound = isNotFound;
        _error = isNotFound ? null : (err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong);
      });
    }
  }

  Future<void> _registerAsWalkIn() async {
    final plate = _plateController.text.trim();
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) return;

    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final session = await ref.read(sessionsApiProvider).registerWalkIn(plate, facilityId);
      setState(() {
        _result = session;
        _noReservationFound = false;
        _loading = false;
      });
      _loadCapacity();
    } catch (err) {
      setState(() {
        _loading = false;
        _error = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong;
      });
    }
  }

  void _reset() {
    setState(() {
      _codeController.clear();
      _plateController.clear();
      _result = null;
      _noReservationFound = false;
      _error = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final facility = ref.watch(shiftControllerProvider).selectedFacility;
    final locked = _result != null;

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.logVehicleEntry),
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

            if (_capacity != null)
              Card(
                margin: EdgeInsets.only(bottom: 24),
                child: Padding(
                  padding: EdgeInsets.all(20),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(AppLocalizations.of(context)!.walkInCapacity, style: Theme.of(context).textTheme.labelLarge),
                          SizedBox(height: 4),
                          Text(AppLocalizations.of(context)!.spotsAvailable(_capacity!.walkinAvailable), style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AttendantTheme.success)),
                        ],
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(AppLocalizations.of(context)!.reservedInventory, style: Theme.of(context).textTheme.labelLarge),
                          SizedBox(height: 4),
                          Text(AppLocalizations.of(context)!.spotsHeld(_capacity!.reservableAvailable), style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AttendantTheme.info)),
                        ],
                      ),
                    ],
                  ),
                ),
              ),

            Text(AppLocalizations.of(context)!.manualLookup, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _codeController,
                    enabled: !locked,
                    decoration: InputDecoration(
                      hintText: AppLocalizations.of(context)!.lookupHint,
                      prefixIcon: Icon(LucideIcons.search, color: Theme.of(context).textTheme.bodyMedium?.color),
                      filled: true,
                      fillColor: Theme.of(context).cardColor,
                      contentPadding: EdgeInsets.symmetric(vertical: 16, horizontal: 16),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                    ),
                    onSubmitted: _performCodeSearch,
                  ),
                ),
                SizedBox(width: 12),
                AttendantButton(
                  label: AppLocalizations.of(context)!.verify,
                  isFullWidth: false,
                  height: 54,
                  onPressed: (_loading || locked) ? null : () => _performCodeSearch(_codeController.text),
                ),
              ],
            ),
            SizedBox(height: 8),
            Text(AppLocalizations.of(context)!.codeOrPhoneHint, style: Theme.of(context).textTheme.bodySmall),

            SizedBox(height: 28),
            Divider(color: Theme.of(context).dividerColor),
            SizedBox(height: 24),

            Text(AppLocalizations.of(context)!.vehicleLicensePlateNumber, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            TextField(
              controller: _plateController,
              textCapitalization: TextCapitalization.characters,
              enabled: !locked,
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(letterSpacing: 2),
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context)!.plateHint,
                prefixIcon: Icon(LucideIcons.car, color: Theme.of(context).primaryColor),
                filled: true,
                fillColor: Theme.of(context).cardColor,
                contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
              ),
            ),
            SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              height: 60,
              child: AttendantButton(
                label: AppLocalizations.of(context)!.confirmEntryAndPrint,
                backgroundColor: Theme.of(context).primaryColor,
                icon: LucideIcons.checkSquare,
                onPressed: (_loading || locked) ? null : _performPlateSearch,
              ),
            ),

            SizedBox(height: 28),

            if (_loading) const Padding(padding: EdgeInsets.symmetric(vertical: 16), child: AttendantCardSkeleton()),

            if (_error != null)
              Card(
                margin: EdgeInsets.only(bottom: 16),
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

            if (_noReservationFound)
              Card(
                margin: EdgeInsets.only(bottom: 16),
                color: AttendantTheme.warning.withOpacity(0.1),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(color: AttendantTheme.warning)),
                child: Padding(
                  padding: EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(LucideIcons.alertTriangle, color: AttendantTheme.warning),
                          SizedBox(width: 12),
                          Expanded(child: Text(AppLocalizations.of(context)!.noReservationForPlate, style: Theme.of(context).textTheme.titleSmall)),
                        ],
                      ),
                      SizedBox(height: 16),
                      SizedBox(
                        width: double.infinity,
                        child: AttendantButton(
                          label: AppLocalizations.of(context)!.registerAsWalkIn,
                          icon: LucideIcons.footprints,
                          onPressed: _registerAsWalkIn,
                        ),
                      ),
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
                  Padding(
                    padding: EdgeInsets.only(bottom: 12),
                    child: Row(
                      children: [
                        Icon(LucideIcons.hash, size: 18, color: Theme.of(context).textTheme.bodyMedium?.color),
                        SizedBox(width: 12),
                        Text(session.booking!.bookingNumber, style: Theme.of(context).textTheme.bodyLarge),
                      ],
                    ),
                  ),
                Row(
                  children: [
                    Icon(LucideIcons.clock, size: 18, color: Theme.of(context).textTheme.bodyMedium?.color),
                    SizedBox(width: 12),
                    Text(AppLocalizations.of(context)!.entryTimeLabel + ': ' + session.entryTime.toLocal().toString().substring(11, 16), style: Theme.of(context).textTheme.bodyLarge),
                  ],
                ),
                SizedBox(height: 8),
                Text(
                  session.isReservation ? AppLocalizations.of(context)!.reservedPool : AppLocalizations.of(context)!.walkInInventory,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                SizedBox(height: 20),
                SizedBox(width: double.infinity, child: AttendantButton(label: AppLocalizations.of(context)!.done, icon: LucideIcons.check, onPressed: _reset)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
