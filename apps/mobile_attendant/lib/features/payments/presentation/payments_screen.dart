import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/status_badge.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';

class PaymentsScreen extends ConsumerStatefulWidget {
  const PaymentsScreen({super.key});

  @override
  ConsumerState<PaymentsScreen> createState() => _PaymentsScreenState();
}

class _PaymentsScreenState extends ConsumerState<PaymentsScreen> {
  final List<Map<String, dynamic>> _paymentLogs = [
    {'id': 'TX-9901', 'type': 'Cash', 'amount': 15.0, 'status': 'paid', 'time': '10:14 AM', 'plate': 'KBC-492A'},
    {'id': 'TX-9902', 'type': 'Mobile Money', 'amount': 10.0, 'status': 'paid', 'time': '10:30 AM', 'plate': 'WALK-8812'},
    {'id': 'TX-9903', 'type': 'POS Card', 'amount': 25.0, 'status': 'failed', 'time': '11:05 AM', 'plate': 'LUX-9090'},
    {'id': 'TX-9904', 'type': 'Cash', 'amount': 12.0, 'status': 'paid', 'time': '11:42 AM', 'plate': 'KCD-1122'},
  ];

  void _retryPayment(int index) {
    setState(() {
      _paymentLogs[index]['status'] = 'paid';
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(AppLocalizations.of(context)!.paymentRetriedSuccess)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final shiftState = ref.watch(shiftControllerProvider);
    final drawerTarget = shiftState.openingCashFloat + shiftState.cashCollectedDuringShift;

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.paymentRecordingCashTally),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Shift Cash Drawer Tally Card
            Card(
              margin: EdgeInsets.zero,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(20),
                side: BorderSide(color: AttendantTheme.success, width: 2),
              ),
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(AppLocalizations.of(context)!.runningCashDrawerTally, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: AttendantTheme.success, fontWeight: FontWeight.bold, letterSpacing: 0.5)),
                        Icon(LucideIcons.banknote, color: AttendantTheme.success, size: 24),
                      ],
                    ),
                    SizedBox(height: 16),
                    Text('\$${drawerTarget.toStringAsFixed(2)}', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800)),
                    SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('Opening Float: \$${shiftState.openingCashFloat.toStringAsFixed(2)}', style: Theme.of(context).textTheme.bodySmall),
                        Text(AppLocalizations.of(context)!.shiftCashPlus(shiftState.cashCollectedDuringShift.toStringAsFixed(2)), style: Theme.of(context).textTheme.bodySmall?.copyWith(color: AttendantTheme.success, fontWeight: FontWeight.bold)),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.shiftPaymentLogs, style: Theme.of(context).textTheme.titleLarge),
            SizedBox(height: 16),

            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: _paymentLogs.length,
              separatorBuilder: (_, __) => SizedBox(height: 12),
              itemBuilder: (context, index) {
                final log = _paymentLogs[index];
                final isPaid = log['status'] == 'paid';
                final isFailed = log['status'] == 'failed';

                return Card(
                  margin: EdgeInsets.zero,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                    side: BorderSide(color: isFailed ? Theme.of(context).colorScheme.error : Theme.of(context).dividerColor),
                  ),
                  child: Padding(
                    padding: EdgeInsets.all(20),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 24,
                          backgroundColor: (isPaid ? AttendantTheme.success : Theme.of(context).colorScheme.error).withOpacity(0.15),
                          child: Icon(
                            log['type'] == 'Cash'
                                ? LucideIcons.banknote
                                : log['type'] == 'Mobile Money'
                                    ? LucideIcons.smartphone
                                    : LucideIcons.creditCard,
                            color: isPaid ? AttendantTheme.success : Theme.of(context).colorScheme.error,
                            size: 24,
                          ),
                        ),
                        SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${log['type']} • ${log['plate']}', style: Theme.of(context).textTheme.titleMedium),
                              SizedBox(height: 4),
                              Text('${log['id']} • ${log['time']}', style: Theme.of(context).textTheme.bodySmall),
                            ],
                          ),
                        ),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text('\$${(log['amount'] as double).toStringAsFixed(2)}', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
                            SizedBox(height: 4),
                            if (isFailed)
                              TextButton.icon(
                                style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: Size.zero, tapTargetSize: MaterialTapTargetSize.shrinkWrap),
                                icon: Icon(LucideIcons.refreshCw, size: 14, color: Theme.of(context).colorScheme.error),
                                label: Text(AppLocalizations.of(context)!.retry, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: Theme.of(context).colorScheme.error, fontWeight: FontWeight.bold)),
                                onPressed: () => _retryPayment(index),
                              )
                            else
                              StatusBadge(label: AppLocalizations.of(context)!.paid, color: AttendantTheme.success),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),

            SizedBox(height: 32),
            // Phase 2 Tag
            Card(
              margin: EdgeInsets.zero,
              color: AttendantTheme.info.withOpacity(0.05),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
                side: BorderSide(color: AttendantTheme.info.withOpacity(0.5)),
              ),
              child: Padding(
                padding: EdgeInsets.all(20),
                child: Row(
                  children: [
                    Icon(LucideIcons.bluetooth, color: AttendantTheme.info, size: 24),
                    SizedBox(width: 16),
                    Expanded(
                      child: Text(
                        AppLocalizations.of(context)!.phase2BluetoothHardware,
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ),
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
}
