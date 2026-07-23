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
        title: const Text('Real-Time Facility Occupancy'),
        actions: [
          IconButton(
            icon: const Icon(LucideIcons.refreshCw, size: 20),
            onPressed: () {},
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (isNearFull) ...[
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: AttendantTheme.danger.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AttendantTheme.danger),
                ),
                child: Row(
                  children: [
                    const Icon(LucideIcons.alertTriangle, color: AttendantTheme.danger, size: 24),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('HIGH OCCUPANCY ALERT', style: TextStyle(color: AttendantTheme.danger, fontWeight: FontWeight.bold, fontSize: 13)),
                          Text('Facility is $occupancyPercentage% full ($totalAvailable spots remaining)', style: const TextStyle(fontSize: 12)),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
            ],

            // Main Gauge Card
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: AttendantTheme.surfaceDark,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AttendantTheme.borderDark),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Overall Available', style: TextStyle(color: AttendantTheme.textMuted, fontSize: 12)),
                          Text('$totalAvailable / ${vState.totalCapacity}', style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
                        ],
                      ),
                      CircularProgressIndicator(
                        value: totalOccupied / vState.totalCapacity,
                        strokeWidth: 8,
                        backgroundColor: AttendantTheme.surfaceCard,
                        color: isNearFull ? AttendantTheme.danger : AttendantTheme.success,
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: LinearProgressIndicator(
                      value: totalOccupied / vState.totalCapacity,
                      minHeight: 12,
                      backgroundColor: AttendantTheme.bgDark,
                      color: isNearFull ? AttendantTheme.danger : AttendantTheme.primary,
                    ),
                  ),
                  const SizedBox(height: 16),

                  // Reserved vs Walk-In Split
                  Row(
                    children: [
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AttendantTheme.bgDark,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Reserved Pool', style: TextStyle(color: AttendantTheme.info, fontWeight: FontWeight.bold, fontSize: 11)),
                              const SizedBox(height: 4),
                              Text('${vState.reservedCapacity - vState.reservedOccupied} Available', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                              Text('${vState.reservedOccupied} / ${vState.reservedCapacity} Occupied', style: const TextStyle(color: AttendantTheme.textMuted, fontSize: 11)),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AttendantTheme.bgDark,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Walk-In Pool', style: TextStyle(color: AttendantTheme.success, fontWeight: FontWeight.bold, fontSize: 11)),
                              const SizedBox(height: 4),
                              Text('${vState.walkInCapacity - vState.walkInOccupied} Available', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                              Text('${vState.walkInOccupied} / ${vState.walkInCapacity} Occupied', style: const TextStyle(color: AttendantTheme.textMuted, fontSize: 11)),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Spot Maintenance Toggle Button
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AttendantTheme.warning,
                      side: const BorderSide(color: AttendantTheme.warning),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                    ),
                    icon: const Icon(LucideIcons.ban),
                    label: Text('Block Space for Maintenance (${vState.blockedSpaces} Blocked)'),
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
            const SizedBox(height: 24),

            // Upcoming Arrivals Section
            const Text('Upcoming Arrivals (Next 30–60 Mins)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
            const SizedBox(height: 12),

            ListView.separated(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: vState.upcomingArrivals.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (context, index) {
                final arrival = vState.upcomingArrivals[index];
                return Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: AttendantTheme.surfaceDark,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: AttendantTheme.borderDark),
                  ),
                  child: Row(
                    children: [
                      CircleAvatar(
                        backgroundColor: AttendantTheme.primary.withOpacity(0.2),
                        child: const Icon(LucideIcons.navigation, color: AttendantTheme.primary, size: 18),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('${arrival['name']} • ${arrival['plate']}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                            Text('${arrival['space']} • Code: ${arrival['code']}', style: const TextStyle(color: AttendantTheme.textMuted, fontSize: 12)),
                          ],
                        ),
                      ),
                      StatusBadge(label: arrival['time'], color: AttendantTheme.info),
                    ],
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
