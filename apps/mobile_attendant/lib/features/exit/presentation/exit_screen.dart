import 'package:flutter/material.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/status_badge.dart';
import 'package:park_spot_attendant/core/widgets/shimmer_skeleton.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/sessions/data/session_models.dart';
import 'package:park_spot_attendant/features/sessions/data/sessions_api.dart';

const _paymentMethods = {'CASH': 'Cash', 'MOBILE_MONEY': 'Mobile Money', 'BANK': 'Bank'};

class ExitScreen extends ConsumerStatefulWidget {
  const ExitScreen({super.key});

  @override
  ConsumerState<ExitScreen> createState() => _ExitScreenState();
}

class _ExitScreenState extends ConsumerState<ExitScreen> {
  final TextEditingController _searchController = TextEditingController();
  List<ParkingSession> _sessions = [];
  bool _loading = true;
  String? _error;
  ParkingSession? _selectedSession;
  String _paymentMethod = 'CASH';
  bool _processing = false;
  ParkingSession? _closedSession;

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
          _sessions = [];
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
      final sessions = await ref.read(sessionsApiProvider).listFacilitySessions(facilityId);
      if (mounted) {
        setState(() {
          _sessions = sessions.where((s) => s.status == 'ACTIVE').toList();
          _loading = false;
        });
      }
    } catch (err) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong;
        });
      }
    }
  }

  Future<void> _processExit() async {
    if (_selectedSession == null) return;
    setState(() {
      _processing = true;
      _error = null;
    });

    try {
      final closed = await ref.read(sessionsApiProvider).checkOutSession(_selectedSession!.id, paymentMethod: _paymentMethod);
      setState(() {
        _closedSession = closed;
        _selectedSession = null;
        _processing = false;
      });
      _load();
    } catch (err) {
      setState(() {
        _processing = false;
        _error = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final sessions = _sessions.where((s) {
      if (_searchController.text.isEmpty) return true;
      final q = _searchController.text.toUpperCase();
      return s.plateNumber.toUpperCase().contains(q) || (s.booking?.bookingNumber.toUpperCase().contains(q) ?? false);
    }).toList();

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.vehicleExitCheckout),
        actions: [IconButton(icon: Icon(LucideIcons.refreshCw), onPressed: _load)],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (_closedSession != null) ...[
                Card(
                  margin: EdgeInsets.zero,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20), side: BorderSide(color: AttendantTheme.success, width: 2)),
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Icon(LucideIcons.checkCircle2, color: AttendantTheme.success),
                            SizedBox(width: 12),
                            Text(AppLocalizations.of(context)!.exitReceiptGenerated, style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AttendantTheme.success)),
                          ],
                        ),
                        SizedBox(height: 16),
                        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                          Text(AppLocalizations.of(context)!.vehiclePlate),
                          Text(_closedSession!.plateNumber, style: Theme.of(context).textTheme.titleMedium),
                        ]),
                        SizedBox(height: 8),
                        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                          Text(AppLocalizations.of(context)!.durationParked),
                          Text('${_closedSession!.durationMinutes ?? 0} min', style: Theme.of(context).textTheme.titleMedium),
                        ]),
                        SizedBox(height: 8),
                        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                          Text(AppLocalizations.of(context)!.totalAmountPaid),
                          Text('${(_closedSession!.charge ?? 0).toStringAsFixed(2)} ETB', style: Theme.of(context).textTheme.titleMedium?.copyWith(color: AttendantTheme.success)),
                        ]),
                        SizedBox(height: 16),
                        SizedBox(
                          width: double.infinity,
                          child: AttendantButton(label: AppLocalizations.of(context)!.done, icon: LucideIcons.check, onPressed: () => setState(() => _closedSession = null)),
                        ),
                      ],
                    ),
                  ),
                ),
                SizedBox(height: 32),
              ],

              TextField(
                controller: _searchController,
                decoration: InputDecoration(
                  hintText: AppLocalizations.of(context)!.searchActiveSessionHint,
                  prefixIcon: Icon(LucideIcons.search, color: Theme.of(context).textTheme.bodyMedium?.color),
                  filled: true,
                  fillColor: Theme.of(context).cardColor,
                  contentPadding: EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                  enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: Theme.of(context).dividerColor)),
                ),
                onChanged: (_) => setState(() {}),
              ),
              SizedBox(height: 32),

              Text(AppLocalizations.of(context)!.activeParkedSessions, style: Theme.of(context).textTheme.titleMedium),
              SizedBox(height: 16),

              if (_loading)
                const AttendantListSkeleton(count: 3)
              else if (_error != null)
                Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error))
              else if (sessions.isEmpty)
                _buildEmptyState(context)
              else
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: sessions.length,
                  separatorBuilder: (_, __) => SizedBox(height: 12),
                  itemBuilder: (context, index) {
                    final s = sessions[index];
                    final isSelected = _selectedSession?.id == s.id;
                    final duration = DateTime.now().difference(s.entryTime);

                    return Card(
                      margin: EdgeInsets.zero,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                        side: BorderSide(color: isSelected ? Theme.of(context).primaryColor : Theme.of(context).dividerColor, width: isSelected ? 2 : 1),
                      ),
                      clipBehavior: Clip.antiAlias,
                      child: InkWell(
                        onTap: () => setState(() => _selectedSession = s),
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
                                    label: s.isReservation ? 'RESERVED' : 'WALK-IN',
                                    color: s.isReservation ? AttendantTheme.info : AttendantTheme.warning,
                                  ),
                                ],
                              ),
                              SizedBox(height: 12),
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  if (s.facility != null) Text(s.facility!.name, style: Theme.of(context).textTheme.bodyMedium),
                                  Text(AppLocalizations.of(context)!.parkedMins(duration.inMinutes), style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w700)),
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
                  children: _paymentMethods.entries.map((entry) {
                    final isSel = _paymentMethod == entry.key;
                    return Expanded(
                      child: Padding(
                        padding: EdgeInsets.symmetric(horizontal: 4),
                        child: ChoiceChip(
                          label: Center(child: Text(entry.value, style: Theme.of(context).textTheme.labelSmall)),
                          selected: isSel,
                          selectedColor: Theme.of(context).primaryColor,
                          backgroundColor: Theme.of(context).cardColor,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: isSel ? Colors.transparent : Theme.of(context).dividerColor, width: 0.8)),
                          onSelected: (_) => setState(() => _paymentMethod = entry.key),
                        ),
                      ),
                    );
                  }).toList(),
                ),
                SizedBox(height: 8),
                Text(AppLocalizations.of(context)!.paymentOnlyChargedIfOwed, style: Theme.of(context).textTheme.labelSmall),
                SizedBox(height: 16),
                if (_error != null)
                  Padding(padding: EdgeInsets.only(bottom: 16), child: Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error))),
                SizedBox(
                  width: double.infinity,
                  height: 60,
                  child: AttendantButton(
                    label: AppLocalizations.of(context)!.closeSessionLiberateSpot,
                    backgroundColor: AttendantTheme.success,
                    icon: LucideIcons.logOut,
                    onPressed: _processing ? null : _processExit,
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildEmptyState(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 40, horizontal: 24),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF1F1F1F) : Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: isDark ? const Color(0xFF343434) : const Color(0xFFE2E8F0),
          width: 0.8,
        ),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF2B2B2B) : const Color(0xFFF4F4F6),
              shape: BoxShape.circle,
            ),
            child: Icon(
              LucideIcons.checkCircle2,
              size: 40,
              color: isDark ? AttendantTheme.accentDark : const Color(0xFF111111),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'No Active Sessions to Check Out',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.4,
              color: isDark ? Colors.white : const Color(0xFF111111),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'There are currently no active parked vehicles waiting for exit checkout in this facility.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w500,
              color: isDark ? const Color(0xFFD8D8D8) : const Color(0xFF64748B),
              height: 1.4,
            ),
          ),
        ],
      ),
    );
  }
}
