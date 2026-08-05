import 'package:flutter/material.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/core/widgets/quick_numpad.dart';
import 'package:park_spot_attendant/features/auth/application/auth_controller.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/reports/data/reports_api.dart';
import 'package:park_spot_attendant/features/reports/data/shift_report_model.dart';

class LoginShiftScreen extends ConsumerStatefulWidget {
  const LoginShiftScreen({super.key});

  @override
  ConsumerState<LoginShiftScreen> createState() => _LoginShiftScreenState();
}

class _LoginShiftScreenState extends ConsumerState<LoginShiftScreen> {
  String _pin = '';
  bool _verifying = false;

  void _handleKeyPress(String key) {
    if (_verifying) return;
    if (_pin.length < 4) setState(() => _pin += key);
  }

  void _handleDelete() {
    if (_verifying) return;
    if (_pin.isNotEmpty) setState(() => _pin = _pin.substring(0, _pin.length - 1));
  }

  Future<void> _handleLogin() async {
    final accessToken = ref.read(authControllerProvider).accessToken;
    if (accessToken == null) return;

    setState(() => _verifying = true);
    final success = await ref.read(shiftControllerProvider.notifier).verifyPin(_pin, accessToken);
    if (!mounted) return;
    setState(() => _verifying = false);

    if (!success) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(AppLocalizations.of(context)!.invalidPin)));
      setState(() => _pin = '');
    }
  }

  @override
  Widget build(BuildContext context) {
    final shiftState = ref.watch(shiftControllerProvider);

    if (!shiftState.isPinVerified) {
      return Scaffold(
        body: SafeArea(
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: 24, vertical: 32),
            child: Column(
              children: [
                SizedBox(height: 24),
                Container(
                  width: 80,
                  height: 80,
                  decoration: BoxDecoration(color: Theme.of(context).primaryColor.withOpacity(0.15), borderRadius: BorderRadius.circular(24)),
                  alignment: Alignment.center,
                  child: Icon(LucideIcons.shieldCheck, size: 40, color: Theme.of(context).primaryColor),
                ),
                SizedBox(height: 32),
                Text(AppLocalizations.of(context)!.startYourShift, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800, letterSpacing: 1)),
                SizedBox(height: 8),
                Text(AppLocalizations.of(context)!.enterGatePin, style: Theme.of(context).textTheme.bodyMedium),
                const Spacer(),
                Text(AppLocalizations.of(context)!.enter4DigitPin, style: Theme.of(context).textTheme.titleMedium),
                SizedBox(height: 20),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(
                    4,
                    (index) => Container(
                      margin: EdgeInsets.symmetric(horizontal: 12),
                      width: 24,
                      height: 24,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: index < _pin.length ? Theme.of(context).primaryColor : Theme.of(context).cardColor,
                        border: Border.all(color: Theme.of(context).primaryColor, width: 2),
                      ),
                    ),
                  ),
                ),
                SizedBox(height: 32),
                if (_verifying)
                  Padding(padding: EdgeInsets.symmetric(vertical: 24), child: CircularProgressIndicator(color: Theme.of(context).primaryColor))
                else
                  QuickNumpad(onKeyPress: _handleKeyPress, onDelete: _handleDelete, onSubmit: _pin.length == 4 ? _handleLogin : null),
                const Spacer(),
              ],
            ),
          ),
        ),
      );
    }

    if (shiftState.selectedFacilityId == null) {
      return _FacilityPickerView(shiftState: shiftState);
    }

    return const _ShiftStatusView();
  }
}

