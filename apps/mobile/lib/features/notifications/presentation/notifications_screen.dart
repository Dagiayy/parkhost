import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/notifications/data/notification_models.dart';
import 'package:park_spot/features/notifications/data/notifications_api.dart';
import 'package:park_spot/features/notifications/presentation/notification_preferences_screen.dart';
import 'package:park_spot/l10n/app_localizations.dart';
import 'package:park_spot/shared/widgets/list_skeleton.dart';
import 'package:park_spot/core/theme/app_theme.dart';

/// Real GET /notifications + mark read/read-all - was 4 hardcoded tiles with a
/// dead "mark all as read" button and fake dollar amounts.
class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});

  @override
  ConsumerState<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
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
      if (!mounted) return;
      setState(() {
        _notifications = notifications..sort((a, b) => b.createdAt.compareTo(a.createdAt));
        _loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = err is ApiException ? err.message : 'Failed to load notifications';
        _loading = false;
      });
    }
  }

  Future<void> _markAllRead() async {
    try {
      await ref.read(notificationsApiProvider).markAllRead();
      _load();
    } catch (err) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(err is ApiException ? err.message : 'Failed to mark all as read')));
    }
  }

  Future<void> _tapNotification(AppNotification n) async {
    if (n.isUnread) {
      setState(() {
        final idx = _notifications.indexWhere((x) => x.id == n.id);
        if (idx != -1) {
          _notifications[idx] = AppNotification(id: n.id, title: n.title, body: n.body, type: n.type, createdAt: n.createdAt, readAt: DateTime.now());
        }
      });
      try {
        await ref.read(notificationsApiProvider).markRead(n.id);
      } catch (_) {}
    }
  }

  IconData _iconFor(String type) {
    switch (type) {
      case 'BOOKING_CONFIRMED':
      case 'BOOKING_CREATED':
        return LucideIcons.checkCircle;
      case 'BOOKING_CANCELLED':
      case 'BOOKING_EXPIRED':
      case 'NO_SHOW':
        return LucideIcons.xCircle;
      case 'PAYMENT_SUCCESS':
      case 'PAYMENT':
        return LucideIcons.creditCard;
      case 'REFUND':
      case 'REFUND_PROCESSED':
        return LucideIcons.refreshCcw;
      case 'GRACE_PERIOD_EXPIRING':
      case 'OVERSTAY':
        return LucideIcons.alertTriangle;
      default:
        return LucideIcons.bell;
    }
  }

  Color _colorFor(BuildContext context, String type) {
    final theme = Theme.of(context);
    switch (type) {
      case 'BOOKING_CONFIRMED':
      case 'BOOKING_CREATED':
        return Colors.green;
      case 'BOOKING_CANCELLED':
      case 'BOOKING_EXPIRED':
      case 'NO_SHOW':
        return Colors.red;
      case 'PAYMENT_SUCCESS':
      case 'PAYMENT':
        return theme.primaryColor;
      case 'REFUND':
      case 'REFUND_PROCESSED':
        return theme.colorScheme.secondary;
      case 'GRACE_PERIOD_EXPIRING':
      case 'OVERSTAY':
        return Colors.orange;
      default:
        return theme.primaryColor;
    }
  }

  String _relativeTime(DateTime dt) {
    final diff = DateTime.now().difference(dt);
    if (diff.inMinutes < 1) return 'now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    if (diff.inDays < 7) return '${diff.inDays}d ago';
    return DateFormat('MMM d').format(dt);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.notifications),
        actions: [
          IconButton(
            icon: const Icon(LucideIcons.settings),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationPreferencesScreen())),
            tooltip: AppLocalizations.of(context)!.notificationPreferences,
          ),
          IconButton(
            icon: const Icon(LucideIcons.checkCheck),
            onPressed: _notifications.any((n) => n.isUnread) ? _markAllRead : null,
            tooltip: 'Mark all as read',
          ),
        ],
      ),
      body: _loading
          ? const ListSkeleton()
          : _error != null
              ? Center(child: Text(_error!))
              : _notifications.isEmpty
                  ? _buildEmptyState(context)
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.separated(
                        padding: const EdgeInsets.all(AppTheme.spaceLg),
                        itemCount: _notifications.length,
                        separatorBuilder: (_, __) => const SizedBox(height: AppTheme.spaceSm),
                        itemBuilder: (context, index) => _buildNotificationTile(context, _notifications[index]),
                      ),
                    ),
    );
  }

  Widget _buildEmptyState(BuildContext context) {
    final theme = Theme.of(context);
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppTheme.spaceXl),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(AppTheme.spaceLg),
              decoration: BoxDecoration(color: theme.primaryColor.withOpacity(0.1), shape: BoxShape.circle),
              child: Icon(LucideIcons.bellOff, size: 64, color: theme.primaryColor),
            ),
            const SizedBox(height: AppTheme.spaceLg),
            Text(
              AppLocalizations.of(context)!.noNotificationsYet,
              style: theme.textTheme.displayLarge?.copyWith(fontSize: 24),
            ),
            const SizedBox(height: AppTheme.spaceSm),
            Text(
              AppLocalizations.of(context)!.notificationsWillAppearHere,
              textAlign: TextAlign.center,
              style: TextStyle(color: theme.textTheme.bodyMedium?.color),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildNotificationTile(BuildContext context, AppNotification n) {
    final theme = Theme.of(context);
    final color = _colorFor(context, n.type);
    final isUnread = n.isUnread;

    return GestureDetector(
      onTap: () => _tapNotification(n),
      child: Container(
        padding: const EdgeInsets.all(AppTheme.spaceMd),
        decoration: BoxDecoration(
          color: isUnread ? color.withOpacity(0.05) : theme.cardColor,
          borderRadius: BorderRadius.circular(AppTheme.radiusLg),
          border: Border.all(color: isUnread ? color.withOpacity(0.3) : theme.dividerColor.withOpacity(0.1)),
          boxShadow: isUnread ? null : AppTheme.softShadow(dark: theme.brightness == Brightness.dark),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(color: color.withOpacity(0.1), shape: BoxShape.circle),
              child: Icon(_iconFor(n.type), color: color, size: 24),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(n.title, style: TextStyle(fontWeight: isUnread ? FontWeight.bold : FontWeight.w500, fontSize: 16)),
                      ),
                      Text(_relativeTime(n.createdAt), style: const TextStyle(fontSize: 12, color: Colors.grey)),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    n.body,
                    style: TextStyle(fontSize: 14, color: isUnread ? theme.textTheme.bodyLarge?.color : Colors.grey, height: 1.4),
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
