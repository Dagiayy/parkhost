import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/status_badge.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/verification/application/verification_controller.dart';

class ExitScreen extends ConsumerStatefulWidget {
  const ExitScreen({super.key});

  @override
  ConsumerState<ExitScreen> createState() => _ExitScreenState();
}

class _ExitScreenState extends ConsumerState<ExitScreen> {
  final TextEditingController _searchController = TextEditingController();
  ParkedSession? _selectedSession;
  String _paymentMethod = 'Cash';

  void _selectSession(ParkedSession session) {
    setState(() {
      _selectedSession = session;
    });
  }

  void _processExit() {
    if (_selectedSession == null) return;

    final session = _selectedSession!;
    final now = DateTime.now();
    final duration = now.difference(session.entryTime);
    final hours = (duration.inMinutes / 60.0).ceil();
    final totalDue = session.isPaid ? 0.0 : (hours * session.hourlyRate);

    if (totalDue > 0 && _paymentMethod == 'Cash') {
      ref.read(shiftControllerProvider.notifier).recordCashPayment(totalDue);
    }

    ref.read(verificationControllerProvider.notifier).closeSession(session);
    ref.read(shiftControllerProvider.notifier).incrementExit();

    _showReceiptModal(session, hours, totalDue);

    setState(() {
      _selectedSession = null;
      _searchController.clear();
    });
  }

  void _showReceiptModal(ParkedSession session, int hours, double totalDue) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (context) => Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(LucideIcons.checkCircle2, size: 52, color: AttendantTheme.success),
            const SizedBox(height: 12),
            const Text('EXIT RECEIPT GENERATED', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, letterSpacing: 1)),
            const Text('Space Liberated & Session Closed', style: TextStyle(color: AttendantTheme.textMuted)),
            const SizedBox(height: 20),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AttendantTheme.bgDark,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Vehicle Plate:'),
                      Text(session.plateNumber, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Duration Parked:'),
                      Text('$hours hour(s)', style: const TextStyle(fontWeight: FontWeight.bold)),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Total Amount Paid:'),
                      Text('\$${totalDue.toStringAsFixed(2)}', style: const TextStyle(fontWeight: FontWeight.bold, color: AttendantTheme.success, fontSize: 16)),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Payment Method:'),
                      Text(_paymentMethod, style: const TextStyle(fontWeight: FontWeight.bold, color: AttendantTheme.info)),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            AttendantButton(
              label: 'CLOSE RECEIPT',
              backgroundColor: AttendantTheme.primary,
              icon: LucideIcons.check,
              onPressed: () => Navigator.pop(context),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final vState = ref.watch(verificationControllerProvider);
    final sessions = vState.activeSessions.where((s) {
      if (_searchController.text.isEmpty) return true;
      return s.plateNumber.toUpperCase().contains(_searchController.text.toUpperCase()) ||
          s.bookingCode.toUpperCase().contains(_searchController.text.toUpperCase());
    }).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Vehicle Exit & Checkout'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Search Active Session
            TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: 'Search active session by plate or code...',
                prefixIcon: const Icon(LucideIcons.search, color: AttendantTheme.textMuted),
                filled: true,
                fillColor: AttendantTheme.surfaceDark,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: const BorderSide(color: AttendantTheme.borderDark),
                ),
              ),
              onChanged: (_) => setState(() {}),
            ),
            const SizedBox(height: 20),

            const Text('Active Parked Sessions', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),

            if (sessions.isEmpty)
              Container(
                padding: const EdgeInsets.all(30),
                alignment: Alignment.center,
                child: const Text('No active parked sessions match search.', style: TextStyle(color: AttendantTheme.textMuted)),
              )
            else
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: sessions.length,
                separatorBuilder: (_, __) => const SizedBox(height: 12),
                itemBuilder: (context, index) {
                  final s = sessions[index];
                  final isSelected = _selectedSession?.sessionId == s.sessionId;
                  final duration = DateTime.now().difference(s.entryTime);
                  final hours = (duration.inMinutes / 60.0).ceil();
                  final amountDue = s.isPaid ? 0.0 : (hours * s.hourlyRate);

                  return InkWell(
                    onTap: () => _selectSession(s),
                    borderRadius: BorderRadius.circular(16),
                    child: Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: isSelected ? AttendantTheme.primary.withOpacity(0.15) : AttendantTheme.surfaceDark,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: isSelected ? AttendantTheme.primary : AttendantTheme.borderDark,
                          width: isSelected ? 2 : 1,
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(s.plateNumber, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18, letterSpacing: 1)),
                              StatusBadge(
                                label: s.category == 'reserved' ? 'RESERVED' : 'WALK-IN',
                                color: s.category == 'reserved' ? AttendantTheme.info : AttendantTheme.warning,
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text('Spot: ${s.spaceNumber} | ${s.vehicleType}', style: const TextStyle(color: AttendantTheme.textMuted, fontSize: 13)),
                              Text('Parked: ${duration.inMinutes} mins', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                            ],
                          ),
                          const Divider(height: 16, color: AttendantTheme.borderDark),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                s.isPaid ? 'PAID IN APP' : 'DUE ON EXIT',
                                style: TextStyle(
                                  color: s.isPaid ? AttendantTheme.success : AttendantTheme.warning,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 12,
                                ),
                              ),
                              Text(
                                '\$${amountDue.toStringAsFixed(2)}',
                                style: TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 18,
                                  color: s.isPaid ? AttendantTheme.success : AttendantTheme.warning,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),

            const SizedBox(height: 24),
            if (_selectedSession != null) ...[
              const Text('Confirm Payment & Exit', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
              const SizedBox(height: 12),
              Row(
                children: ['Cash', 'Mobile Money', 'POS Card'].map((method) {
                  final isSel = _paymentMethod == method;
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: ChoiceChip(
                        label: Text(method, style: const TextStyle(fontSize: 12)),
                        selected: isSel,
                        selectedColor: AttendantTheme.primary,
                        backgroundColor: AttendantTheme.surfaceDark,
                        onSelected: (_) => setState(() => _paymentMethod = method),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 16),
              AttendantButton(
                label: 'CLOSE SESSION & LIBERATE SPOT',
                backgroundColor: AttendantTheme.success,
                icon: LucideIcons.logOut,
                onPressed: _processExit,
              ),
            ],

            const SizedBox(height: 24),
            // Phase 2 Manager Escalation Modal Trigger
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: AttendantTheme.warning,
                side: const BorderSide(color: AttendantTheme.warning),
              ),
              icon: const Icon(LucideIcons.shieldAlert),
              label: const Text('Lost Ticket / Escalate Fee Dispute to Manager'),
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Dispute escalated to Parking Lot Manager for override.')),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
