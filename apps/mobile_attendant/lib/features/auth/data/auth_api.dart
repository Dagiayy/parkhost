import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:park_spot_attendant/core/config/api_config.dart';
import 'package:park_spot_attendant/core/device/device_id_storage.dart';
import 'package:park_spot_attendant/features/auth/data/auth_models.dart';

class AuthApi {
  final _deviceIdStorage = DeviceIdStorage();

  Future<Map<String, String>> get _baseHeaders async => {
        'Content-Type': 'application/json',
        // Tells the backend this is a native client with no cookie jar, so it
        // returns the refresh token in the body instead of an httpOnly cookie.
        'X-Client-Type': 'mobile',
        // Backend's DeviceSession tracking - identifies this device across separate
        // logins. Also what the manager-initiated revoke-sessions endpoint (attendant
        // PIN reset) ultimately forces off this exact device.
        'X-Device-Id': await _deviceIdStorage.getOrCreateDeviceId(),
        'X-Device-Type': defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android',
      };

  Future<AuthSession> login(String email, String password) async {
    final res = await http.post(
      Uri.parse('${ApiConfig.baseUrl}/auth/login'),
      headers: await _baseHeaders,
      body: jsonEncode({'email': email, 'password': password}),
    );
    return _parseSessionOrThrow(res);
  }

  Future<AuthSession> refresh(String refreshToken) async {
    final res = await http.post(
      Uri.parse('${ApiConfig.baseUrl}/auth/refresh'),
      headers: {...await _baseHeaders, 'X-Refresh-Token': refreshToken},
    );
    return _parseSessionOrThrow(res);
  }

  Future<void> logout(String refreshToken) async {
    await http.post(
      Uri.parse('${ApiConfig.baseUrl}/auth/logout'),
      headers: {...await _baseHeaders, 'X-Refresh-Token': refreshToken},
    );
  }

  /// Shift-start gate, not a login - requires an already-valid access token (the
  /// backend runs requireAuth first; this can never obtain a session on its own).
  /// Throws AuthException on a wrong PIN or if the rate limit is hit.
  Future<void> verifyPin(String pin, String accessToken) async {
    final res = await http.post(
      Uri.parse('${ApiConfig.baseUrl}/auth/pin/verify'),
      headers: {...await _baseHeaders, 'Authorization': 'Bearer $accessToken'},
      body: jsonEncode({'pin': pin}),
    );
    if (res.statusCode < 200 || res.statusCode >= 300) {
      final body = res.body.isEmpty ? <String, dynamic>{} : jsonDecode(res.body) as Map<String, dynamic>;
      throw AuthException(body['message'] as String? ?? 'Invalid PIN. Please try again.');
    }
  }

  AuthSession _parseSessionOrThrow(http.Response res) {
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw AuthException(body['message'] as String? ?? 'Something went wrong. Please try again.');
    }
    return AuthSession.fromJson(body);
  }
}
