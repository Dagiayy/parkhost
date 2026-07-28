import 'package:flutter/material.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot/core/theme/app_theme.dart';

class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Notifications'),
        actions: [
          IconButton(
            icon: Icon(LucideIcons.checkCheck),
            onPressed: () {},
            tooltip: 'Mark all as read',
          )
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          _buildNotificationTile(
            context,
            icon: LucideIcons.alertTriangle,
            color: Colors.orange,
            title: 'Parking Expiring Soon',
            message: 'Your parking at Downtown Parking Lot 4B expires in 15 minutes. Tap to extend.',
            time: '15m ago',
            isUnread: true,
          ),
          const SizedBox(height: 12),
          _buildNotificationTile(
            context,
            icon: LucideIcons.checkCircle,
            color: Colors.green,
            title: 'Booking Confirmed',
            message: 'Your booking #PK-847291 for Downtown Parking Lot 4B has been confirmed.',
            time: '2h ago',
            isUnread: true,
          ),
          const SizedBox(height: 12),
          _buildNotificationTile(
            context,
            icon: LucideIcons.creditCard,
            color: Theme.of(context).primaryColor,
            title: 'Payment Successful',
            message: 'A payment of \$15.00 was successfully processed for your booking.',
            time: '2h ago',
            isUnread: false,
          ),
          const SizedBox(height: 12),
          _buildNotificationTile(
            context,
            icon: LucideIcons.refreshCcw,
            color: Theme.of(context).colorScheme.secondary,
            title: 'Refund Processed',
            message: 'Your refund of \$5.00 for Booking #PK-112233 has been processed.',
            time: '1d ago',
            isUnread: false,
          ),
        ],
      ),
    );
  }

  Widget _buildNotificationTile(
    BuildContext context, {
    required IconData icon,
    required Color color,
    required String title,
    required String message,
    required String time,
    required bool isUnread,
  }) {
    final theme = Theme.of(context);
    
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isUnread ? color.withOpacity(0.05) : theme.cardColor,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: isUnread ? color.withOpacity(0.3) : theme.dividerColor.withOpacity(0.1)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: color.withOpacity(0.1),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: color, size: 24),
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
                      child: Text(
                        title, 
                        style: TextStyle(fontWeight: isUnread ? FontWeight.bold : FontWeight.w500, fontSize: 16)
                      ),
                    ),
                    Text(time, style: TextStyle(fontSize: 12, color: Colors.grey)),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  message,
                  style: TextStyle(fontSize: 14, color: isUnread ? theme.textTheme.bodyLarge?.color : Colors.grey, height: 1.4),
                ),
              ],
            ),
          )
        ],
      ),
    );
  }
}
