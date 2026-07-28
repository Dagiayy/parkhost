import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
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
      backgroundColor: Colors.transparent,
      builder: (context) => Container(
        decoration: BoxDecoration(
          color: Theme.of(context).bottomSheetTheme.backgroundColor,
          borderRadius: Theme.of(context).bottomSheetTheme.shape != null
              ? (Theme.of(context).bottomSheetTheme.shape as RoundedRectangleBorder).borderRadius
              : const BorderRadius.vertical(top: Radius.circular(26)),
        ),
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(LucideIcons.checkCircle2, size: 52, color: AttendantTheme.success),
            SizedBox(height: 16),
            Text(AppLocalizations.of(context)!.exitReceiptGenerated, style: Theme.of(context).textTheme.titleLarge),
            SizedBox(height: 4),
            Text(AppLocalizations.of(context)!.spaceLiberatedSessionClosed, style: Theme.of(context).textTheme.bodyMedium),
            SizedBox(height: 32),
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(AppLocalizations.of(context)!.vehiclePlate, style: Theme.of(context).textTheme.bodyMedium),
                        Text(session.plateNumber, style: Theme.of(context).textTheme.titleMedium),
                      ],
                    ),
                    SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(AppLocalizations.of(context)!.durationParked, style: Theme.of(context).textTheme.bodyMedium),
                        Text(AppLocalizations.of(context)!.hoursParked(hours), style: Theme.of(context).textTheme.titleMedium),
                      ],
                    ),
                    SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(AppLocalizations.of(context)!.totalAmountPaid, style: Theme.of(context).textTheme.bodyMedium),
                        Text('\$${totalDue.toStringAsFixed(2)}', style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AttendantTheme.success)),
                      ],
                    ),
                    SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(AppLocalizations.of(context)!.paymentMethod, style: Theme.of(context).textTheme.bodyMedium),
                        Text(_paymentMethod, style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AttendantTheme.info)),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: 32),
            SizedBox(
              width: double.infinity,
              child: AttendantButton(
                label: AppLocalizations.of(context)!.closeReceipt,
                backgroundColor: Theme.of(context).primaryColor,
                icon: LucideIcons.check,
                onPressed: () => Navigator.pop(context),
              ),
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
        title: Text(AppLocalizations.of(context)!.vehicleExitCheckout),
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Search Active Session
            TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context)!.searchActiveSessionHint,
                prefixIcon: Icon(LucideIcons.search, color: Theme.of(context).textTheme.bodyMedium?.color),
                filled: true,
                fillColor: Theme.of(context).cardColor,
                contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide(color: Theme.of(context).dividerColor),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide(color: Theme.of(context).dividerColor),
                ),
              ),
              onChanged: (_) => setState(() {}),
            ),
            SizedBox(height: 32),

            Text(AppLocalizations.of(context)!.activeParkedSessions, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 16),

            if (sessions.isEmpty)
              Padding(
                padding: EdgeInsets.all(32),
                child: Center(
                  child: Text(AppLocalizations.of(context)!.noActiveSessionsMatch, style: Theme.of(context).textTheme.bodyMedium),
                ),
              )
            else
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: sessions.length,
                separatorBuilder: (_, __) => SizedBox(height: 12),
                itemBuilder: (context, index) {
                  final s = sessions[index];
                  final isSelected = _selectedSession?.sessionId == s.sessionId;
                  final duration = DateTime.now().difference(s.entryTime);
                  final hours = (duration.inMinutes / 60.0).ceil();
                  final amountDue = s.isPaid ? 0.0 : (hours * s.hourlyRate);

                  return Card(
                    margin: EdgeInsets.zero,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                      side: BorderSide(
                        color: isSelected ? Theme.of(context).primaryColor : Theme.of(context).dividerColor,
                        width: isSelected ? 2 : 1,
                      ),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      onTap: () => _selectSession(s),
                      child: Container(
                        padding: EdgeInsets.all(20),
                        color: isSelected ? Theme.of(context).primaryColor.withOpacity(0.05) : null,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(s.plateNumber, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800, letterSpacing: 1)),
                                StatusBadge(
                                  label: s.category == 'reserved' ? 'RESERVED' : 'WALK-IN',
                                  color: s.category == 'reserved' ? AttendantTheme.info : AttendantTheme.warning,
                                ),
                              ],
                            ),
                            SizedBox(height: 12),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(AppLocalizations.of(context)!.spotAndType(s.spaceNumber, s.vehicleType), style: Theme.of(context).textTheme.bodyMedium),
                                Text(AppLocalizations.of(context)!.parkedMins(duration.inMinutes), style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w700)),
                              ],
                            ),
                            Divider(height: 32, color: Theme.of(context).dividerColor),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  s.isPaid ? AppLocalizations.of(context)!.paidInApp : AppLocalizations.of(context)!.dueOnExit,
                                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                                    color: s.isPaid ? AttendantTheme.success : AttendantTheme.warning,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                                Text(
                                  '\$${amountDue.toStringAsFixed(2)}',
                                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                    fontWeight: FontWeight.w800,
                                    color: s.isPaid ? AttendantTheme.success : AttendantTheme.warning,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),

            SizedBox(height: 32),
            if (_selectedSession != null) ...[
              Text(AppLocalizations.of(context)!.confirmPaymentExit, style: Theme.of(context).textTheme.titleMedium),
              SizedBox(height: 16),
              Row(
                children: ['Cash', 'Mobile Money', 'POS Card'].map((method) {
                  final isSel = _paymentMethod == method;
                  return Expanded(
                    child: Padding(
                      padding: EdgeInsets.symmetric(horizontal: 4),
                      child: ChoiceChip(
                        label: Center(child: Text(method, style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: isSel ? (Theme.of(context).brightness == Brightness.dark ? Colors.black : Colors.white) : Theme.of(context).textTheme.bodyMedium?.color,
                          fontWeight: isSel ? FontWeight.w700 : FontWeight.w500,
                        ))),
                        selected: isSel,
                        selectedColor: Theme.of(context).primaryColor,
                        backgroundColor: Theme.of(context).cardColor,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                          side: BorderSide(color: isSel ? Colors.transparent : Theme.of(context).dividerColor, width: 0.8),
                        ),
                        onSelected: (_) => setState(() => _paymentMethod = method),
                      ),
                    ),
                  );
                }).toList(),
              ),
              SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                height: 60,
                child: AttendantButton(
                  label: AppLocalizations.of(context)!.closeSessionLiberateSpot,
                  backgroundColor: AttendantTheme.success,
                  icon: LucideIcons.logOut,
                  onPressed: _processExit,
                ),
              ),
            ],

            SizedBox(height: 32),
            // Phase 2 Manager Escalation Modal Trigger
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: AttendantTheme.warning,
                  side: BorderSide(color: AttendantTheme.warning, width: 1.5),
                  padding: EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                ),
                icon: Icon(LucideIcons.shieldAlert),
                label: Text(AppLocalizations.of(context)!.lostTicketEscalate, style: TextStyle(fontWeight: FontWeight.w700)),
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text(AppLocalizations.of(context)!.disputeEscalated)),
                  );
                },
              ),
            ),
            SizedBox(height: 40),
          ],
        ),
      ),
    );
  }
}
