import 'package:flutter/material.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/shimmer_skeleton.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/facilities/data/facilities_api.dart';
import 'package:park_spot_attendant/features/facilities/data/facility_models.dart';
import 'package:park_spot_attendant/features/sessions/data/session_models.dart';
import 'package:park_spot_attendant/features/sessions/data/sessions_api.dart';

/// A car pulls up with no code to show - the real workflow is "try the plate against a
/// reservation first, and if none exists offer walk-in registration" (sessions.service.ts's
/// own error message for a plate with no match). This replaces the old mock's fake
/// "walk-in vs reserved inventory" toggle, which never actually routed to a different
/// capacity pool - checkInByPlate already only ever draws from reservable.
class EntryScreen extends ConsumerStatefulWidget {
  const EntryScreen({super.key});

  @override
  ConsumerState<EntryScreen> createState() => _EntryScreenState();
}

class _EntryScreenState extends ConsumerState<EntryScreen> {
  final TextEditingController _plateController = TextEditingController();
  bool _loading = false;
  String? _error;
  bool _noReservationFound = false;
  ParkingSession? _openedSession;
  FacilityCapacity? _capacity;

  @override
  void initState() {
    super.initState();
    _loadCapacity();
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

  Future<void> _tryPlateEntry() async {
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
      _openedSession = null;
    });

    try {
      final session = await ref.read(sessionsApiProvider).checkInByPlate(plate, facilityId);
      setState(() {
        _openedSession = session;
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
        _openedSession = session;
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
      _plateController.clear();
      _openedSession = null;
      _noReservationFound = false;
      _error = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(AppLocalizations.of(context)!.logVehicleEntry)),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (_capacity != null)
              Card(
                margin: EdgeInsets.zero,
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
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.vehicleLicensePlateNumber, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            TextField(
              controller: _plateController,
              textCapitalization: TextCapitalization.characters,
              enabled: _openedSession == null,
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
            SizedBox(height: 32),

            if (_loading) const Padding(padding: EdgeInsets.symmetric(vertical: 16), child: AttendantCardSkeleton()),

            if (_error != null)
              Padding(
                padding: EdgeInsets.only(bottom: 16),
                child: Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
              ),

            if (_noReservationFound)
              Card(
                margin: EdgeInsets.zero,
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

            if (_openedSession != null)
              Card(
                margin: EdgeInsets.zero,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20), side: BorderSide(color: AttendantTheme.success, width: 2)),
                child: Padding(
                  padding: EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(LucideIcons.checkCircle2, color: AttendantTheme.success),
                          SizedBox(width: 12),
                          Text(AppLocalizations.of(context)!.sessionOpenedMessage(_openedSession!.plateNumber), style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AttendantTheme.success)),
                        ],
                      ),
                      SizedBox(height: 12),
                      Text(AppLocalizations.of(context)!.entryTimeLabel + ': ' + _openedSession!.entryTime.toString().substring(11, 16), style: Theme.of(context).textTheme.bodyMedium),
                      Text(_openedSession!.isReservation ? AppLocalizations.of(context)!.reservedPool : AppLocalizations.of(context)!.walkInInventory, style: Theme.of(context).textTheme.bodyMedium),
                      SizedBox(height: 20),
                      SizedBox(width: double.infinity, child: AttendantButton(label: AppLocalizations.of(context)!.done, icon: LucideIcons.check, onPressed: _reset)),
                    ],
                  ),
                ),
              )
            else if (!_noReservationFound)
              SizedBox(
                width: double.infinity,
                height: 60,
                child: AttendantButton(
                  label: AppLocalizations.of(context)!.confirmEntryAndPrint,
                  backgroundColor: Theme.of(context).primaryColor,
                  icon: LucideIcons.checkSquare,
                  onPressed: _loading ? null : _tryPlateEntry,
                ),
              ),
            SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}
