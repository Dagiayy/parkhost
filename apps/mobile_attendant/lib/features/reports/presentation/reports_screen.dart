import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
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
        title: Text(AppLocalizations.of(context)!.personalShiftReports),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Shift Summary Header Card
            Card(
              margin: EdgeInsets.zero,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(20),
                side: BorderSide(color: Theme.of(context).primaryColor, width: 2),
              ),
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(AppLocalizations.of(context)!.shiftPerformanceCloseout, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: Theme.of(context).primaryColor, fontWeight: FontWeight.bold, letterSpacing: 0.5)),
                        Container(
                          padding: EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                          decoration: BoxDecoration(
                            color: Theme.of(context).primaryColor.withOpacity(0.15),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(AppLocalizations.of(context)!.onDuty, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: Theme.of(context).primaryColor, fontWeight: FontWeight.bold)),
                        ),
                      ],
                    ),
                    SizedBox(height: 16),
                    Text(shiftState.attendantName, style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800)),
                    SizedBox(height: 4),
                    Text(shiftState.assignedFacility, style: Theme.of(context).textTheme.bodyMedium),
                    Divider(height: 32, color: Theme.of(context).dividerColor),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        _buildMiniStat(context, AppLocalizations.of(context)!.vehiclesIn, '${shiftState.vehiclesProcessedIn}', LucideIcons.arrowDownLeft, AttendantTheme.success),
                        _buildMiniStat(context, AppLocalizations.of(context)!.vehiclesOut, '${shiftState.vehiclesProcessedOut}', LucideIcons.arrowUpRight, AttendantTheme.info),
                        _buildMiniStat(context, AppLocalizations.of(context)!.walkIns, '${shiftState.walkInsRegistered}', LucideIcons.footprints, AttendantTheme.warning),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.financialShiftReconciliation, style: Theme.of(context).textTheme.titleLarge),
            SizedBox(height: 16),

            Card(
              margin: EdgeInsets.zero,
              color: Theme.of(context).scaffoldBackgroundColor,
              child: Padding(
                padding: EdgeInsets.all(20),
                child: Column(
                  children: [
                    _buildReconciliationRow(context, AppLocalizations.of(context)!.openingCashFloatRow, '\$${shiftState.openingCashFloat.toStringAsFixed(2)}'),
                    SizedBox(height: 12),
                    _buildReconciliationRow(context, AppLocalizations.of(context)!.physicalCashCollectedRow, '+\$${shiftState.cashCollectedDuringShift.toStringAsFixed(2)}', color: AttendantTheme.success),
                    SizedBox(height: 12),
                    _buildReconciliationRow(context, AppLocalizations.of(context)!.digitalAppPaymentsRow, '\$145.00', color: AttendantTheme.info),
                    Divider(height: 32, color: Theme.of(context).dividerColor),
                    _buildReconciliationRow(context, AppLocalizations.of(context)!.expectedDrawerTotalRow, '\$${(shiftState.openingCashFloat + shiftState.cashCollectedDuringShift).toStringAsFixed(2)}', isBold: true),
                  ],
                ),
              ),
            ),
            SizedBox(height: 32),

            SizedBox(
              width: double.infinity,
              height: 60,
              child: AttendantButton(
                label: AppLocalizations.of(context)!.exportPrintShiftSummary,
                backgroundColor: Theme.of(context).primaryColor,
                icon: LucideIcons.printer,
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text(AppLocalizations.of(context)!.shiftSummaryPrinted)),
                  );
                },
              ),
            ),
            SizedBox(height: 32),

            // Phase 2 Benchmarks Card
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(LucideIcons.barChart2, size: 20, color: AttendantTheme.info),
                        SizedBox(width: 12),
                        Text(AppLocalizations.of(context)!.shiftSpeedOpsLog, style: Theme.of(context).textTheme.titleMedium),
                      ],
                    ),
                    SizedBox(height: 12),
                    Text(AppLocalizations.of(context)!.averageProcessingTime, style: Theme.of(context).textTheme.bodyMedium),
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

  Widget _buildMiniStat(BuildContext context, String title, String val, IconData icon, Color color) {
    return Column(
      children: [
        Row(
          children: [
            Icon(icon, size: 16, color: color),
            SizedBox(width: 6),
            Text(val, style: Theme.of(context).textTheme.titleLarge?.copyWith(color: color, fontWeight: FontWeight.bold)),
          ],
        ),
        SizedBox(height: 4),
        Text(title, style: Theme.of(context).textTheme.bodySmall),
      ],
    );
  }

  Widget _buildReconciliationRow(BuildContext context, String label, String value, {Color? color, bool isBold = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontWeight: isBold ? FontWeight.bold : FontWeight.normal)),
        Text(
          value,
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
            fontWeight: isBold ? FontWeight.w800 : FontWeight.bold,
            color: color ?? (isBold ? Theme.of(context).textTheme.bodyLarge?.color : Theme.of(context).textTheme.bodyMedium?.color),
          ),
        ),
      ],
    );
  }
}
