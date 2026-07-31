import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/features/sessions/data/session_models.dart';

/// Real wiring for the Attendant App's core job (CLAUDE.md §2): reservation
/// verification, vehicle entry/exit, walk-in registration. Mirrors backend
/// sessions.routes.ts exactly - no mock, no local state.
class SessionsApi {
  SessionsApi(this._client);
  final ApiClient _client;

  Future<ParkingSession> checkInByCode(String code, String facilityId) async {
    final res = await _client.post<Map<String, dynamic>>('/sessions/check-in/code', body: {
      'code': code,
      'facilityId': facilityId,
    });
    return ParkingSession.fromJson(res['session'] as Map<String, dynamic>);
  }

  Future<ParkingSession> checkInByPlate(String plateNumber, String facilityId) async {
    final res = await _client.post<Map<String, dynamic>>('/sessions/check-in/plate', body: {
      'plateNumber': plateNumber,
      'facilityId': facilityId,
    });
    return ParkingSession.fromJson(res['session'] as Map<String, dynamic>);
  }

  Future<ParkingSession> checkInByPhone(String phone, String facilityId) async {
    final res = await _client.post<Map<String, dynamic>>('/sessions/check-in/phone', body: {
      'phone': phone,
      'facilityId': facilityId,
    });
    return ParkingSession.fromJson(res['session'] as Map<String, dynamic>);
  }

  Future<ParkingSession> registerWalkIn(String plateNumber, String facilityId) async {
    final res = await _client.post<Map<String, dynamic>>('/sessions/walk-in', body: {
      'plateNumber': plateNumber,
      'facilityId': facilityId,
    });
    return ParkingSession.fromJson(res['session'] as Map<String, dynamic>);
  }

  /// paymentMethod is one of CASH/MOBILE_MONEY/BANK - only required when the backend
  /// tells you (via a specific error) that there's an outstanding charge.
  Future<ParkingSession> checkOutSession(String sessionId, {String? paymentMethod, String? damageNotes}) async {
    final res = await _client.post<Map<String, dynamic>>('/sessions/$sessionId/check-out', body: {
      if (paymentMethod != null) 'paymentMethod': paymentMethod,
      if (damageNotes != null) 'damageNotes': damageNotes,
    });
    return ParkingSession.fromJson(res['session'] as Map<String, dynamic>);
  }

  Future<List<ParkingSession>> listFacilitySessions(String facilityId) async {
    final res = await _client.get<Map<String, dynamic>>('/facilities/$facilityId/sessions');
    return (res['sessions'] as List<dynamic>).map((s) => ParkingSession.fromJson(s as Map<String, dynamic>)).toList();
  }
}

final sessionsApiProvider = Provider<SessionsApi>((ref) => SessionsApi(ref.read(apiClientProvider)));
