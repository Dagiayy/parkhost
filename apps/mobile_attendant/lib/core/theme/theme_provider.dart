import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class AttendantThemeNotifier extends StateNotifier<ThemeMode> {
  AttendantThemeNotifier() : super(ThemeMode.dark);

  void toggleTheme(bool isDark) {
    state = isDark ? ThemeMode.dark : ThemeMode.light;
  }

  void setThemeMode(ThemeMode mode) {
    state = mode;
  }
}

final attendantThemeProvider = StateNotifierProvider<AttendantThemeNotifier, ThemeMode>((ref) {
  return AttendantThemeNotifier();
});
