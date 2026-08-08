import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/security/data/session_models.dart';

/// Self-service "security settings" (CLAUDE.md §7): GET/DELETE /api/auth/sessions,
/// scoped to the caller's own DeviceSession rows only - no admin permission needed.
/// Mirrors apps/web's ActiveSessionsPanel.
class SessionsApi {
  SessionsApi(this._client);
  final ApiClient _client;

  Future<List<DeviceSession>> listSessions() async {
    final data = await _client.get<Map<String, dynamic>>('/auth/sessions');
    return (data['sessions'] as List<dynamic>)
        .map((e) => DeviceSession.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> revokeSession(String id) async {
    await _client.delete<dynamic>('/auth/sessions/$id');
  }

  /// Signs out every other device on this account. The current device is identified
  /// server-side via the X-Device-Id header (same header ApiClient already sends on
  /// every request), never touched by this call.
  Future<int> revokeOtherSessions() async {
    final res = await _client.post<Map<String, dynamic>>('/auth/sessions/revoke-others');
    return res['revokedCount'] as int;
  }

  /// Signs out every device on this account, including the one making the call - the
  /// caller must locally clear its own auth state right after this succeeds, since the
  /// backend has no way to invalidate an already-issued access token before it expires.
  Future<void> revokeAllSessions() => _client.post<dynamic>('/auth/sessions/revoke-all');
}

final sessionsApiProvider = Provider<SessionsApi>((ref) => SessionsApi(ref.read(apiClientProvider)));
