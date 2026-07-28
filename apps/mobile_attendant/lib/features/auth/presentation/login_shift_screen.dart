import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/quick_numpad.dart';
import 'package:park_spot_attendant/features/auth/application/auth_controller.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';

class LoginShiftScreen extends ConsumerStatefulWidget {
  const LoginShiftScreen({super.key});

  @override
  ConsumerState<LoginShiftScreen> createState() => _LoginShiftScreenState();
}

class _LoginShiftScreenState extends ConsumerState<LoginShiftScreen> {
  String _pin = '';
  bool _verifying = false;
  final TextEditingController _floatController = TextEditingController(text: '100.00');

  void _handleKeyPress(String key) {
    if (_verifying) return;
    if (_pin.length < 4) {
      setState(() => _pin += key);
    }
  }

  void _handleDelete() {
    if (_verifying) return;
    if (_pin.isNotEmpty) {
      setState(() => _pin = _pin.substring(0, _pin.length - 1));
    }
  }

  Future<void> _handleLogin() async {
    // Real backend call now, not a local check - the account's own access token
    // (already established via the normal email/login-code sign-in, see
    // AuthController) is what proves this is a legitimate session to confirm a
    // PIN against, not a way to start one.
    final accessToken = ref.read(authControllerProvider).accessToken;
    if (accessToken == null) return;

    setState(() => _verifying = true);
    final success = await ref.read(shiftControllerProvider.notifier).verifyPin(_pin, accessToken);
    if (!mounted) return;
    setState(() => _verifying = false);

    if (!success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppLocalizations.of(context)!.invalidPin)),
      );
      setState(() => _pin = '');
    }
  }

  void _showClockInModal() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => Container(
        decoration: BoxDecoration(
          color: Theme.of(context).bottomSheetTheme.backgroundColor,
          borderRadius: Theme.of(context).bottomSheetTheme.shape != null
              ? (Theme.of(context).bottomSheetTheme.shape as RoundedRectangleBorder).borderRadius
              : const BorderRadius.vertical(top: Radius.circular(26)),
        ),
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).viewInsets.bottom + 32,
          top: 32,
          left: 24,
          right: 24,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(LucideIcons.playCircle, color: AttendantTheme.success, size: 32),
                SizedBox(width: 16),
                Text(AppLocalizations.of(context)!.startShiftClockIn, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
              ],
            ),
            SizedBox(height: 16),
            Text(AppLocalizations.of(context)!.enterStartingFloat, style: Theme.of(context).textTheme.bodyMedium),
            SizedBox(height: 24),
            TextField(
              controller: _floatController,
              keyboardType: TextInputType.number,
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.bold, color: AttendantTheme.success),
              decoration: InputDecoration(
                prefixText: '\$ ',
                prefixStyle: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.bold, color: AttendantTheme.success),
                filled: true,
                fillColor: Theme.of(context).cardColor,
                contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
              ),
            ),
            SizedBox(height: 32),
            SizedBox(
              width: double.infinity,
              height: 60,
              child: AttendantButton(
                label: AppLocalizations.of(context)!.confirmClockIn,
                backgroundColor: AttendantTheme.success,
                icon: LucideIcons.check,
                onPressed: () {
                  final openingFloat = double.tryParse(_floatController.text) ?? 100.0;
                  ref.read(shiftControllerProvider.notifier).clockIn(openingFloat);
                  Navigator.pop(context);
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final shiftState = ref.watch(shiftControllerProvider);

    if (!shiftState.isPinVerified) {
      return Scaffold(
        body: SafeArea(
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: 24, vertical: 32),
            child: Column(
              children: [
                SizedBox(height: 24),
                Container(
                  width: 80,
                  height: 80,
                  decoration: BoxDecoration(
                    color: Theme.of(context).primaryColor.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(24),
                  ),
                  alignment: Alignment.center,
                  child: Icon(LucideIcons.shieldCheck, size: 40, color: Theme.of(context).primaryColor),
                ),
                SizedBox(height: 32),
                Text(
                  AppLocalizations.of(context)!.startYourShift,
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800, letterSpacing: 1),
                ),
                SizedBox(height: 8),
                Text(
                  AppLocalizations.of(context)!.enterGatePin,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                SizedBox(height: 32),
                Card(
                  margin: EdgeInsets.zero,
                  child: Padding(
                    padding: EdgeInsets.symmetric(horizontal: 20, vertical: 16),
                    child: Row(
                      children: [
                        Icon(LucideIcons.building, size: 24, color: AttendantTheme.info),
                        SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(AppLocalizations.of(context)!.autoDetectedFacility, style: Theme.of(context).textTheme.labelSmall),
                              SizedBox(height: 2),
                              Text(shiftState.assignedFacility, style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.bold)),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const Spacer(),
                Text(AppLocalizations.of(context)!.enter4DigitPin, style: Theme.of(context).textTheme.titleMedium),
                SizedBox(height: 20),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(
                    4,
                    (index) => Container(
                      margin: EdgeInsets.symmetric(horizontal: 12),
                      width: 24,
                      height: 24,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: index < _pin.length ? Theme.of(context).primaryColor : Theme.of(context).cardColor,
                        border: Border.all(color: Theme.of(context).primaryColor, width: 2),
                      ),
                    ),
                  ),
                ),
                SizedBox(height: 32),
                if (_verifying)
                  Padding(
                    padding: EdgeInsets.symmetric(vertical: 24),
                    child: CircularProgressIndicator(color: Theme.of(context).primaryColor),
                  )
                else
                  QuickNumpad(
                    onKeyPress: _handleKeyPress,
                    onDelete: _handleDelete,
                    onSubmit: _pin.length == 4 ? _handleLogin : null,
                  ),
                const Spacer(),
              ],
            ),
          ),
        ),
      );
    }

    // Authenticated - Shift Overview & Clock In Screen
    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.attendantShiftPortal),
        actions: [
          IconButton(
            icon: Icon(LucideIcons.logOut),
            onPressed: () {
              ref.read(shiftControllerProvider.notifier).resetForLogout();
              ref.read(authControllerProvider.notifier).logout();
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            CircleAvatar(
                              radius: 24,
                              backgroundColor: Theme.of(context).primaryColor.withOpacity(0.15),
                              child: Icon(LucideIcons.user, color: Theme.of(context).primaryColor),
                            ),
                            SizedBox(width: 16),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(shiftState.attendantName, style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
                                SizedBox(height: 2),
                                Text(AppLocalizations.of(context)!.onDutyGateStaff, style: Theme.of(context).textTheme.bodySmall),
                              ],
                            ),
                          ],
                        ),
                        Container(
                          padding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          decoration: BoxDecoration(
                            color: shiftState.isClockedIn ? AttendantTheme.success.withOpacity(0.15) : AttendantTheme.warning.withOpacity(0.15),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            shiftState.isClockedIn ? AppLocalizations.of(context)!.clockedIn : AppLocalizations.of(context)!.offDuty,
                            style: Theme.of(context).textTheme.labelSmall?.copyWith(
                              color: shiftState.isClockedIn ? AttendantTheme.success : AttendantTheme.warning,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      ],
                    ),
                    Divider(height: 32, color: Theme.of(context).dividerColor),
                    Row(
                      children: [
                        Icon(LucideIcons.mapPin, size: 20, color: AttendantTheme.info),
                        SizedBox(width: 12),
                        Expanded(
                          child: Text(shiftState.assignedFacility, style: Theme.of(context).textTheme.bodyMedium),
                        ),
                      ],
                    ),
                    if (shiftState.isClockedIn) ...[
                      SizedBox(height: 16),
                      Row(
                        children: [
                          Icon(LucideIcons.clock, size: 20, color: AttendantTheme.success),
                          SizedBox(width: 12),
                          Text(AppLocalizations.of(context)!.shiftStarted(shiftState.shiftStartTime.toString().substring(11, 16)), style: Theme.of(context).textTheme.bodyMedium),
                          const Spacer(),
                          Text(AppLocalizations.of(context)!.openingFloat(shiftState.openingCashFloat.toStringAsFixed(2)), style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.bold, color: AttendantTheme.success)),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
            SizedBox(height: 32),

            if (!shiftState.isClockedIn) ...[
              SizedBox(
                width: double.infinity,
                height: 60,
                child: AttendantButton(
                  label: AppLocalizations.of(context)!.clockInAndStartShift,
                  backgroundColor: AttendantTheme.success,
                  icon: LucideIcons.playCircle,
                  onPressed: _showClockInModal,
                ),
              ),
              SizedBox(height: 24),
            ] else ...[
              SizedBox(
                width: double.infinity,
                height: 60,
                child: AttendantButton(
                  label: AppLocalizations.of(context)!.endShiftAndClockOut,
                  backgroundColor: Theme.of(context).colorScheme.error,
                  icon: LucideIcons.stopCircle,
                  onPressed: () => _showClockOutModal(context, ref, shiftState),
                ),
              ),
              SizedBox(height: 32),
            ],

            Text(AppLocalizations.of(context)!.shiftHighlights, style: Theme.of(context).textTheme.titleLarge),
            SizedBox(height: 16),
            GridView.count(
              crossAxisCount: 2,
              crossAxisSpacing: 16,
              mainAxisSpacing: 16,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              children: [
                _buildStatTile(AppLocalizations.of(context)!.vehiclesProcessed, '${shiftState.vehiclesProcessedIn + shiftState.vehiclesProcessedOut}', LucideIcons.car, Theme.of(context).primaryColor),
                _buildStatTile(AppLocalizations.of(context)!.shiftCashTally, '\$${shiftState.cashCollectedDuringShift.toStringAsFixed(2)}', LucideIcons.banknote, AttendantTheme.success),
                _buildStatTile(AppLocalizations.of(context)!.walkInsChecked, '${shiftState.walkInsRegistered}', LucideIcons.footprints, AttendantTheme.info),
                _buildStatTile(AppLocalizations.of(context)!.incidentsLogged, '${shiftState.incidentsReported}', LucideIcons.alertTriangle, Theme.of(context).colorScheme.error),
              ],
            ),
            SizedBox(height: 32),

            // Phase 2 Preview Section
            Card(
              margin: EdgeInsets.zero,
              color: AttendantTheme.warning.withOpacity(0.05),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
                side: BorderSide(color: AttendantTheme.warning.withOpacity(0.5)),
              ),
              child: Padding(
                padding: EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(LucideIcons.sparkles, color: AttendantTheme.warning, size: 24),
                        SizedBox(width: 12),
                        Text(AppLocalizations.of(context)!.phase2AdvancedShiftTools, style: Theme.of(context).textTheme.titleMedium),
                      ],
                    ),
                    SizedBox(height: 12),
                    Text(AppLocalizations.of(context)!.phase2FeaturesList, style: Theme.of(context).textTheme.bodyMedium?.copyWith(height: 1.5)),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStatTile(String label, String value, IconData icon, Color color) {
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: color, size: 28),
            SizedBox(height: 16),
            Text(value, style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800, color: color)),
            SizedBox(height: 4),
            Text(label, style: Theme.of(context).textTheme.labelSmall),
          ],
        ),
      ),
    );
  }

  void _showClockOutModal(BuildContext context, WidgetRef ref, ShiftState shiftState) {
    final closingController = TextEditingController(
      text: (shiftState.openingCashFloat + shiftState.cashCollectedDuringShift).toStringAsFixed(2),
    );

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => Container(
        decoration: BoxDecoration(
          color: Theme.of(context).bottomSheetTheme.backgroundColor,
          borderRadius: Theme.of(context).bottomSheetTheme.shape != null
              ? (Theme.of(context).bottomSheetTheme.shape as RoundedRectangleBorder).borderRadius
              : const BorderRadius.vertical(top: Radius.circular(26)),
        ),
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).viewInsets.bottom + 32,
          top: 32,
          left: 24,
          right: 24,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(LucideIcons.stopCircle, color: Theme.of(context).colorScheme.error, size: 32),
                SizedBox(width: 16),
                Text(AppLocalizations.of(context)!.endShiftCloseout, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
              ],
            ),
            SizedBox(height: 24),
            Text(AppLocalizations.of(context)!.openingFloat(shiftState.openingCashFloat.toStringAsFixed(2)), style: Theme.of(context).textTheme.bodyMedium),
            SizedBox(height: 8),
            Text(AppLocalizations.of(context)!.shiftCashCollected(shiftState.cashCollectedDuringShift.toStringAsFixed(2)), style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: AttendantTheme.success, fontWeight: FontWeight.bold)),
            SizedBox(height: 24),
            Text(AppLocalizations.of(context)!.enterClosingPhysicalCash, style: Theme.of(context).textTheme.titleSmall),
            SizedBox(height: 12),
            TextField(
              controller: closingController,
              keyboardType: TextInputType.number,
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.bold, color: Theme.of(context).primaryColor),
              decoration: InputDecoration(
                prefixText: '\$ ',
                prefixStyle: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.bold, color: Theme.of(context).primaryColor),
                filled: true,
                fillColor: Theme.of(context).cardColor,
                contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
              ),
            ),
            SizedBox(height: 32),
            SizedBox(
              width: double.infinity,
              height: 60,
              child: AttendantButton(
                label: AppLocalizations.of(context)!.confirmClockOut,
                backgroundColor: Theme.of(context).colorScheme.error,
                icon: LucideIcons.check,
                onPressed: () {
                  final closing = double.tryParse(closingController.text) ?? 0.0;
                  ref.read(shiftControllerProvider.notifier).clockOut(closing);
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text(AppLocalizations.of(context)!.shiftEndedSuccessfully)),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
