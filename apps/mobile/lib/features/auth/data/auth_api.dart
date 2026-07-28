import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:park_spot/core/config/api_config.dart';
import 'package:park_spot/core/device/device_id_storage.dart';
import 'package:park_spot/features/auth/data/auth_models.dart';

class AuthApi {
  final _deviceIdStorage = DeviceIdStorage();

  Future<Map<String, String>> get _baseHeaders async => {
        'Content-Type': 'application/json',
        // Tells the backend this is a native client with no cookie jar, so it
        // returns the refresh token in the body instead of an httpOnly cookie.
        'X-Client-Type': 'mobile',
        // Backend's DeviceSession tracking - identifies this device across separate logins.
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

  Future<AuthSession> signupDriver({
    required String name,
    required String email,
    required String password,
    String? phone,
  }) async {
    final res = await http.post(
      Uri.parse('${ApiConfig.baseUrl}/auth/signup/driver'),
      headers: await _baseHeaders,
      body: jsonEncode({'name': name, 'email': email, 'password': password, 'phone': phone}),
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

  AuthSession _parseSessionOrThrow(http.Response res) {
    final body = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw AuthException(body['message'] as String? ?? 'Something went wrong. Please try again.');
    }
    return AuthSession.fromJson(body);
  }
}
