import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:park_spot/features/auth/application/auth_controller.dart';

/// Persisted per-driver (same secure-storage approach as DeviceIdStorage/TokenStorage -
/// no shared_preferences dependency for a small value set) so saved spots survive app
/// restarts/reloads instead of resetting to empty every time, per driverId so a device
/// shared by two accounts doesn't leak one driver's saves into the other's list.
class SavedSpotsNotifier extends StateNotifier<Set<String>> {
  SavedSpotsNotifier(this._ref) : super({}) {
    _load();
  }

  final Ref _ref;
  final _storage = const FlutterSecureStorage();

  String? get _driverId => _ref.read(authControllerProvider).user?.id;
  String _keyFor(String driverId) => 'ps_saved_spots_$driverId';

  Future<void> _load() async {
    final driverId = _driverId;
    if (driverId == null) return;
    final raw = await _storage.read(key: _keyFor(driverId));
    if (raw == null || raw.isEmpty) return;
    state = raw.split(',').where((s) => s.isNotEmpty).toSet();
  }

  Future<void> _persist() async {
    final driverId = _driverId;
    if (driverId == null) return;
    await _storage.write(key: _keyFor(driverId), value: state.join(','));
  }

  void toggleSpot(String id) {
    if (state.contains(id)) {
      state = {...state}..remove(id);
    } else {
      state = {...state}..add(id);
    }
    _persist();
  }

  bool isSaved(String id) => state.contains(id);
}

final savedSpotsProvider = StateNotifierProvider<SavedSpotsNotifier, Set<String>>((ref) {
  return SavedSpotsNotifier(ref);
});
