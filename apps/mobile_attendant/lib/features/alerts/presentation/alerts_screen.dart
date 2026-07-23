import 'package:flutter/material.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';

class AlertsScreen extends StatefulWidget {
  const AlertsScreen({super.key});

  @override
  State<AlertsScreen> createState() => _AlertsScreenState();
}

class _AlertsScreenState extends State<AlertsScreen> {
  final List<Map<String, dynamic>> _alerts = [
    {
      'title': 'Reserved Driver Approaching',
      'body': 'Sarah Connor (SUV KBC-492A) is 200m from Entrance Gate 1.',
      'type': 'driver',
      'time': '2 mins ago',
      'icon': LucideIcons.navigation,
      'color': AttendantTheme.info,
    },
    {
      'title': 'Walk-In Demand Spike',
      'body': 'Walk-in arrival frequency increased by +40% in past 15 mins.',
      'type': 'demand',
      'time': '12 mins ago',
      'icon': LucideIcons.trendingUp,
      'color': AttendantTheme.warning,
    },
    {
      'title': 'Manager Broadcast Message',
      'body': 'Lot Manager: "Gate 2 barrier sensor under maintenance until 3 PM. Divert trucks to Gate 1."',
      'type': 'manager',
      'time': '25 mins ago',
      'icon': LucideIcons.megaphone,
      'color': AttendantTheme.primary,
    },
    {
      'title': 'Shift Close Reminder',
      'body': 'Scheduled shift end in 45 minutes. Complete pending cash log reconciliation.',
      'type': 'system',
      'time': '40 mins ago',
      'icon': LucideIcons.clock,
      'color': AttendantTheme.success,
    },
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications & Gate Alerts'),
      ),
      body: ListView.separated(
        padding: const EdgeInsets.all(20),
        itemCount: _alerts.length,
        separatorBuilder: (_, __) => const SizedBox(height: 12),
        itemBuilder: (context, index) {
          final item = _alerts[index];
          final color = item['color'] as Color;

          return Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AttendantTheme.surfaceDark,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AttendantTheme.borderDark),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                CircleAvatar(
                  backgroundColor: color.withOpacity(0.2),
                  child: Icon(item['icon'] as IconData, color: color, size: 20),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(item['title'] as String, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                          Text(item['time'] as String, style: const TextStyle(fontSize: 11, color: AttendantTheme.textMuted)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(item['body'] as String, style: const TextStyle(color: AttendantTheme.textMuted, fontSize: 13, height: 1.4)),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
