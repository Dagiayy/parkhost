import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/features/offline/application/sync_controller.dart';

class OfflineBanner extends ConsumerWidget {
  const OfflineBanner({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final syncState = ref.watch(syncControllerProvider);

    return Column(
      children: [
        if (!syncState.isOnline)
          Container(
            color: AttendantTheme.warning,
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Row(
              children: [
                const Icon(LucideIcons.wifiOff, size: 18, color: Colors.black),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'OFFLINE MODE — Transactions queued: ${syncState.queue.length}',
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(color: Colors.black, fontWeight: FontWeight.bold),
                  ),
                ),
                TextButton(
                  onPressed: () => ref.read(syncControllerProvider.notifier).toggleOnlineMode(),
                  style: TextButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    minimumSize: Size.zero,
                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  ),
                  child: Text('GO ONLINE', style: Theme.of(context).textTheme.labelSmall?.copyWith(color: Colors.black, fontWeight: FontWeight.w800)),
                ),
              ],
            ),
          ),
        if (syncState.isOnline && syncState.queue.isNotEmpty)
          Container(
            color: AttendantTheme.info,
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Row(
              children: [
                const Icon(LucideIcons.refreshCw, size: 18, color: Colors.black),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    syncState.syncing ? 'Syncing ${syncState.queue.length} offline transactions...' : '${syncState.queue.length} transactions pending sync',
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(color: Colors.black, fontWeight: FontWeight.bold),
                  ),
                ),
                if (!syncState.syncing)
                  TextButton(
                    onPressed: () => ref.read(syncControllerProvider.notifier).syncQueuedTransactions(),
                    style: TextButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 8), minimumSize: Size.zero, tapTargetSize: MaterialTapTargetSize.shrinkWrap),
                    child: Text('SYNC NOW', style: Theme.of(context).textTheme.labelSmall?.copyWith(color: Colors.black, fontWeight: FontWeight.w800)),
                  ),
              ],
            ),
          ),
      ],
    );
  }
}
