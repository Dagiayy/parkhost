import 'package:flutter/material.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/shimmer_skeleton.dart';
import 'package:park_spot_attendant/core/widgets/status_badge.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/payments/data/payment_models.dart';
import 'package:park_spot_attendant/features/payments/data/payments_api.dart';
import 'package:park_spot_attendant/features/sessions/data/session_models.dart';
import 'package:park_spot_attendant/features/sessions/data/sessions_api.dart';

/// Real POST /payments/cash (standalone cash recording, distinct from the paymentMethod
/// passed at checkout - for a mid-stay cash collection against an already-open session)
/// and GET /facilities/:id/payments for today's ledger. The old mock's cash-drawer
/// tally against a fake "opening float" is gone - no Shift model backs that concept.
class PaymentsScreen extends ConsumerStatefulWidget {
  const PaymentsScreen({super.key});

  @override
  ConsumerState<PaymentsScreen> createState() => _PaymentsScreenState();
}

class _PaymentsScreenState extends ConsumerState<PaymentsScreen> {
  List<AttendantPayment> _payments = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) {
      if (mounted) {
        setState(() {
          _payments = [];
          _loading = false;
        });
      }
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final payments = await ref.read(paymentsApiProvider).listFacilityPayments(facilityId);
      final today = DateTime.now();
      if (mounted) {
        setState(() {
          _payments = payments.where((p) => p.createdAt.year == today.year && p.createdAt.month == today.month && p.createdAt.day == today.day).toList()
            ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
        });
      }
    } catch (err) {
      if (mounted) setState(() => _error = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final totalCash = _payments.where((p) => p.method == 'CASH' && p.status == 'SUCCESSFUL').fold<double>(0, (sum, p) => sum + p.amount);

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.paymentRecordingCashTally),
        actions: [IconButton(icon: Icon(LucideIcons.refreshCw), onPressed: _load)],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openRecordPaymentSheet(context),
        icon: Icon(LucideIcons.plus),
        label: Text(AppLocalizations.of(context)!.recordCashPayment),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Card(
                margin: EdgeInsets.zero,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20), side: BorderSide(color: AttendantTheme.success, width: 2)),
                child: Padding(
                  padding: EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(AppLocalizations.of(context)!.cashCollectedToday, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: AttendantTheme.success, fontWeight: FontWeight.bold)),
                          Icon(LucideIcons.banknote, color: AttendantTheme.success, size: 24),
                        ],
                      ),
                      SizedBox(height: 16),
                      Text('${totalCash.toStringAsFixed(2)} ETB', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800)),
                    ],
                  ),
                ),
              ),
              SizedBox(height: 32),
              Text(AppLocalizations.of(context)!.shiftPaymentLogs, style: Theme.of(context).textTheme.titleLarge),
              SizedBox(height: 16),
              if (_loading)
                const AttendantListSkeleton(count: 3)
              else if (_error != null)
                Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error))
              else if (_payments.isEmpty)
                Padding(padding: EdgeInsets.all(24), child: Center(child: Text(AppLocalizations.of(context)!.noPaymentsToday, style: Theme.of(context).textTheme.bodyMedium)))
              else
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: _payments.length,
                  separatorBuilder: (_, __) => SizedBox(height: 12),
                  itemBuilder: (context, index) {
                    final p = _payments[index];
                    final isSuccess = p.status == 'SUCCESSFUL';
                    return Card(
                      margin: EdgeInsets.zero,
                      child: Padding(
                        padding: EdgeInsets.all(20),
                        child: Row(
                          children: [
                            CircleAvatar(
                              radius: 24,
                              backgroundColor: (isSuccess ? AttendantTheme.success : Theme.of(context).colorScheme.error).withOpacity(0.15),
                              child: Icon(
                                p.method == 'CASH' ? LucideIcons.banknote : (p.method == 'MOBILE_MONEY' ? LucideIcons.smartphone : LucideIcons.landmark),
                                color: isSuccess ? AttendantTheme.success : Theme.of(context).colorScheme.error,
                                size: 24,
                              ),
                            ),
                            SizedBox(width: 16),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text('${p.method} • ${p.plateNumber ?? p.bookingNumber ?? ''}', style: Theme.of(context).textTheme.titleMedium),
                                  SizedBox(height: 4),
                                  Text(p.createdAt.toString().substring(11, 16), style: Theme.of(context).textTheme.bodySmall),
                                ],
                              ),
                            ),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: [
                                Text('${p.amount.toStringAsFixed(2)} ETB', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
                                SizedBox(height: 4),
                                StatusBadge(label: p.status, color: isSuccess ? AttendantTheme.success : Theme.of(context).colorScheme.error),
                              ],
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              SizedBox(height: 80),
            ],
          ),
        ),
      ),
    );
  }

  void _openRecordPaymentSheet(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _RecordPaymentSheet(onRecorded: _load),
    );
  }
}

