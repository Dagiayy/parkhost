import 'package:flutter/material.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/facilities/data/facilities_api.dart';
import 'package:park_spot_attendant/features/facilities/data/facility_models.dart';
import 'package:park_spot_attendant/features/sessions/data/session_models.dart';
import 'package:park_spot_attendant/features/sessions/data/sessions_api.dart';

/// Direct walk-in registration - no reservation lookup first (that's the Entry tab's
/// job). No vehicleType field: walkInRegistrationSchema has no such param, a walk-in
/// has no Vehicle row, only a plate. The estimated-cost quote is real (public
/// GET /facilities/:id/price-quote against the facility's actual configured pricing),
/// not a hardcoded $5/hr like the old mock - the real final charge is only known at
/// checkout (overstay/exact duration), this is an estimate for the expected duration only.
class WalkInScreen extends ConsumerStatefulWidget {
  const WalkInScreen({super.key});

  @override
  ConsumerState<WalkInScreen> createState() => _WalkInScreenState();
}

class _WalkInScreenState extends ConsumerState<WalkInScreen> {
  final TextEditingController _plateController = TextEditingController();
  int _expectedHours = 2;
  bool _loading = false;
  bool _loadingQuote = false;
  String? _error;
  ParkingSession? _openedSession;
  FacilityCapacity? _capacity;
  FacilityPriceQuote? _quote;

  @override
  void initState() {
    super.initState();
    _loadCapacity();
    _loadQuote();
  }

  Future<void> _loadCapacity() async {
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) return;
    try {
      final capacity = await ref.read(facilitiesApiProvider).getCapacity(facilityId);
      if (mounted) setState(() => _capacity = capacity);
    } catch (_) {}
  }

  Future<void> _loadQuote() async {
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) return;
    setState(() => _loadingQuote = true);
    try {
      final now = DateTime.now();
      final quote = await ref.read(facilitiesApiProvider).getPriceQuote(facilityId, now, now.add(Duration(hours: _expectedHours)));
      if (mounted) setState(() => _quote = quote);
    } catch (_) {
      // No FacilityPricing row configured yet - fine, just don't show an estimate.
      if (mounted) setState(() => _quote = null);
    } finally {
      if (mounted) setState(() => _loadingQuote = false);
    }
  }

  Future<void> _processWalkIn() async {
    final plate = _plateController.text.trim();
    if (plate.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(AppLocalizations.of(context)!.pleaseEnterPlateNumber)));
      return;
    }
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
      _error = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final availableWalkIn = _capacity?.walkinAvailable ?? 0;

    return Scaffold(
      appBar: AppBar(title: Text(AppLocalizations.of(context)!.walkInDemandQuoting)),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (_capacity != null)
              Card(
                margin: EdgeInsets.zero,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(20),
                  side: BorderSide(color: availableWalkIn > 5 ? AttendantTheme.success : Theme.of(context).colorScheme.error, width: 2),
                ),
                child: Padding(
                  padding: EdgeInsets.all(24),
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 32,
                        backgroundColor: (availableWalkIn > 5 ? AttendantTheme.success : Theme.of(context).colorScheme.error).withOpacity(0.15),
                        child: Icon(LucideIcons.car, color: availableWalkIn > 5 ? AttendantTheme.success : Theme.of(context).colorScheme.error, size: 32),
                      ),
                      SizedBox(width: 20),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(AppLocalizations.of(context)!.walkInCapacityStatus, style: Theme.of(context).textTheme.bodySmall),
                            SizedBox(height: 4),
                            Text(AppLocalizations.of(context)!.availableWalkInSpots(availableWalkIn), style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
                            SizedBox(height: 4),
                            Text(AppLocalizations.of(context)!.strictlySeparatedFromReserved(_capacity!.reservableCapacity), style: Theme.of(context).textTheme.labelSmall?.copyWith(color: AttendantTheme.info)),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.onTheSpotQuoting, style: Theme.of(context).textTheme.titleLarge),
            SizedBox(height: 16),

            TextField(
              controller: _plateController,
              textCapitalization: TextCapitalization.characters,
              enabled: _openedSession == null,
              style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context)!.enterVehicleLicensePlateHint,
                prefixIcon: Icon(LucideIcons.tag, color: Theme.of(context).primaryColor),
                filled: true,
                fillColor: Theme.of(context).cardColor,
                contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
              ),
            ),
            SizedBox(height: 24),

            Text(AppLocalizations.of(context)!.estimatedStayDuration, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [1, 2, 4, 8].map((h) {
                final isSelected = _expectedHours == h;
                return ChoiceChip(
                  label: Text(AppLocalizations.of(context)!.hrs(h)),
                  selected: isSelected,
                  selectedColor: Theme.of(context).primaryColor,
                  backgroundColor: Theme.of(context).cardColor,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: isSelected ? Colors.transparent : Theme.of(context).dividerColor, width: 0.8)),
                  onSelected: (_) {
                    setState(() => _expectedHours = h);
                    _loadQuote();
                  },
                );
              }).toList(),
            ),
            SizedBox(height: 32),

            Card(
              margin: EdgeInsets.zero,
              color: Theme.of(context).scaffoldBackgroundColor,
              child: Padding(
                padding: EdgeInsets.all(20),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(AppLocalizations.of(context)!.calculatedWalkInQuote, style: Theme.of(context).textTheme.bodySmall),
                    if (_loadingQuote)
                      SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                    else
                      Text(
                        _quote != null ? '${_quote!.subtotal.toStringAsFixed(2)} ETB' : AppLocalizations.of(context)!.pricingNotConfigured,
                        style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800, color: AttendantTheme.success),
                      ),
                  ],
                ),
              ),
            ),
            SizedBox(height: 8),
            Text(AppLocalizations.of(context)!.finalChargeAtCheckout, style: Theme.of(context).textTheme.labelSmall),
            SizedBox(height: 32),

            if (_error != null)
              Padding(padding: EdgeInsets.only(bottom: 16), child: Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error))),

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
                      SizedBox(height: 20),
                      SizedBox(width: double.infinity, child: AttendantButton(label: AppLocalizations.of(context)!.done, icon: LucideIcons.check, onPressed: _reset)),
                    ],
                  ),
                ),
              )
            else
              SizedBox(
                width: double.infinity,
                height: 60,
                child: AttendantButton(
                  label: AppLocalizations.of(context)!.collectPaymentIssueTicket,
                  backgroundColor: AttendantTheme.success,
                  icon: LucideIcons.banknote,
                  onPressed: (availableWalkIn > 0 && !_loading) ? _processWalkIn : null,
                ),
              ),
            SizedBox(height: 40),
          ],
        ),
      ),
    );
  }
}
