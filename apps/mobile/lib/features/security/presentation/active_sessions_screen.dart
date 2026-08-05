import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/device/device_id_storage.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/security/data/session_models.dart';
import 'package:park_spot/features/security/data/sessions_api.dart';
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
      if (!mounted) return;
      setState(() => _sessions = sessions.where((s) => !s.isRevoked).toList());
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

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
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
                  else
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
            Text(session.deviceType, style: const TextStyle(fontWeight: FontWeight.bold)),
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
          '${session.ip != null ? ' · ${session.ip}' : ''}',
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
