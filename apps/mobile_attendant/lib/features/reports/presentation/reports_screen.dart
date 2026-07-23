import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';

class ReportsScreen extends ConsumerWidget {
  const ReportsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final shiftState = ref.watch(shiftControllerProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Personal Shift Reports'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Shift Summary Header Card
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AttendantTheme.primary),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('SHIFT PERFORMANCE CLOSEOUT', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: AttendantTheme.primary)),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: AttendantTheme.primary.withOpacity(0.2),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: const Text('ON DUTY', style: TextStyle(color: AttendantTheme.primary, fontWeight: FontWeight.bold, fontSize: 10)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(shiftState.attendantName, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                  Text(shiftState.assignedFacility, style: const TextStyle(color: AttendantTheme.textMuted, fontSize: 12)),
                  const Divider(height: 24, color: AttendantTheme.borderDark),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      _buildMiniStat('Vehicles In', '${shiftState.vehiclesProcessedIn}', LucideIcons.arrowDownLeft, AttendantTheme.success),
                      _buildMiniStat('Vehicles Out', '${shiftState.vehiclesProcessedOut}', LucideIcons.arrowUpRight, AttendantTheme.info),
                      _buildMiniStat('Walk-Ins', '${shiftState.walkInsRegistered}', LucideIcons.footprints, AttendantTheme.warning),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            const Text('Financial Shift Reconciliation', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),

            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AttendantTheme.bgDark,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: Column(
                children: [
                  _buildReconciliationRow('Opening Cash Float:', '\$${shiftState.openingCashFloat.toStringAsFixed(2)}'),
                  const SizedBox(height: 10),
                  _buildReconciliationRow('Physical Cash Collected:', '+\$${shiftState.cashCollectedDuringShift.toStringAsFixed(2)}', color: AttendantTheme.success),
                  const SizedBox(height: 10),
                  _buildReconciliationRow('Digital App Payments:', '\$145.00', color: AttendantTheme.info),
                  const Divider(height: 24, color: AttendantTheme.borderDark),
                  _buildReconciliationRow('Expected Drawer Total:', '\$${(shiftState.openingCashFloat + shiftState.cashCollectedDuringShift).toStringAsFixed(2)}', isBold: true),
                ],
              ),
            ),
            const SizedBox(height: 24),

            AttendantButton(
              label: 'EXPORT / PRINT SHIFT SUMMARY',
              backgroundColor: AttendantTheme.primary,
              icon: LucideIcons.printer,
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Shift summary PDF generated and sent to printer.')),
                );
              },
            ),
            const SizedBox(height: 20),

            // Phase 2 Benchmarks Card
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
                      Icon(LucideIcons.award, color: AttendantTheme.warning, size: 18),
                      SizedBox(width: 8),
                      Text('Phase 2 Benchmarks', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                    ],
                  ),
                  SizedBox(height: 8),
                  Text('Average processing time: 42s per vehicle (18% faster than team benchmark)', style: TextStyle(color: AttendantTheme.textMuted, fontSize: 12)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMiniStat(String title, String val, IconData icon, Color color) {
    return Column(
      children: [
        Row(
          children: [
            Icon(icon, size: 14, color: color),
            const SizedBox(width: 4),
            Text(val, style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: color)),
          ],
        ),
        const SizedBox(height: 2),
        Text(title, style: const TextStyle(fontSize: 11, color: AttendantTheme.textMuted)),
      ],
    );
  }

  Widget _buildReconciliationRow(String label, String value, {Color? color, bool isBold = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: TextStyle(color: isBold ? AttendantTheme.textBright : AttendantTheme.textMuted, fontWeight: isBold ? FontWeight.bold : FontWeight.normal)),
        Text(
          value,
          style: TextStyle(
            fontSize: isBold ? 16 : 14,
            fontWeight: isBold ? FontWeight.w800 : FontWeight.bold,
            color: color ?? AttendantTheme.textBright,
          ),
        ),
      ],
    );
  }
}
