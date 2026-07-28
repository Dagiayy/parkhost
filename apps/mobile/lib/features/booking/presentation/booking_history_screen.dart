import 'package:flutter/material.dart';
import 'package:flutter_gen/gen_l10n/app_localizations.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot/core/theme/app_theme.dart';

class BookingHistoryScreen extends StatelessWidget {
  const BookingHistoryScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: Text(AppLocalizations.of(context)!.bookings),
          centerTitle: false,
          backgroundColor: Colors.transparent,
          elevation: 0,
          bottom: TabBar(
            indicatorColor: Theme.of(context).primaryColor,
            labelColor: Theme.of(context).textTheme.displayLarge?.color,
            unselectedLabelColor: Theme.of(context).textTheme.bodyMedium?.color,
            tabs: [
              Tab(text: AppLocalizations.of(context)!.upcomingActive),
              Tab(text: AppLocalizations.of(context)!.completed),
            ],
          ),
        ),
        body: TabBarView(
          children: [
            _buildActiveList(context),
            _buildCompletedList(context),
          ],
        ),
      ),
    );
  }

  Widget _buildActiveList(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        _buildBookingCard(
          context: context,
          title: 'Premium Covered Garage',
          date: 'Today, 2:00 PM - 5:00 PM',
          status: AppLocalizations.of(context)!.statusActive,
          statusColor: Theme.of(context).colorScheme.secondary,
        ),
        const SizedBox(height: 16),
        _buildBookingCard(
          context: context,
          title: 'Downtown Parking Lot 4B',
          date: 'Tomorrow, 9:00 AM - 12:00 PM',
          status: AppLocalizations.of(context)!.statusUpcoming,
          statusColor: Theme.of(context).primaryColor,
        ),
      ],
    );
  }

  Widget _buildCompletedList(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        _buildBookingCard(
          context: context,
          title: 'Private Driveway - Near Market',
          date: 'Oct 12, 1:00 PM - 3:00 PM',
          status: AppLocalizations.of(context)!.statusCompleted,
          statusColor: Colors.grey,
        ),
        const SizedBox(height: 16),
        _buildBookingCard(
          context: context,
          title: 'Alleyway Spot',
          date: 'Sep 28, 10:00 AM - 2:00 PM',
          status: AppLocalizations.of(context)!.statusCompleted,
          statusColor: Colors.grey,
        ),
      ],
    );
  }

  Widget _buildBookingCard({
    required BuildContext context,
    required String title,
    required String date,
    required String status,
    required Color statusColor,
  }) {
    final theme = Theme.of(context);
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: theme.cardColor,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.03),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
        border: Border.all(color: theme.dividerColor.withOpacity(0.1)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: statusColor.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  status,
                  style: TextStyle(color: statusColor, fontWeight: FontWeight.bold, fontSize: 12),
                ),
              ),
              Icon(LucideIcons.chevronRight, size: 20, color: Colors.grey),
            ],
          ),
          const SizedBox(height: 16),
          Text(title, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          const SizedBox(height: 8),
          Row(
            children: [
              Icon(LucideIcons.calendar, size: 14, color: theme.textTheme.bodyMedium?.color),
              const SizedBox(width: 6),
              Text(date, style: TextStyle(color: theme.textTheme.bodyMedium?.color, fontSize: 13)),
            ],
          ),
          
          if (status == AppLocalizations.of(context)!.statusUpcoming || status == AppLocalizations.of(context)!.statusActive) ...[
            const SizedBox(height: 16),
            const Divider(),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: TextButton(
                    onPressed: () {},
                    child: Text(AppLocalizations.of(context)!.modify, style: TextStyle(fontWeight: FontWeight.bold)),
                  ),
                ),
                Expanded(
                  child: TextButton(
                    onPressed: () {},
                    child: Text(AppLocalizations.of(context)!.cancel, style: TextStyle(color: Colors.red, fontWeight: FontWeight.bold)),
                  ),
                ),
              ],
            ),
          ] else if (status == AppLocalizations.of(context)!.statusCompleted) ...[
            const SizedBox(height: 16),
            const Divider(),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: TextButton.icon(
                    onPressed: () {},
                    icon: Icon(LucideIcons.star, size: 16),
                    label: Text(AppLocalizations.of(context)!.leaveReview, style: TextStyle(fontWeight: FontWeight.bold)),
                  ),
                ),
                Expanded(
                  child: TextButton.icon(
                    onPressed: () {},
                    icon: Icon(LucideIcons.alertTriangle, size: 16, color: Colors.orange),
                    label: Text(AppLocalizations.of(context)!.reportIssue, style: TextStyle(color: Colors.orange, fontWeight: FontWeight.bold)),
                  ),
                ),
              ],
            ),
          ]
        ],
      ),
    );
  }
}
