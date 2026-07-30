import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/auth/data/auth_models.dart';

/// Authenticated self-service account calls (profile edit, phone OTP) - unlike login/
/// signup/refresh in AuthApi (which run before any session exists), these go through
/// the shared ApiClient so they get the real access token + 401-retry-once for free.
class AccountApi {
  AccountApi(this._client);
  final ApiClient _client;

  Future<AuthUser> me() async {
    final res = await _client.get<Map<String, dynamic>>('/auth/me');
    return AuthUser.fromJson(res['user'] as Map<String, dynamic>);
  }

  Future<AuthUser> updateProfile({String? name, String? phone}) async {
    final res = await _client.patch<Map<String, dynamic>>('/auth/me', body: {
      if (name != null) 'name': name,
      if (phone != null) 'phone': phone,
    });
    return AuthUser.fromJson(res['user'] as Map<String, dynamic>);
  }

  /// No body - issues a fresh code to the phone already on file.
  Future<void> requestPhoneOtp() => _client.post<void>('/auth/phone/otp/request');

  /// Demo bypass code '000000' works outside production (otp.service.ts) - there's no
  /// real SMS gateway integrated yet.
  Future<void> verifyPhoneOtp(String code) => _client.post<void>('/auth/phone/otp/verify', body: {'code': code});
}

final accountApiProvider = Provider<AccountApi>((ref) => AccountApi(ref.read(apiClientProvider)));
