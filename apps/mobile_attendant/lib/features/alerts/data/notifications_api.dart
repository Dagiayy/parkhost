import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/features/alerts/data/notification_models.dart';

class NotificationsApi {
  NotificationsApi(this._client);
  final ApiClient _client;

  Future<List<AppNotification>> list() async {
    final res = await _client.get<Map<String, dynamic>>('/notifications?pageSize=50');
    return (res['notifications'] as List<dynamic>).map((n) => AppNotification.fromJson(n as Map<String, dynamic>)).toList();
  }

  Future<void> markRead(String id) => _client.post<void>('/notifications/$id/read');

  Future<void> markAllRead() => _client.post<void>('/notifications/read-all');
}

final notificationsApiProvider = Provider<NotificationsApi>((ref) => NotificationsApi(ref.read(apiClientProvider)));