class _FacilityPickerView extends ConsumerWidget {
  const _FacilityPickerView({required this.shiftState});
  final ShiftState shiftState;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.selectFacilityTitle),
        actions: [
          IconButton(
            icon: Icon(LucideIcons.logOut),
            onPressed: () {
              ref.read(shiftControllerProvider.notifier).resetForLogout();
              ref.read(authControllerProvider.notifier).logout();
            },
          ),
        ],
      ),
      body: shiftState.loadingFacilities
          ? const Center(child: CircularProgressIndicator())
          : shiftState.facilitiesError != null
              ? Center(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(shiftState.facilitiesError!, textAlign: TextAlign.center),
                        SizedBox(height: 16),
                        AttendantButton(
                          label: AppLocalizations.of(context)!.retry,
                          isFullWidth: false,
                          onPressed: () => ref.read(shiftControllerProvider.notifier).loadFacilities(),
                        ),
                      ],
                    ),
                  ),
                )
              : shiftState.facilities.isEmpty
                  ? Center(child: Padding(padding: EdgeInsets.all(24), child: Text(AppLocalizations.of(context)!.noFacilitiesAssigned, textAlign: TextAlign.center)))
                  : ListView.separated(
                      padding: EdgeInsets.all(20),
                      itemCount: shiftState.facilities.length,
                      separatorBuilder: (_, __) => SizedBox(height: 12),
                      itemBuilder: (context, index) {
                        final f = shiftState.facilities[index];
                        return Card(
                          margin: EdgeInsets.zero,
                          child: ListTile(
                            contentPadding: EdgeInsets.all(16),
                            leading: CircleAvatar(
                              backgroundColor: Theme.of(context).primaryColor.withOpacity(0.15),
                              child: Icon(LucideIcons.building, color: Theme.of(context).primaryColor),
                            ),
                            title: Text(f.name, style: Theme.of(context).textTheme.titleMedium),
                            subtitle: Text('${f.address}, ${f.city}'),
                            trailing: Icon(LucideIcons.chevronRight),
                            onTap: () => ref.read(shiftControllerProvider.notifier).selectFacility(f.id),
                          ),
                        );
                      },
                    ),
    );
  }
}

class _ShiftStatusView extends ConsumerStatefulWidget {
  const _ShiftStatusView();

  @override
  ConsumerState<_ShiftStatusView> createState() => _ShiftStatusViewState();
}

class _ShiftStatusViewState extends ConsumerState<_ShiftStatusView> {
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
      final report = await ref.read(reportsApiProvider).getMyShiftReport();
      if (!mounted) return;
      setState(() {
        _report = report;
        _loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err.toString();
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final shiftState = ref.watch(shiftControllerProvider);
    final facility = shiftState.selectedFacility;

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.attendantShiftPortal),
        actions: [
          IconButton(icon: Icon(LucideIcons.refreshCw), onPressed: _load),
          IconButton(
            icon: Icon(LucideIcons.logOut),
            onPressed: () {
              ref.read(shiftControllerProvider.notifier).resetForLogout();
              ref.read(authControllerProvider.notifier).logout();
            },
          ),
        ],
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
                child: Padding(
                  padding: EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(LucideIcons.mapPin, size: 20, color: AttendantTheme.info),
                          SizedBox(width: 12),
                          Expanded(child: Text(facility?.name ?? '', style: Theme.of(context).textTheme.titleMedium)),
                        ],
                      ),
                      SizedBox(height: 8),
                      TextButton(
                        onPressed: () => ref.read(shiftControllerProvider.notifier).clearFacilitySelection(),
                        child: Text(AppLocalizations.of(context)!.changeFacility),
                      ),
                    ],
                  ),
                ),
              ),
              SizedBox(height: 24),
              Text(AppLocalizations.of(context)!.shiftHighlights, style: Theme.of(context).textTheme.titleLarge),
              SizedBox(height: 16),
              if (_loading)
                const Center(child: Padding(padding: EdgeInsets.all(32), child: CircularProgressIndicator()))
              else if (_error != null)
                Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error))
              else if (_report != null)
                GridView.count(
                  crossAxisCount: 2,
                  crossAxisSpacing: 16,
                  mainAxisSpacing: 16,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  childAspectRatio: 1.5,
                  children: [
                    _buildStatTile(AppLocalizations.of(context)!.vehiclesIn, '${_report!.entries}', LucideIcons.arrowDownLeft, AttendantTheme.success),
                    _buildStatTile(AppLocalizations.of(context)!.vehiclesOut, '${_report!.exits}', LucideIcons.arrowUpRight, AttendantTheme.info),
                    _buildStatTile(AppLocalizations.of(context)!.shiftCashTally, '${_report!.cashCollected.toStringAsFixed(2)} ETB', LucideIcons.banknote, AttendantTheme.success),
                    _buildStatTile(AppLocalizations.of(context)!.incidentsLogged, '${_report!.incidentsReported}', LucideIcons.alertTriangle, Theme.of(context).colorScheme.error),
                  ],
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStatTile(String label, String value, IconData icon, Color color) {
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: color, size: 28),
            SizedBox(height: 12),
            Text(value, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800, color: color)),
            SizedBox(height: 4),
            Text(label, style: Theme.of(context).textTheme.labelSmall),
          ],
        ),
      ),
    );
  }
}
