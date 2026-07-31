import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/support/data/incident_models.dart';

class IncidentsApi {
  IncidentsApi(this._client);
  final ApiClient _client;

  /// POST /driver/incidents - notes must be 5-2000 chars (fileIncidentSchema). Drivers
  /// can file but (unlike staff/admin roles) can't list/track via GET /incidents - no
  /// such access exists server-side, so there's no tracker list on this screen.
  Future<DriverIncident> fileIncident({required String facilityId, required IncidentType type, required String notes, String? linkedBookingId}) async {
    final res = await _client.post<Map<String, dynamic>>('/driver/incidents', body: {
      'facilityId': facilityId,
      'type': type.wireValue,
      'notes': notes,
      if (linkedBookingId != null) 'linkedBookingId': linkedBookingId,
    });
    return DriverIncident.fromJson(res);
  }
}

final incidentsApiProvider = Provider<IncidentsApi>((ref) => IncidentsApi(ref.read(apiClientProvider)));
