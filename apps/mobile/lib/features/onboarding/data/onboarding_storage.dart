import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Not a secret, but reuses the same OS-backed secure store TokenStorage/DeviceIdStorage
/// already use rather than pulling in a new shared_preferences dependency for one flag.
class OnboardingStorage {
  static const _seenKey = 'ps_onboarding_seen';
  final _storage = const FlutterSecureStorage();

  Future<bool> hasSeenOnboarding() async => (await _storage.read(key: _seenKey)) == 'true';

  Future<void> markOnboardingSeen() => _storage.write(key: _seenKey, value: 'true');
}
