import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/notifications/data/notification_models.dart';
import 'package:park_spot/features/notifications/data/notifications_api.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:park_spot/shared/widgets/list_skeleton.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Real GET/PATCH /notifications/preferences - each toggle gates whether
/// NotificationService.send() creates that category's notification at all
/// (notifications.service.ts), not just a local display filter.
class NotificationPreferencesScreen extends ConsumerStatefulWidget {
  const NotificationPreferencesScreen({super.key});

  @override
  ConsumerState<NotificationPreferencesScreen> createState() => _NotificationPreferencesScreenState();
}

class _NotificationPreferencesScreenState extends ConsumerState<NotificationPreferencesScreen> {
  NotificationPreferences? _prefs;
  bool _loading = true;
  String? _error;
  String? _savingField;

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
      final prefs = await ref.read(notificationsApiProvider).getPreferences();
      if (!mounted) return;
      setState(() {
        _prefs = prefs;
        _loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err is ApiException ? err.message : 'Failed to load notification preferences';
        _loading = false;
      });
    }
  }

  Future<void> _toggle(String field, bool value, NotificationPreferences Function(bool) apply) async {
    final previous = _prefs!;
    setState(() {
      _prefs = apply(value);
      _savingField = field;
    });
    try {
      await ref.read(notificationsApiProvider).updatePreferences({field: value});
    } catch (err) {
      if (!mounted) return;
      setState(() => _prefs = previous);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(err is ApiException ? err.message : 'Failed to update preference')),
      );
    } finally {
      if (mounted) setState(() => _savingField = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    return Scaffold(
      appBar: AppBar(title: Text(l10n.notificationPreferences)),
      body: _loading
          ? const ListSkeleton()
          : _error != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(AppTheme.spaceLg),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(_error!, textAlign: TextAlign.center),
                        const SizedBox(height: AppTheme.spaceMd),
                        OutlinedButton(onPressed: _load, child: const Text('Retry')),
                      ],
                    ),
                  ),
                )
              : ListView(
                  padding: const EdgeInsets.all(AppTheme.spaceLg),
                  children: [
                    PremiumCard(
                      innerPadding: EdgeInsets.zero,
                      child: Column(
                        children: [
                          _buildSwitch(
                            l10n.notifReservationConfirmations,
                            'reservationConfirmations',
                            _prefs!.reservationConfirmations,
                            (v) => _prefs!.copyWith(reservationConfirmations: v),
                          ),
                          const Divider(height: 1),
                          _buildSwitch(
                            l10n.notifReservationReminders,
                            'reservationReminders',
                            _prefs!.reservationReminders,
                            (v) => _prefs!.copyWith(reservationReminders: v),
                          ),
                          const Divider(height: 1),
                          _buildSwitch(
                            l10n.notifReservationChanges,
                            'reservationChanges',
                            _prefs!.reservationChanges,
                            (v) => _prefs!.copyWith(reservationChanges: v),
                          ),
                          const Divider(height: 1),
                          _buildSwitch(
                            l10n.notifPaymentConfirmations,
                            'paymentConfirmations',
                            _prefs!.paymentConfirmations,
                            (v) => _prefs!.copyWith(paymentConfirmations: v),
                          ),
                          const Divider(height: 1),
                          _buildSwitch(
                            l10n.notifParkingVehicleAlerts,
                            'parkingVehicleAlerts',
                            _prefs!.parkingVehicleAlerts,
                            (v) => _prefs!.copyWith(parkingVehicleAlerts: v),
                          ),
                          const Divider(height: 1),
                          _buildSwitch(
                            l10n.notifPromotionsOffers,
                            'promotionsOffers',
                            _prefs!.promotionsOffers,
                            (v) => _prefs!.copyWith(promotionsOffers: v),
                          ),
                          const Divider(height: 1),
                          _buildSwitch(
                            l10n.notifSystemAnnouncements,
                            'systemAnnouncements',
                            _prefs!.systemAnnouncements,
                            (v) => _prefs!.copyWith(systemAnnouncements: v),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
    );
  }

  Widget _buildSwitch(String title, String field, bool value, NotificationPreferences Function(bool) apply) {
    return SwitchListTile(
      title: Text(title, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
      value: value,
      onChanged: _savingField != null ? null : (v) => _toggle(field, v, apply),
    );
  }
}
