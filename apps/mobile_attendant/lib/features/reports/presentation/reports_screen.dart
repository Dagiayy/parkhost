import 'package:flutter/material.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/shimmer_skeleton.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/reports/data/reports_api.dart';
import 'package:park_spot_attendant/features/reports/data/shift_report_model.dart';

/// GET /reports/shift - a real, purpose-built, no-permission-gate endpoint (it's the
/// attendant's own operational day, not a "financial report" in the platform sense).
/// Replaces the old mock's fake opening-cash-float / "$145.00 digital payments" literal.
class ReportsScreen extends ConsumerStatefulWidget {
  const ReportsScreen({super.key});

  @override
  ConsumerState<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends ConsumerState<ReportsScreen> {
  DateTime _date = DateTime.now();
  ShiftReport? _report;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final report = await ref.read(reportsApiProvider).getMyShiftReport(date: _date);
      if (mounted) setState(() => _report = report);
    } catch (err) {
      if (mounted) setState(() => _error = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(context: context, initialDate: _date, firstDate: DateTime(2024), lastDate: DateTime.now());
    if (picked != null) {
      setState(() => _date = picked);
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final facility = ref.watch(shiftControllerProvider).selectedFacility;

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.personalShiftReports),
        actions: [IconButton(icon: Icon(LucideIcons.calendar), onPressed: _pickDate)],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (_loading)
                const Column(children: [AttendantCardSkeleton(height: 160), SizedBox(height: 16), AttendantCardSkeleton(height: 120)])
              else if (_error != null)
                Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error))
              else if (_report != null) ...[
                Card(
                  margin: EdgeInsets.zero,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20), side: BorderSide(color: Theme.of(context).primaryColor, width: 2)),
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(_report!.attendantName, style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800)),
                        SizedBox(height: 4),
                        Text('${facility?.name ?? ''} · ${_report!.date}', style: Theme.of(context).textTheme.bodyMedium),
                        Divider(height: 32, color: Theme.of(context).dividerColor),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            _buildMiniStat(AppLocalizations.of(context)!.vehiclesIn, '${_report!.entries}', LucideIcons.arrowDownLeft, AttendantTheme.success),
                            _buildMiniStat(AppLocalizations.of(context)!.vehiclesOut, '${_report!.exits}', LucideIcons.arrowUpRight, AttendantTheme.info),
                            _buildMiniStat(AppLocalizations.of(context)!.incidentsLogged, '${_report!.incidentsReported}', LucideIcons.alertTriangle, Theme.of(context).colorScheme.error),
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
                        _buildReconciliationRow(AppLocalizations.of(context)!.physicalCashCollectedRow, '${_report!.cashCollected.toStringAsFixed(2)} ETB', color: AttendantTheme.success),
                        SizedBox(height: 12),
                        _buildReconciliationRow(AppLocalizations.of(context)!.cashTransactionCountRow, '${_report!.cashTransactionCount}'),
                      ],
                    ),
                  ),
                ),
              ],
              SizedBox(height: 40),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMiniStat(String title, String val, IconData icon, Color color) {
    return Column(
      children: [
        Row(children: [Icon(icon, size: 16, color: color), SizedBox(width: 6), Text(val, style: Theme.of(context).textTheme.titleLarge?.copyWith(color: color, fontWeight: FontWeight.bold))]),
        SizedBox(height: 4),
        Text(title, style: Theme.of(context).textTheme.bodySmall),
      ],
    );
  }

  Widget _buildReconciliationRow(String label, String value, {Color? color}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: Theme.of(context).textTheme.bodyMedium),
        Text(value, style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold, color: color)),
      ],
    );
  }
}
