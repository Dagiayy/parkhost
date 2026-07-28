import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/status_badge.dart';
import 'package:park_spot_attendant/features/verification/application/verification_controller.dart';

class FacilityStatusScreen extends ConsumerWidget {
  const FacilityStatusScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final vState = ref.watch(verificationControllerProvider);
    final totalOccupied = vState.reservedOccupied + vState.walkInOccupied;
    final totalAvailable = vState.totalCapacity - totalOccupied - vState.blockedSpaces;
    final occupancyPercentage = (totalOccupied / vState.totalCapacity * 100).round();
    final isNearFull = occupancyPercentage >= 75;

    return Scaffold(
      appBar: AppBar(
        title: Text('Real-Time Facility Occupancy'),
        actions: [
          IconButton(
            icon: Icon(LucideIcons.refreshCw, size: 20),
            onPressed: () {},
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (isNearFull) ...[
              Container(
                padding: EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.error.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Theme.of(context).colorScheme.error.withOpacity(0.5)),
                ),
                child: Row(
                  children: [
                    Icon(LucideIcons.alertTriangle, color: Theme.of(context).colorScheme.error, size: 24),
                    SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('HIGH OCCUPANCY ALERT', style: Theme.of(context).textTheme.labelLarge?.copyWith(color: Theme.of(context).colorScheme.error)),
                          SizedBox(height: 4),
                          Text('Facility is $occupancyPercentage% full ($totalAvailable spots remaining)', style: Theme.of(context).textTheme.bodyMedium),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(height: 24),
            ],

            // Main Gauge Card
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Overall Available', style: Theme.of(context).textTheme.labelLarge),
                            SizedBox(height: 4),
                            Text('$totalAvailable / ${vState.totalCapacity}', style: Theme.of(context).textTheme.displayLarge),
                          ],
                        ),
                        SizedBox(
                          height: 64,
                          width: 64,
                          child: CircularProgressIndicator(
                            value: totalOccupied / vState.totalCapacity,
                            strokeWidth: 8,
                            backgroundColor: Theme.of(context).scaffoldBackgroundColor,
                            color: isNearFull ? Theme.of(context).colorScheme.error : Theme.of(context).primaryColor,
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 24),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: LinearProgressIndicator(
                        value: totalOccupied / vState.totalCapacity,
                        minHeight: 12,
                        backgroundColor: Theme.of(context).scaffoldBackgroundColor,
                        color: isNearFull ? Theme.of(context).colorScheme.error : Theme.of(context).primaryColor,
                      ),
                    ),
                    SizedBox(height: 24),

                    // Reserved vs Walk-In Split
                    Row(
                      children: [
                        Expanded(
                          child: Container(
                            padding: EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: Theme.of(context).scaffoldBackgroundColor,
                              borderRadius: BorderRadius.circular(16),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Reserved Pool', style: Theme.of(context).textTheme.labelLarge?.copyWith(color: AttendantTheme.info)),
                                SizedBox(height: 8),
                                Text('${vState.reservedCapacity - vState.reservedOccupied} Available', style: Theme.of(context).textTheme.titleLarge),
                                SizedBox(height: 4),
                                Text('${vState.reservedOccupied} / ${vState.reservedCapacity} Occupied', style: Theme.of(context).textTheme.bodyMedium),
                              ],
                            ),
                          ),
                        ),
                        SizedBox(width: 16),
                        Expanded(
                          child: Container(
                            padding: EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: Theme.of(context).scaffoldBackgroundColor,
                              borderRadius: BorderRadius.circular(16),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Walk-In Pool', style: Theme.of(context).textTheme.labelLarge?.copyWith(color: AttendantTheme.success)),
                                SizedBox(height: 8),
                                Text('${vState.walkInCapacity - vState.walkInOccupied} Available', style: Theme.of(context).textTheme.titleLarge),
                                SizedBox(height: 4),
                                Text('${vState.walkInOccupied} / ${vState.walkInCapacity} Occupied', style: Theme.of(context).textTheme.bodyMedium),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(height: 24),

            // Spot Maintenance Toggle Button
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AttendantTheme.warning,
                      side: BorderSide(color: AttendantTheme.warning, width: 1.5),
                      padding: EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    ),
                    icon: Icon(LucideIcons.ban),
                    label: Text('Block Space for Maintenance (${vState.blockedSpaces} Blocked)', style: TextStyle(fontWeight: FontWeight.w700)),
                    onPressed: () {
                      ref.read(verificationControllerProvider.notifier).toggleBlockSpace();
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Space marked as blocked/maintenance.')),
                      );
                    },
                  ),
                ),
              ],
            ),
            SizedBox(height: 32),

            // Upcoming Arrivals Section
            Text('Upcoming Arrivals (Next 30–60 Mins)', style: Theme.of(context).textTheme.titleLarge),
            SizedBox(height: 16),

            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: vState.upcomingArrivals.length,
              separatorBuilder: (_, __) => SizedBox(height: 12),
              itemBuilder: (context, index) {
                final arrival = vState.upcomingArrivals[index];
                return Card(
                  margin: EdgeInsets.zero,
                  child: Padding(
                    padding: EdgeInsets.all(16),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 24,
                          backgroundColor: Theme.of(context).primaryColor.withOpacity(0.15),
                          child: Icon(LucideIcons.navigation, color: Theme.of(context).primaryColor, size: 20),
                        ),
                        SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${arrival['name']} • ${arrival['plate']}', style: Theme.of(context).textTheme.titleMedium),
                              SizedBox(height: 4),
                              Text('${arrival['space']} • Code: ${arrival['code']}', style: Theme.of(context).textTheme.bodyMedium),
                            ],
                          ),
                        ),
                        StatusBadge(label: arrival['time'], color: AttendantTheme.info),
                      ],
                    ),
                  ),
                );
              },
            ),
            SizedBox(height: 40),
          ],
        ),
      ),
    );
  }
}
