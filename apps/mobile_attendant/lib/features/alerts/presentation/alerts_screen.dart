import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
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
        title: Text(AppLocalizations.of(context)!.notificationsGateAlerts),
      ),
      body: ListView.separated(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        itemCount: _alerts.length,
        separatorBuilder: (_, __) => SizedBox(height: 12),
        itemBuilder: (context, index) {
          final item = _alerts[index];
          final color = item['color'] as Color;

          return Card(
            margin: EdgeInsets.zero,
            child: Padding(
              padding: EdgeInsets.all(20),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CircleAvatar(
                    radius: 24,
                    backgroundColor: color.withOpacity(0.15),
                    child: Icon(item['icon'] as IconData, color: color, size: 24),
                  ),
                  SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(child: Text(item['title'] as String, style: Theme.of(context).textTheme.titleMedium)),
                            SizedBox(width: 8),
                            Text(item['time'] as String, style: Theme.of(context).textTheme.bodySmall),
                          ],
                        ),
                        SizedBox(height: 8),
                        Text(item['body'] as String, style: Theme.of(context).textTheme.bodyMedium?.copyWith(height: 1.4)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}
