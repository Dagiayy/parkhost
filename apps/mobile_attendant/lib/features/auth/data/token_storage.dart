import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Refresh token is the only thing persisted, and it lives in the OS-backed
/// secure store (Keychain on iOS, EncryptedSharedPreferences/Keystore on Android)
/// - never in plain SharedPreferences. The access token stays in memory only
/// (see AuthController) and is re-derived from the refresh token on cold start.
class TokenStorage {
  static const _refreshTokenKey = 'psa_refresh_token';
  final _storage = const FlutterSecureStorage();

  Future<void> saveRefreshToken(String token) => _storage.write(key: _refreshTokenKey, value: token);

  Future<String?> readRefreshToken() => _storage.read(key: _refreshTokenKey);

  Future<void> clear() => _storage.delete(key: _refreshTokenKey);
}
