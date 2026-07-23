import 'package:flutter/material.dart';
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
      const SnackBar(content: Text('Payment retried successfully! Status updated to PAID.')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final shiftState = ref.watch(shiftControllerProvider);
    final drawerTarget = shiftState.openingCashFloat + shiftState.cashCollectedDuringShift;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Payment Recording & Cash Tally'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Shift Cash Drawer Tally Card
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AttendantTheme.success, width: 2),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('RUNNING CASH DRAWER TALLY', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AttendantTheme.success)),
                      Icon(LucideIcons.banknote, color: AttendantTheme.success, size: 20),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text('\$${drawerTarget.toStringAsFixed(2)}', style: const TextStyle(fontSize: 32, fontWeight: FontWeight.w800, color: AttendantTheme.textBright)),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Opening Float: \$${shiftState.openingCashFloat.toStringAsFixed(2)}', style: const TextStyle(fontSize: 12, color: AttendantTheme.textMuted)),
                      Text('Shift Cash: +\$${shiftState.cashCollectedDuringShift.toStringAsFixed(2)}', style: const TextStyle(fontSize: 12, color: AttendantTheme.success, fontWeight: FontWeight.bold)),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            const Text('Shift Payment Logs', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),

            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: _paymentLogs.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (context, index) {
                final log = _paymentLogs[index];
                final isPaid = log['status'] == 'paid';
                final isFailed = log['status'] == 'failed';

                return Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: AttendantTheme.surfaceDark,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: isFailed ? AttendantTheme.danger : AttendantTheme.borderDark),
                  ),
                  child: Row(
                    children: [
                      CircleAvatar(
                        backgroundColor: (isPaid ? AttendantTheme.success : AttendantTheme.danger).withOpacity(0.2),
                        child: Icon(
                          log['type'] == 'Cash'
                              ? LucideIcons.banknote
                              : log['type'] == 'Mobile Money'
                                  ? LucideIcons.smartphone
                                  : LucideIcons.creditCard,
                          color: isPaid ? AttendantTheme.success : AttendantTheme.danger,
                          size: 20,
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('${log['type']} • ${log['plate']}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                            Text('${log['id']} • ${log['time']}', style: const TextStyle(color: AttendantTheme.textMuted, fontSize: 12)),
                          ],
                        ),
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text('\$${(log['amount'] as double).toStringAsFixed(2)}', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                          if (isFailed)
                            TextButton.icon(
                              style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: Size.zero),
                              icon: const Icon(LucideIcons.refreshCw, size: 12, color: AttendantTheme.danger),
                              label: const Text('RETRY', style: TextStyle(color: AttendantTheme.danger, fontSize: 11, fontWeight: FontWeight.bold)),
                              onPressed: () => _retryPayment(index),
                            )
                          else
                            const StatusBadge(label: 'PAID', color: AttendantTheme.success),
                        ],
                      ),
                    ],
                  ),
                );
              },
            ),

            const SizedBox(height: 24),
            // Phase 2 Tag
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: const Row(
                children: [
                  Icon(LucideIcons.bluetooth, color: AttendantTheme.info, size: 20),
                  SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      'Phase 2: Bluetooth Wireless POS Hardware auto-reconciliation enabled.',
                      style: TextStyle(fontSize: 12, color: AttendantTheme.textMuted),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
