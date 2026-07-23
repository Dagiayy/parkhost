import 'package:flutter_riverpod/flutter_riverpod.dart';

class SyncState {
  final bool isOnline;
  final int pendingQueueCount;
  final List<Map<String, dynamic>> queuedTransactions;

  const SyncState({
    required this.isOnline,
    required this.pendingQueueCount,
    required this.queuedTransactions,
  });

  SyncState copyWith({
    bool? isOnline,
    int? pendingQueueCount,
    List<Map<String, dynamic>>? queuedTransactions,
  }) {
    return SyncState(
      isOnline: isOnline ?? this.isOnline,
      pendingQueueCount: pendingQueueCount ?? this.pendingQueueCount,
      queuedTransactions: queuedTransactions ?? this.queuedTransactions,
    );
  }
}

class SyncController extends StateNotifier<SyncState> {
  SyncController()
      : super(const SyncState(
          isOnline: true,
          pendingQueueCount: 0,
          queuedTransactions: [],
        ));

  void toggleOnlineMode() {
    final nextOnline = !state.isOnline;
    state = state.copyWith(isOnline: nextOnline);

    if (nextOnline && state.pendingQueueCount > 0) {
      syncQueuedTransactions();
    }
  }

  void addOfflineTransaction(Map<String, dynamic> transaction) {
    final updatedQueue = [...state.queuedTransactions, transaction];
    state = state.copyWith(
      pendingQueueCount: updatedQueue.length,
      queuedTransactions: updatedQueue,
    );
  }

  Future<void> syncQueuedTransactions() async {
    // Simulate background batch sync
    await Future.delayed(const Duration(seconds: 2));
    state = state.copyWith(
      pendingQueueCount: 0,
      queuedTransactions: [],
    );
  }
}

final syncControllerProvider = StateNotifierProvider<SyncController, SyncState>((ref) {
  return SyncController();
});
