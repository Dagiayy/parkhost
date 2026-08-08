import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/auth/data/auth_models.dart';

/// image_picker returns whatever format the OS gallery/camera produced - jpg/png cover
/// the overwhelming common case; anything unrecognized (e.g. iOS HEIC camera captures)
/// falls back to jpeg's content-type rather than failing outright, since re-encoding is
/// out of scope here. The backend's multer fileFilter (middleware/upload.ts) is the real
/// gate on what's actually accepted.
String _guessImageContentType(String filename) {
  final ext = filename.split('.').last.toLowerCase();
  switch (ext) {
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    default:
      return 'image/jpeg';
  }
}

/// Authenticated self-service account calls (profile edit, avatar, password, phone OTP) -
/// unlike login/signup/refresh in AuthApi (which run before any session exists), these go
/// through the shared ApiClient so they get the real access token + 401-retry-once for free.
class AccountApi {
  AccountApi(this._client);
  final ApiClient _client;

  Future<AuthUser> me() async {
    final res = await _client.get<Map<String, dynamic>>('/auth/me');
    return AuthUser.fromJson(res['user'] as Map<String, dynamic>);
  }

  /// Passing an empty string for [emergencyContactName]/[emergencyContactPhone] clears
  /// that field server-side (see auth.schemas.ts's updateProfileSchema doc comment) -
  /// omitting the parameter entirely leaves it untouched.
  Future<AuthUser> updateProfile({
    String? name,
    String? phone,
    String? emergencyContactName,
    String? emergencyContactPhone,
  }) async {
    final res = await _client.patch<Map<String, dynamic>>('/auth/me', body: {
      if (name != null) 'name': name,
      if (phone != null) 'phone': phone,
      if (emergencyContactName != null) 'emergencyContactName': emergencyContactName,
      if (emergencyContactPhone != null) 'emergencyContactPhone': emergencyContactPhone,
    });
    return AuthUser.fromJson(res['user'] as Map<String, dynamic>);
  }

  Future<AuthUser> uploadAvatar(List<int> bytes, String filename) async {
    final res = await _client.uploadFile<Map<String, dynamic>>(
      '/auth/me/avatar',
      bytes: bytes,
      filename: filename,
      fieldName: 'photo',
      contentType: _guessImageContentType(filename),
    );
    return AuthUser.fromJson(res['user'] as Map<String, dynamic>);
  }

  Future<AuthUser> removeAvatar() async {
    final res = await _client.delete<Map<String, dynamic>>('/auth/me/avatar');
    return AuthUser.fromJson(res['user'] as Map<String, dynamic>);
  }

  /// Revokes every other session server-side (changeOwnPassword) - the current one stays
  /// valid until its access token naturally expires, no forced local logout needed here.
  Future<void> changePassword(String currentPassword, String newPassword) => _client.post<void>('/auth/change-password', body: {
        'currentPassword': currentPassword,
        'newPassword': newPassword,
      });

  /// No body - issues a fresh code to the phone already on file.
  Future<void> requestPhoneOtp() => _client.post<void>('/auth/phone/otp/request');

  /// Demo bypass code '000000' works outside production (otp.service.ts) - there's no
  /// real SMS gateway integrated yet.
  Future<void> verifyPhoneOtp(String code) => _client.post<void>('/auth/phone/otp/verify', body: {'code': code});
}

final accountApiProvider = Provider<AccountApi>((ref) => AccountApi(ref.read(apiClientProvider)));
