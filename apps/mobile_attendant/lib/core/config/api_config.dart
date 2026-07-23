import 'package:flutter/foundation.dart';

class ApiConfig {
  /// 10.0.2.2 is how the Android emulator reaches the host machine's localhost.
  /// iOS simulator, desktop, and web can reach it directly. A real device needs
  /// the host's LAN IP - override with --dart-define=API_BASE_URL=http://<lan-ip>:4000/api.
  static String get baseUrl {
    const override = String.fromEnvironment('API_BASE_URL');
    if (override.isNotEmpty) return override;
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) return 'http://10.0.2.2:4000/api';
    return 'http://localhost:4000/api';
  }
}
