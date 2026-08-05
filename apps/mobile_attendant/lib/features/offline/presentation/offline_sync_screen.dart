import 'package:flutter/material.dart';
import 'package:park_spot_attendant/l10n/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/core/theme/attendant_theme.dart';
import 'package:park_spot_attendant/core/widgets/attendant_button.dart';
import 'package:park_spot_attendant/features/auth/application/shift_controller.dart';
import 'package:park_spot_attendant/features/offline/application/sync_controller.dart';
import 'package:park_spot_attendant/features/offline/data/sync_api.dart';
import 'package:park_spot_attendant/features/offline/data/sync_models.dart';

/// Real POST /attendant/sync + GET /attendant/facilities/:id/offline-cache
/// (sync.routes.ts). "Queue a Walk-In" builds a real WALK_IN OfflineAction with a real
/// idempotencyKey so this screen can be exercised end to end, same testing pattern used
/// for the equivalent Parking Manager web app's sync page this session.
class OfflineSyncScreen extends ConsumerStatefulWidget {
  const OfflineSyncScreen({super.key});

  @override
  ConsumerState<OfflineSyncScreen> createState() => _OfflineSyncScreenState();
}

class _OfflineSyncScreenState extends ConsumerState<OfflineSyncScreen> {
  final _plateController = TextEditingController();
  OfflineCache? _cache;
  bool _loadingCache = false;
  String? _cacheError;

  Future<void> _loadCache() async {
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (facilityId == null) return;
    setState(() {
      _loadingCache = true;
      _cacheError = null;
    });
    try {
      final cache = await ref.read(syncApiProvider).getOfflineCache(facilityId);
      if (mounted) setState(() => _cache = cache);
    } catch (err) {
      if (mounted) setState(() => _cacheError = err is ApiException ? err.message : AppLocalizations.of(context)!.somethingWentWrong);
    } finally {
      if (mounted) setState(() => _loadingCache = false);
    }
  }

  void _queueWalkIn() {
    final plate = _plateController.text.trim();
    final facilityId = ref.read(shiftControllerProvider).selectedFacilityId;
    if (plate.isEmpty || facilityId == null) return;

    ref.read(syncControllerProvider.notifier).addOfflineAction(
          OfflineAction(actionType: 'WALK_IN', payload: {'plateNumber': plate, 'facilityId': facilityId}, label: AppLocalizations.of(context)!.queuedWalkInLabel(plate)),
        );
    _plateController.clear();
  }

  @override
  void initState() {
    super.initState();
    _loadCache();
  }

  @override
  Widget build(BuildContext context) {
    final syncState = ref.watch(syncControllerProvider);

    return Scaffold(
      appBar: AppBar(title: Text(AppLocalizations.of(context)!.offlineSyncTitle)),
      body: SingleChildScrollView(
        padding: EdgeInsets.symmetric(horizontal: 20, vertical: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Card(
              margin: EdgeInsets.zero,
              child: SwitchListTile(
                title: Text(AppLocalizations.of(context)!.simulateOfflineMode, style: Theme.of(context).textTheme.titleSmall),
                subtitle: Text(AppLocalizations.of(context)!.simulateOfflineModeSubtitle, style: Theme.of(context).textTheme.bodySmall),
                value: !syncState.isOnline,
                activeColor: AttendantTheme.warning,
                onChanged: (_) => ref.read(syncControllerProvider.notifier).toggleOnlineMode(),
              ),
            ),
            SizedBox(height: 24),

            Text(AppLocalizations.of(context)!.offlineCacheTitle, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            Card(
              margin: EdgeInsets.zero,
              child: Padding(
                padding: EdgeInsets.all(20),
                child: _loadingCache
                    ? const Center(child: CircularProgressIndicator())
                    : _cacheError != null
                        ? Text(_cacheError!, style: TextStyle(color: Theme.of(context).colorScheme.error))
                        : Row(
                            children: [
                              Icon(LucideIcons.database, color: AttendantTheme.info),
                              SizedBox(width: 12),
                              Expanded(
                                child: Text(
                                  _cache != null ? AppLocalizations.of(context)!.cachedBookingsCount(_cache!.confirmedBookings.length) : AppLocalizations.of(context)!.notFetchedYet,
                                ),
                              ),
                              TextButton(onPressed: _loadCache, child: Text(AppLocalizations.of(context)!.refresh)),
                            ],
                          ),
              ),
            ),
            SizedBox(height: 24),

            Text(AppLocalizations.of(context)!.queueTestAction, style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _plateController,
                    textCapitalization: TextCapitalization.characters,
                    decoration: InputDecoration(hintText: AppLocalizations.of(context)!.plateHint, filled: true, fillColor: Theme.of(context).cardColor, border: OutlineInputBorder(borderRadius: BorderRadius.circular(16))),
                  ),
                ),
                SizedBox(width: 12),
                AttendantButton(label: AppLocalizations.of(context)!.queue, isFullWidth: false, height: 54, onPressed: _queueWalkIn),
              ],
            ),
            SizedBox(height: 24),

            Text(AppLocalizations.of(context)!.pendingQueue(syncState.queue.length), style: Theme.of(context).textTheme.titleMedium),
            SizedBox(height: 12),
            if (syncState.queue.isEmpty)
              Padding(padding: EdgeInsets.all(16), child: Text(AppLocalizations.of(context)!.queueEmpty, style: Theme.of(context).textTheme.bodyMedium))
            else
              ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: syncState.queue.length,
                separatorBuilder: (_, __) => SizedBox(height: 8),
                itemBuilder: (context, index) {
                  final a = syncState.queue[index];
                  return Card(
                    margin: EdgeInsets.zero,
                    child: ListTile(leading: Icon(LucideIcons.clock, size: 18), title: Text(a.label), subtitle: Text(a.idempotencyKey, style: Theme.of(context).textTheme.bodySmall)),
                  );
                },
              ),
            SizedBox(height: 24),

            if (syncState.queue.isNotEmpty)
              SizedBox(
                width: double.infinity,
                height: 56,
                child: AttendantButton(
                  label: AppLocalizations.of(context)!.syncNow,
                  icon: LucideIcons.refreshCw,
                  onPressed: syncState.syncing ? null : () => ref.read(syncControllerProvider.notifier).syncQueuedTransactions(),
                ),
              ),

            if (syncState.lastResults.isNotEmpty) ...[
              SizedBox(height: 24),
              Text(AppLocalizations.of(context)!.lastSyncResults, style: Theme.of(context).textTheme.titleMedium),
              SizedBox(height: 12),
              ...syncState.lastResults.map((r) => Card(
                    margin: EdgeInsets.only(bottom: 8),
                    child: ListTile(
                      leading: Icon(r.success ? LucideIcons.checkCircle2 : LucideIcons.xCircle, color: r.success ? AttendantTheme.success : Theme.of(context).colorScheme.error),
                      title: Text('${r.actionType} · ${r.status}'),
                      subtitle: r.conflictReason != null ? Text(r.conflictReason!) : null,
                    ),
                  )),
            ],
            SizedBox(height: 40),
          ],
        ),
      ),
    );
  }
}
