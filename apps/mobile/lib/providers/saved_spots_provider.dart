import 'package:flutter_riverpod/flutter_riverpod.dart';

class SavedSpotsNotifier extends StateNotifier<Set<String>> {
  SavedSpotsNotifier() : super({});

  void toggleSpot(String id) {
    if (state.contains(id)) {
      state = {...state}..remove(id);
    } else {
      state = {...state}..add(id);
    }
  }

  bool isSaved(String id) => state.contains(id);
}

final savedSpotsProvider = StateNotifierProvider<SavedSpotsNotifier, Set<String>>((ref) {
  return SavedSpotsNotifier();
});