class _RecordPaymentSheet extends ConsumerStatefulWidget {
  const _RecordPaymentSheet({required this.onRecorded});
  final VoidCallback onRecorded;

  @override
  ConsumerState<_RecordPaymentSheet> createState() => _RecordPaymentSheetState();
}

class _RecordPaymentSheetState extends ConsumerState<_RecordPaymentSheet> {
  List<ParkingSession> _activeSessions = [];
  ParkingSession? _selectedSession;
  final _amountController = TextEditingController();
  bool _loadingSessions = true;
  bool _submitting = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadSessions();
  }

  Future<void> _loadSessions() async {
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) return;
    try {
      final sessions = await ref.read(sessionsApiProvider).listFacilitySessions(facilityId);
      if (mounted) setState(() => _activeSessions = sessions.where((s) => s.status == 'ACTIVE').toList());
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loadingSessions = false);
    }
  }

  Future<void> _submit() async {
    final amount = double.tryParse(_amountController.text.trim());
    if (_selectedSession == null || amount == null || amount <= 0) {
      setState(() => _error = AppLocalizations.of(context)!.selectSessionAndAmount);
      return;
    }
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      await ref.read(paymentsApiProvider).recordCashPayment(sessionId: _selectedSession!.id, amount: amount);
      if (!mounted) return;
      Navigator.pop(context);
      widget.onRecorded();
    } catch (err) {
      setState(() {
        _submitting = false;
        _error = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Theme.of(context).bottomSheetTheme.backgroundColor,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(26)),
      ),
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom + 32, top: 32, left: 24, right: 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(AppLocalizations.of(context)!.recordCashPayment, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
          SizedBox(height: 20),
          if (_loadingSessions)
            const Center(child: CircularProgressIndicator())
          else if (_activeSessions.isEmpty)
            Text(AppLocalizations.of(context)!.noActiveSessionsMatch)
          else
            DropdownButtonFormField<ParkingSession>(
              value: _selectedSession,
              isExpanded: true,
              decoration: InputDecoration(border: OutlineInputBorder(borderRadius: BorderRadius.circular(16))),
              items: _activeSessions.map((s) => DropdownMenuItem(value: s, child: Text(s.plateNumber))).toList(),
              onChanged: (v) => setState(() => _selectedSession = v),
              hint: Text(AppLocalizations.of(context)!.selectVehicle),
            ),
          SizedBox(height: 16),
          TextField(
            controller: _amountController,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            decoration: InputDecoration(
              labelText: AppLocalizations.of(context)!.amountEtb,
              filled: true,
              fillColor: Theme.of(context).cardColor,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(16)),
            ),
          ),
          if (_error != null) Padding(padding: EdgeInsets.only(top: 12), child: Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error))),
          SizedBox(height: 24),
          SizedBox(
            width: double.infinity,
            height: 56,
            child: AttendantButton(label: AppLocalizations.of(context)!.confirmPayment, icon: LucideIcons.check, onPressed: _submitting ? null : _submit),
          ),
        ],
      ),
    );
  }
}
