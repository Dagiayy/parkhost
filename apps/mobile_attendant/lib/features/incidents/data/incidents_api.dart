import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/features/incidents/data/incident_models.dart';

class IncidentsApi {
  IncidentsApi(this._client);
  final ApiClient _client;

  /// POST /attendant/incidents - notes must be 5-2000 chars (fileIncidentSchema).
  Future<AttendantIncident> fileIncident({
    required String facilityId,
    required IncidentType type,
    required String notes,
    String? linkedBookingId,
    String? linkedSessionId,
  }) async {
    final res = await _client.post<Map<String, dynamic>>('/attendant/incidents', body: {
      'facilityId': facilityId,
      'type': type.wireValue,
      'notes': notes,
      if (linkedBookingId != null) 'linkedBookingId': linkedBookingId,
      if (linkedSessionId != null) 'linkedSessionId': linkedSessionId,
    });
    return AttendantIncident.fromJson(res);
  }

  /// GET /incidents - ONFIELD_ATTENDANT is company-scoped server-side, sees their own
  /// company's incidents (not filtered to "reported by me" - matches the real endpoint).
  Future<List<AttendantIncident>> listIncidents() async {
    final res = await _client.get<Map<String, dynamic>>('/incidents?pageSize=50');
    return (res['incidents'] as List<dynamic>).map((i) => AttendantIncident.fromJson(i as Map<String, dynamic>)).toList();
  }
}

final incidentsApiProvider = Provider<IncidentsApi>((ref) => IncidentsApi(ref.read(apiClientProvider)));
