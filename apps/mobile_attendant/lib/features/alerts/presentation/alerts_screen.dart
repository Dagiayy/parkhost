import 'package:flutter/material.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/shimmer_skeleton.dart';
import 'package:park_spot_attendant/features/alerts/data/notification_models.dart';
import 'package:park_spot_attendant/features/alerts/data/notifications_api.dart';

const _typeIcons = {
  'FACILITY_NEARLY_FULL': LucideIcons.trendingUp,
  'FACILITY_FULL': LucideIcons.alertTriangle,
  'FACILITY_CLOSED': LucideIcons.doorClosed,
  'INCIDENT_ESCALATED': LucideIcons.shieldAlert,
  'OVERSTAY_WARNING': LucideIcons.clock,
  'NEW_RESERVATION': LucideIcons.calendarPlus,
  'SECURITY_NEW_DEVICE_LOGIN': LucideIcons.shieldCheck,
};

class AlertsScreen extends ConsumerStatefulWidget {
  const AlertsScreen({super.key});

  @override
  ConsumerState<AlertsScreen> createState() => _AlertsScreenState();
}

class _AlertsScreenState extends ConsumerState<AlertsScreen> {
  List<AppNotification> _notifications = [];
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
      final notifications = await ref.read(notificationsApiProvider).list();
      if (mounted) setState(() => _notifications = notifications);
    } catch (err) {
      if (mounted) setState(() => _error = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _markRead(AppNotification n) async {
    if (!n.isUnread) return;
    try {
      await ref.read(notificationsApiProvider).markRead(n.id);
      _load();
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final unreadCount = _notifications.where((n) => n.isUnread).length;

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.notificationsGateAlerts),
        actions: [
          if (unreadCount > 0)
            TextButton(
              onPressed: () async {
                await ref.read(notificationsApiProvider).markAllRead();
                _load();
              },
              child: Text(AppLocalizations.of(context)!.markAllRead),
            ),
          IconButton(icon: Icon(LucideIcons.refreshCw), onPressed: _load),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const Padding(padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24), child: AttendantListSkeleton(count: 4))
            : _error != null
                ? ListView(children: [Padding(padding: EdgeInsets.all(24), child: Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)))])
                : _notifications.isEmpty
                    ? ListView(children: [Padding(padding: EdgeInsets.all(48), child: Center(child: Text(AppLocalizations.of(context)!.noAlerts, style: Theme.of(context).textTheme.bodyMedium)))])
                    : ListView.separated(
                        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
                        itemCount: _notifications.length,
                        separatorBuilder: (_, __) => SizedBox(height: 12),
                        itemBuilder: (context, index) {
                          final n = _notifications[index];
                          final color = n.isUnread ? AttendantTheme.info : Theme.of(context).textTheme.bodyMedium!.color!;
                          return Card(
                            margin: EdgeInsets.zero,
                            color: n.isUnread ? Theme.of(context).primaryColor.withOpacity(0.04) : null,
                            child: InkWell(
                              onTap: () => _markRead(n),
                              child: Padding(
                                padding: EdgeInsets.all(20),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    CircleAvatar(
                                      radius: 24,
                                      backgroundColor: color.withOpacity(0.15),
                                      child: Icon(_typeIcons[n.type] ?? LucideIcons.bell, color: color, size: 24),
                                    ),
                                    SizedBox(width: 16),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Row(
                                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                            children: [
                                              Expanded(child: Text(n.title, style: Theme.of(context).textTheme.titleMedium)),
                                              SizedBox(width: 8),
                                              Text(_relativeTime(n.createdAt), style: Theme.of(context).textTheme.bodySmall),
                                            ],
                                          ),
                                          SizedBox(height: 8),
                                          Text(n.body, style: Theme.of(context).textTheme.bodyMedium?.copyWith(height: 1.4)),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        },
                      ),
      ),
    );
  }

  String _relativeTime(DateTime dt) {
    final diff = DateTime.now().difference(dt);
    if (diff.inMinutes < 1) return 'now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    return '${diff.inDays}d ago';
  }
}
