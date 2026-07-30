import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/core/device/device_id_storage.dart';
import 'package:park_spot_attendant/features/offline/data/sync_models.dart';

class SyncApi {
  SyncApi(this._client);
  final ApiClient _client;
  final _deviceIdStorage = DeviceIdStorage();

  Future<BatchSyncResult> batchSync(List<OfflineAction> actions) async {
    final deviceId = await _deviceIdStorage.getOrCreateDeviceId();
    final res = await _client.post<Map<String, dynamic>>('/attendant/sync', body: {
      'deviceId': deviceId,
      'actions': actions.map((a) => a.toJson()).toList(),
    });
    return BatchSyncResult.fromJson(res);
  }

  Future<OfflineCache> getOfflineCache(String facilityId) async {
    final res = await _client.get<Map<String, dynamic>>('/attendant/facilities/$facilityId/offline-cache');
    return OfflineCache.fromJson(res);
  }
}

final syncApiProvider = Provider<SyncApi>((ref) => SyncApi(ref.read(apiClientProvider)));
