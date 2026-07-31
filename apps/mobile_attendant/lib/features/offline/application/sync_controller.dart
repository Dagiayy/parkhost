import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/features/offline/data/sync_api.dart';
import 'package:park_spot_attendant/features/offline/data/sync_models.dart';

/// Real POST /attendant/sync wiring (sync.service.ts::processBatchOfflineSync) - each
/// queued OfflineAction carries its own real idempotencyKey (Rule #8), and the result
/// is the real per-action PROCESSED/IDEMPOTENT_REPLAY/CONFLICT status, not a simulated
/// delay. `isOnline` is still a manual toggle (no connectivity_plus dependency in this
/// app - same acceptable-stopgap posture as the camera-scan simulation elsewhere).
class SyncState {
  final bool isOnline;
  final List<OfflineAction> queue;
  final bool syncing;
  final List<SyncActionResult> lastResults;

  const SyncState({required this.isOnline, required this.queue, this.syncing = false, this.lastResults = const []});

  SyncState copyWith({bool? isOnline, List<OfflineAction>? queue, bool? syncing, List<SyncActionResult>? lastResults}) {
    return SyncState(
      isOnline: isOnline ?? this.isOnline,
      queue: queue ?? this.queue,
      syncing: syncing ?? this.syncing,
      lastResults: lastResults ?? this.lastResults,
    );
  }
}

class SyncController extends StateNotifier<SyncState> {
  SyncController(this._api) : super(const SyncState(isOnline: true, queue: []));
  final SyncApi _api;

  void toggleOnlineMode() {
    final nextOnline = !state.isOnline;
    state = state.copyWith(isOnline: nextOnline);
    if (nextOnline && state.queue.isNotEmpty) {
      syncQueuedTransactions();
    }
  }

  void addOfflineAction(OfflineAction action) {
    state = state.copyWith(queue: [...state.queue, action]);
  }

  Future<void> syncQueuedTransactions() async {
    if (state.queue.isEmpty) return;
    state = state.copyWith(syncing: true);
    try {
      final result = await _api.batchSync(state.queue);
      state = state.copyWith(queue: [], syncing: false, lastResults: result.results);
    } catch (_) {
      // Stays queued - the next manual "Sync Now" (or reconnect) retries with the same
      // idempotencyKeys, so nothing double-processes.
      state = state.copyWith(syncing: false);
    }
  }
}

final syncControllerProvider = StateNotifierProvider<SyncController, SyncState>((ref) {
  return SyncController(ref.read(syncApiProvider));
});
