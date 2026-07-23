import 'package:flutter/material.dart';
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
  final TextEditingController _floatController = TextEditingController(text: '100.00');

  void _handleKeyPress(String key) {
    if (_pin.length < 4) {
      setState(() => _pin += key);
    }
  }

  void _handleDelete() {
    if (_pin.isNotEmpty) {
      setState(() => _pin = _pin.substring(0, _pin.length - 1));
    }
  }

  void _handleLogin() {
    final success = ref.read(shiftControllerProvider.notifier).verifyPin(_pin);
    if (!success) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Invalid PIN code. Try 1234.')),
      );
      setState(() => _pin = '');
    }
  }

  void _showClockInModal() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (context) => Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).viewInsets.bottom + 24,
          top: 24,
          left: 20,
          right: 20,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Row(
              children: [
                Icon(LucideIcons.playCircle, color: AttendantTheme.success, size: 28),
                SizedBox(width: 12),
                Text('Start Shift (Clock In)', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              ],
            ),
            const SizedBox(height: 12),
            const Text('Enter starting physical cash float in drawer:', style: TextStyle(color: AttendantTheme.textMuted)),
            const SizedBox(height: 16),
            TextField(
              controller: _floatController,
              keyboardType: TextInputType.number,
              style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: AttendantTheme.success),
              decoration: InputDecoration(
                prefixText: '\$ ',
                prefixStyle: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
                filled: true,
                fillColor: AttendantTheme.bgDark,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            const SizedBox(height: 24),
            AttendantButton(
              label: 'CONFIRM CLOCK IN',
              backgroundColor: AttendantTheme.success,
              icon: LucideIcons.check,
              onPressed: () {
                final openingFloat = double.tryParse(_floatController.text) ?? 100.0;
                ref.read(shiftControllerProvider.notifier).clockIn(openingFloat);
                Navigator.pop(context);
              },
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
            padding: const EdgeInsets.all(24.0),
            child: Column(
              children: [
                const SizedBox(height: 20),
                const Icon(LucideIcons.shieldCheck, size: 56, color: AttendantTheme.primary),
                const SizedBox(height: 12),
                const Text(
                  'START YOUR SHIFT',
                  style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, letterSpacing: 1),
                ),
                const Text(
                  'Enter the gate PIN for this terminal to continue',
                  style: TextStyle(color: AttendantTheme.textMuted, fontSize: 13),
                ),
                const SizedBox(height: 20),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: BoxDecoration(
                    color: AttendantTheme.surfaceDark,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AttendantTheme.borderDark),
                  ),
                  child: Row(
                    children: [
                      const Icon(LucideIcons.building, size: 20, color: AttendantTheme.info),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('Auto-Detected Facility:', style: TextStyle(fontSize: 11, color: AttendantTheme.textMuted)),
                            Text(shiftState.assignedFacility, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const Spacer(),
                const Text('Enter 4-Digit Employee PIN:', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(
                    4,
                    (index) => Container(
                      margin: const EdgeInsets.symmetric(horizontal: 10),
                      width: 20,
                      height: 20,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: index < _pin.length ? AttendantTheme.primary : AttendantTheme.surfaceCard,
                        border: Border.all(color: AttendantTheme.primary, width: 2),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 24),
                QuickNumpad(
                  onKeyPress: _handleKeyPress,
                  onDelete: _handleDelete,
                  onSubmit: _pin.length == 4 ? _handleLogin : null,
                ),
                const Spacer(),
                const Text('Default Mock PIN: 1234', style: TextStyle(color: AttendantTheme.textDim, fontSize: 12)),
              ],
            ),
          ),
        ),
      );
    }

    // Authenticated - Shift Overview & Clock In Screen
    return Scaffold(
      appBar: AppBar(
        title: const Text('Attendant Shift Portal'),
        actions: [
          IconButton(
            icon: const Icon(LucideIcons.logOut),
            onPressed: () {
              ref.read(shiftControllerProvider.notifier).resetForLogout();
              ref.read(authControllerProvider.notifier).logout();
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Card(
              color: shiftState.isClockedIn ? AttendantTheme.surfaceDark : AttendantTheme.surfaceDark,
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            CircleAvatar(
                              backgroundColor: AttendantTheme.primary.withOpacity(0.2),
                              child: const Icon(LucideIcons.user, color: AttendantTheme.primary),
                            ),
                            const SizedBox(width: 12),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(shiftState.attendantName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                                const Text('On-Duty Gate Staff', style: TextStyle(color: AttendantTheme.textMuted, fontSize: 12)),
                              ],
                            ),
                          ],
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                          decoration: BoxDecoration(
                            color: shiftState.isClockedIn ? AttendantTheme.success.withOpacity(0.2) : AttendantTheme.warning.withOpacity(0.2),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            shiftState.isClockedIn ? 'CLOCKED IN' : 'OFF SHIFT',
                            style: TextStyle(
                              color: shiftState.isClockedIn ? AttendantTheme.success : AttendantTheme.warning,
                              fontWeight: FontWeight.bold,
                              fontSize: 12,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const Divider(height: 30, color: AttendantTheme.borderDark),
                    Row(
                      children: [
                        const Icon(LucideIcons.mapPin, size: 16, color: AttendantTheme.info),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(shiftState.assignedFacility, style: const TextStyle(fontSize: 13, color: AttendantTheme.textBright)),
                        ),
                      ],
                    ),
                    if (shiftState.isClockedIn) ...[
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          const Icon(LucideIcons.clock, size: 16, color: AttendantTheme.success),
                          const SizedBox(width: 8),
                          Text('Shift Started: ${shiftState.shiftStartTime.toString().substring(11, 16)}', style: const TextStyle(fontSize: 13)),
                          const Spacer(),
                          Text('Opening Float: \$${shiftState.openingCashFloat.toStringAsFixed(2)}', style: const TextStyle(fontWeight: FontWeight.bold, color: AttendantTheme.success)),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 20),

            if (!shiftState.isClockedIn) ...[
              AttendantButton(
                label: 'CLOCK IN & START SHIFT',
                backgroundColor: AttendantTheme.success,
                icon: LucideIcons.playCircle,
                onPressed: _showClockInModal,
              ),
              const SizedBox(height: 16),
            ] else ...[
              AttendantButton(
                label: 'END SHIFT & CLOCK OUT',
                backgroundColor: AttendantTheme.danger,
                icon: LucideIcons.stopCircle,
                onPressed: () => _showClockOutModal(context, ref, shiftState),
              ),
              const SizedBox(height: 20),
            ],

            const Text('Shift Highlights', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            GridView.count(
              crossAxisCount: 2,
              crossAxisSpacing: 12,
              mainAxisSpacing: 12,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              children: [
                _buildStatTile('Vehicles Processed', '${shiftState.vehiclesProcessedIn + shiftState.vehiclesProcessedOut}', LucideIcons.car, AttendantTheme.primary),
                _buildStatTile('Shift Cash Tally', '\$${shiftState.cashCollectedDuringShift.toStringAsFixed(2)}', LucideIcons.banknote, AttendantTheme.success),
                _buildStatTile('Walk-Ins Checked', '${shiftState.walkInsRegistered}', LucideIcons.footprints, AttendantTheme.info),
                _buildStatTile('Incidents Logged', '${shiftState.incidentsReported}', LucideIcons.alertTriangle, AttendantTheme.danger),
              ],
            ),
            const SizedBox(height: 24),

            // Phase 2 Preview Section
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(LucideIcons.sparkles, color: AttendantTheme.warning, size: 18),
                      SizedBox(width: 8),
                      Text('Phase 2 Advanced Shift Tools', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                    ],
                  ),
                  SizedBox(height: 8),
                  Text('• Biometric Face ID Shift Check-in\n• Handover Notes to Next Attendant\n• Supervisor Remote Approval', style: TextStyle(color: AttendantTheme.textMuted, fontSize: 12, height: 1.5)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStatTile(String label, String value, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AttendantTheme.surfaceDark,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AttendantTheme.borderDark),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, color: color, size: 24),
          const SizedBox(height: 10),
          Text(value, style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: color)),
          Text(label, style: const TextStyle(fontSize: 12, color: AttendantTheme.textMuted)),
        ],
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
      builder: (context) => Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).viewInsets.bottom + 24,
          top: 24,
          left: 20,
          right: 20,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Row(
              children: [
                Icon(LucideIcons.stopCircle, color: AttendantTheme.danger, size: 28),
                SizedBox(width: 12),
                Text('End Shift Closeout', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              ],
            ),
            const SizedBox(height: 16),
            Text('Opening Float: \$${shiftState.openingCashFloat.toStringAsFixed(2)}'),
            Text('Shift Cash Collected: \$${shiftState.cashCollectedDuringShift.toStringAsFixed(2)}'),
            const SizedBox(height: 12),
            const Text('Enter Total Closing Physical Cash in Drawer:', style: TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            TextField(
              controller: closingController,
              keyboardType: TextInputType.number,
              style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: AttendantTheme.primary),
              decoration: InputDecoration(
                prefixText: '\$ ',
                filled: true,
                fillColor: AttendantTheme.bgDark,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
            const SizedBox(height: 24),
            AttendantButton(
              label: 'CONFIRM CLOCK OUT',
              backgroundColor: AttendantTheme.danger,
              icon: LucideIcons.check,
              onPressed: () {
                final closing = double.tryParse(closingController.text) ?? 0.0;
                ref.read(shiftControllerProvider.notifier).clockOut(closing);
                Navigator.pop(context);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Shift ended successfully. Summary generated.')),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
