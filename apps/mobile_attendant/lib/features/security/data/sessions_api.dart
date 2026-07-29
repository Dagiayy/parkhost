import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/features/security/data/session_models.dart';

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
}

final sessionsApiProvider = Provider<SessionsApi>((ref) => SessionsApi(ref.read(apiClientProvider)));
