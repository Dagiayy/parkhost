import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/device/device_id_storage.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';
import 'package:park_spot/features/security/data/session_models.dart';
import 'package:park_spot/features/security/data/sessions_api.dart';
import 'package:park_spot/shared/widgets/app_bottom_sheet.dart';
import 'package:park_spot/shared/widgets/list_skeleton.dart';
import 'package:park_spot/shared/widgets/premium_card.dart';
import 'package:park_spot/core/theme/app_theme.dart';

class ActiveSessionsScreen extends ConsumerStatefulWidget {
  const ActiveSessionsScreen({super.key});

  @override
  ConsumerState<ActiveSessionsScreen> createState() => _ActiveSessionsScreenState();
}

class _ActiveSessionsScreenState extends ConsumerState<ActiveSessionsScreen> {
  List<DeviceSession> _sessions = [];
  bool _loading = true;
  String? _error;
  String? _revokingId;
  String? _thisDeviceId;
  bool _revokingOthers = false;
  bool _revokingAll = false;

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
      _thisDeviceId ??= await DeviceIdStorage().getOrCreateDeviceId();
      final sessions = await ref.read(sessionsApiProvider).listSessions();
      final now = DateTime.now();
      if (!mounted) return;
      setState(() {
        // A refresh token can lapse naturally (past tokenExpiresAt) without ever being
        // explicitly revoked - showing that row as an "active" session a driver could
        // sign out of would be misleading, since there's nothing live left to sign out.
        _sessions = sessions.where((s) => !s.isRevoked && s.tokenExpiresAt.isAfter(now)).toList();
      });
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } catch (_) {
      if (mounted) setState(() => _error = AppLocalizations.of(context)!.failedToLoadSessions);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _revoke(String id) async {
    setState(() => _revokingId = id);
    try {
      await ref.read(sessionsApiProvider).revokeSession(id);
      await _load();
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _revokingId = null);
    }
  }

  Future<void> _revokeOthers() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusLg)),
        title: const Text('Sign Out Other Devices'),
        content: const Text('This signs out every device except this one. You will need to log in again on those devices.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          TextButton(onPressed: () => Navigator.pop(context, true), child: const Text('Sign Out Others', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirm != true) return;

    setState(() => _revokingOthers = true);
    try {
      await ref.read(sessionsApiProvider).revokeOtherSessions();
      await _load();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Signed out of other devices.')));
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _revokingOthers = false);
    }
  }

  Future<void> _revokeAll() async {
    final l10n = AppLocalizations.of(context)!;
    final confirm = await showConfirmBottomSheet(
      context,
      title: l10n.logOutAllDevicesConfirmTitle,
      body: l10n.logOutAllDevicesConfirmBody,
      confirmLabel: l10n.logOutAllDevices,
      cancelLabel: l10n.cancel,
    );
    if (!confirm) return;

    setState(() => _revokingAll = true);
    try {
      await ref.read(sessionsApiProvider).revokeAllSessions();
      // The backend has now revoked this device's own session too - there's no live
      // session left to keep showing, so clear local auth state and let the app's
      // router fall back to the login screen the same way a normal logout does.
      await ref.read(authControllerProvider.notifier).logout();
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _revokingAll = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final otherSessionsCount = _sessions.where((s) => s.deviceId != _thisDeviceId).length;

    return Scaffold(
      appBar: AppBar(title: Text(l10n.activeSessions)),
      body: _loading
          ? const ListSkeleton()
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(AppTheme.spaceLg),
                children: [
                  if (_error != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: AppTheme.spaceMd),
                      child: Text(_error!, style: const TextStyle(color: Colors.red, fontSize: 13)),
                    ),
                  if (_sessions.isEmpty)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: AppTheme.spaceXl),
                      child: Center(
                        child: Text(l10n.noActiveSessions, style: TextStyle(color: Colors.grey.shade500)),
                      ),
                    )
                  else ...[
                    ..._sessions.map(
                      (s) => Padding(
                        padding: const EdgeInsets.only(bottom: AppTheme.spaceMd),
                        child: _SessionTile(
                          session: s,
                          isThisDevice: s.deviceId == _thisDeviceId,
                          revoking: _revokingId == s.id,
                          onRevoke: () => _revoke(s.id),
                        ),
                      ),
                    ),
                    if (otherSessionsCount > 0) ...[
                      const SizedBox(height: AppTheme.spaceSm),
                      OutlinedButton.icon(
                        onPressed: _revokingOthers ? null : _revokeOthers,
                        icon: _revokingOthers
                            ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                            : const Icon(LucideIcons.logOut, color: Colors.red),
                        label: Text('Sign Out Other Devices ($otherSessionsCount)', style: const TextStyle(color: Colors.red)),
                        style: OutlinedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          side: const BorderSide(color: Colors.red),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusXl)),
                        ),
                      ),
                    ],
                    const SizedBox(height: AppTheme.spaceSm),
                    ElevatedButton.icon(
                      onPressed: _revokingAll ? null : _revokeAll,
                      icon: _revokingAll
                          ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                          : const Icon(LucideIcons.logOut, color: Colors.white),
                      label: Text(l10n.logOutAllDevices, style: const TextStyle(color: Colors.white)),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.red,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppTheme.radiusXl)),
                      ),
                    ),
                  ],
                ],
              ),
            ),
    );
  }
}

class _SessionTile extends StatelessWidget {
  const _SessionTile({
    required this.session,
    required this.isThisDevice,
    required this.revoking,
    required this.onRevoke,
  });

  final DeviceSession session;
  final bool isThisDevice;
  final bool revoking;
  final VoidCallback onRevoke;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final theme = Theme.of(context);
    return PremiumCard(
      outerRadius: AppTheme.radiusLg,
      innerPadding: EdgeInsets.zero,
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: AppTheme.spaceMd, vertical: AppTheme.spaceSm),
        leading: Icon(
          session.deviceType == 'WEB' ? LucideIcons.laptop : LucideIcons.smartphone,
          color: theme.textTheme.bodyMedium?.color,
        ),
        title: Row(
          children: [
            Text(session.deviceName, style: const TextStyle(fontWeight: FontWeight.bold)),
            if (isThisDevice) ...[
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: Colors.green.withOpacity(0.15),
                  borderRadius: BorderRadius.circular(4),
                ),
                child: Text(
                  l10n.thisDevice,
                  style: const TextStyle(fontSize: 10, color: Colors.green, fontWeight: FontWeight.bold),
                ),
              ),
            ],
          ],
        ),
        subtitle: Text(
          '${l10n.lastLogin} ${DateFormat('MMM dd, h:mm a').format(session.lastLoginAt.toLocal())}'
          // Only an IP address is stored server-side - no geo-IP lookup exists in this
          // codebase, so this is labeled honestly rather than implying a resolved city.
          '${session.ip != null ? ' · ${l10n.ipAddress}: ${session.ip}' : ''}',
        ),
        trailing: isThisDevice
            ? null
            : IconButton(
                icon: revoking
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Icon(LucideIcons.logOut),
                tooltip: l10n.signOutDevice,
                onPressed: revoking ? null : onRevoke,
              ),
      ),
    );
  }
}
