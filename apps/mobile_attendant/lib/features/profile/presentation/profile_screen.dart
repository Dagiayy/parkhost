import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/status_badge.dart';
import 'package:park_spot_attendant/features/auth/application/auth_controller.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  bool _hapticFeedback = true;
  bool _scanBeepSound = true;
  bool _highContrastOutdoor = true;
  final String _selectedPrinter = 'Bluetooth POS-58 (Connected)';

  @override
  Widget build(BuildContext context) {
    final shiftState = ref.watch(shiftControllerProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Attendant Profile & Settings'),
        actions: [
          IconButton(
            icon: const Icon(LucideIcons.logOut, color: AttendantTheme.danger),
            onPressed: () {
              ref.read(shiftControllerProvider.notifier).resetForLogout();
              ref.read(authControllerProvider.notifier).logout();
              Navigator.popUntil(context, (route) => route.isFirst);
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Profile Card Header
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      CircleAvatar(
                        radius: 32,
                        backgroundColor: AttendantTheme.primary.withOpacity(0.2),
                        child: const Icon(LucideIcons.userCheck, color: AttendantTheme.primary, size: 32),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(shiftState.attendantName, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                            const SizedBox(height: 2),
                            Text('Employee ID: ${shiftState.employeeCode}', style: const TextStyle(color: AttendantTheme.textMuted, fontSize: 13)),
                            const SizedBox(height: 6),
                            StatusBadge(
                              label: shiftState.isClockedIn ? 'ACTIVE ON SHIFT' : 'OFF DUTY',
                              color: shiftState.isClockedIn ? AttendantTheme.success : AttendantTheme.warning,
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const Divider(height: 24, color: AttendantTheme.borderDark),
                  Row(
                    children: [
                      const Icon(LucideIcons.building, size: 16, color: AttendantTheme.info),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(shiftState.assignedFacility, style: const TextStyle(fontSize: 12, color: AttendantTheme.textBright)),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Performance Badges & Stats Row
            const Text('Performance Benchmarks', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),
            Row(
              children: [
                _buildStatBadge('99.4%', 'Scan Accuracy', LucideIcons.checkCheck, AttendantTheme.success),
                const SizedBox(width: 10),
                _buildStatBadge('142', 'Shifts Worked', LucideIcons.calendar, AttendantTheme.primary),
                const SizedBox(width: 10),
                _buildStatBadge('0', 'Safety Escalations', LucideIcons.shieldCheck, AttendantTheme.info),
              ],
            ),
            const SizedBox(height: 24),

            // Operational Preferences
            const Text('Gate Operational Settings', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),
            Container(
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: Column(
                children: [
                  SwitchListTile(
                    secondary: const Icon(LucideIcons.sun, color: AttendantTheme.warning),
                    title: const Text('High Contrast Sunlight Mode', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                    subtitle: const Text('Enhance screen contrast for bright outdoor usage', style: TextStyle(color: AttendantTheme.textMuted, fontSize: 11)),
                    value: _highContrastOutdoor,
                    activeColor: AttendantTheme.warning,
                    onChanged: (val) => setState(() => _highContrastOutdoor = val),
                  ),
                  const Divider(height: 1, color: AttendantTheme.borderDark),
                  SwitchListTile(
                    secondary: const Icon(LucideIcons.vibrate, color: AttendantTheme.primary),
                    title: const Text('Haptic Vibration Feedback', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                    subtitle: const Text('Vibrate on successful QR scan and vehicle check-in', style: TextStyle(color: AttendantTheme.textMuted, fontSize: 11)),
                    value: _hapticFeedback,
                    activeColor: AttendantTheme.primary,
                    onChanged: (val) => setState(() => _hapticFeedback = val),
                  ),
                  const Divider(height: 1, color: AttendantTheme.borderDark),
                  SwitchListTile(
                    secondary: const Icon(LucideIcons.volume2, color: AttendantTheme.success),
                    title: const Text('Audio Scan Beep', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                    subtitle: const Text('Play confirmation tone on ticket validation', style: TextStyle(color: AttendantTheme.textMuted, fontSize: 11)),
                    value: _scanBeepSound,
                    activeColor: AttendantTheme.success,
                    onChanged: (val) => setState(() => _scanBeepSound = val),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Bluetooth Hardware Setup
            const Text('Hardware & POS Printer', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: Row(
                children: [
                  const Icon(LucideIcons.printer, color: AttendantTheme.info, size: 24),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Active Mobile Printer', style: TextStyle(fontSize: 11, color: AttendantTheme.textMuted)),
                        Text(_selectedPrinter, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(LucideIcons.refreshCw, size: 18, color: AttendantTheme.primary),
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Scanning for paired Bluetooth printers...')),
                      );
                    },
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Emergency & Direct Contact
            const Text('Supervisor & Support Actions', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: AttendantTheme.info,
                side: const BorderSide(color: AttendantTheme.info),
                minimumSize: const Size(double.infinity, 50),
              ),
              icon: const Icon(LucideIcons.phoneCall),
              label: const Text('CALL LOT MANAGER DIRECTLY (+1 800 555-PARK)', style: TextStyle(fontWeight: FontWeight.bold)),
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Initiating direct call to Lot Supervisor...')),
                );
              },
            ),
            const SizedBox(height: 12),
            AttendantButton(
              label: 'LOGOUT OF GATE APP',
              backgroundColor: AttendantTheme.danger,
              icon: LucideIcons.logOut,
              onPressed: () {
                ref.read(shiftControllerProvider.notifier).resetForLogout();
                ref.read(authControllerProvider.notifier).logout();
                Navigator.popUntil(context, (route) => route.isFirst);
              },
            ),
            const SizedBox(height: 20),
            const Center(
              child: Text(
                'ParkSpot Attendant v1.0.0+1 • Build 2026.07',
                style: TextStyle(color: AttendantTheme.textDim, fontSize: 11),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStatBadge(String val, String label, IconData icon, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: AttendantTheme.surfaceDark,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AttendantTheme.borderDark),
        ),
        child: Column(
          children: [
            Icon(icon, color: color, size: 20),
            const SizedBox(height: 6),
            Text(val, style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: color)),
            const SizedBox(height: 2),
            Text(label, textAlign: TextAlign.center, style: const TextStyle(fontSize: 10, color: AttendantTheme.textMuted)),
          ],
        ),
      ),
    );
  }
}
