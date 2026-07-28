import 'dart:math';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Persisted so this device is recognized across separate logins by the backend's
/// DeviceSession tracking, not just within one login's token-refresh chain (which
/// already works without this - see AuthApi's X-Device-Id header). Not a secret - it
/// doesn't grant access by itself - but reuses the same OS-backed secure store as
/// TokenStorage's refresh token rather than adding a second storage dependency
/// (shared_preferences) for a single value. Matters more here than in the driver app:
/// this is a shared, on-field gate terminal where recognizing "which physical device"
/// is the point.
class DeviceIdStorage {
  static const _deviceIdKey = 'ps_device_id';
  final _storage = const FlutterSecureStorage();

  Future<String> getOrCreateDeviceId() async {
    final existing = await _storage.read(key: _deviceIdKey);
    if (existing != null) return existing;

    final id = _generateId();
    await _storage.write(key: _deviceIdKey, value: id);
    return id;
  }

  /// A random 128-bit hex string, not a canonical UUID (no dashes/version bits) -
  /// the backend stores whatever string it's given, so the format doesn't matter,
  /// only that it's stable per device and effectively collision-free.
  String _generateId() {
    final random = Random.secure();
    final bytes = List<int>.generate(16, (_) => random.nextInt(256));
    return bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
  }
}
