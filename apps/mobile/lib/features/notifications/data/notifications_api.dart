import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/notifications/data/notification_models.dart';

class NotificationsApi {
  NotificationsApi(this._client);
  final ApiClient _client;

  Future<List<AppNotification>> list() async {
    final res = await _client.get<Map<String, dynamic>>('/notifications?pageSize=50');
    return (res['notifications'] as List<dynamic>).map((n) => AppNotification.fromJson(n as Map<String, dynamic>)).toList();
  }

  Future<void> markRead(String id) => _client.post<void>('/notifications/$id/read');

  Future<void> markAllRead() => _client.post<void>('/notifications/read-all');

  Future<NotificationPreferences> getPreferences() async {
    final res = await _client.get<Map<String, dynamic>>('/notifications/preferences');
    return NotificationPreferences.fromJson(res['preferences'] as Map<String, dynamic>);
  }

  Future<NotificationPreferences> updatePreferences(Map<String, bool> changes) async {
    final res = await _client.patch<Map<String, dynamic>>('/notifications/preferences', body: changes);
    return NotificationPreferences.fromJson(res['preferences'] as Map<String, dynamic>);
  }
}

final notificationsApiProvider = Provider<NotificationsApi>((ref) => NotificationsApi(ref.read(apiClientProvider)));
