import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot_attendant/core/network/api_client.dart';
import 'package:park_spot_attendant/features/facilities/data/facility_models.dart';

class FacilitiesApi {
  FacilitiesApi(this._client);
  final ApiClient _client;

  /// GET /facilities - for ONFIELD_ATTENDANT, scoped server-side to their own
  /// company's facilities (facilities.service.ts::listFacilities). There is no
  /// "assigned facility" concept in the data model - the attendant picks which one
  /// they're working at this session.
  Future<List<AttendantFacility>> listMyFacilities() async {
    final res = await _client.get<Map<String, dynamic>>('/facilities');
    return (res['facilities'] as List<dynamic>).map((f) => AttendantFacility.fromJson(f as Map<String, dynamic>)).toList();
  }

  Future<FacilityCapacity> getCapacity(String facilityId) async {
    final res = await _client.get<Map<String, dynamic>>('/facilities/$facilityId/capacity');
    return FacilityCapacity.fromJson(res['capacity'] as Map<String, dynamic>);
  }

  /// Facility-wide operational status change (ACTIVE/FULL/CLOSED/MAINTENANCE) - real
  /// and legitimately attendant-accessible (facilities.routes.ts's PATCH .../status
  /// includes ONFIELD_ATTENDANT). There is no per-space "block one spot" capability in
  /// the flat-capacity-pool data model - this is the whole facility, not one space.
  Future<void> updateOperationalStatus(String facilityId, String operationalStatus) {
    return _client.patch<void>('/facilities/$facilityId/status', body: {'operationalStatus': operationalStatus});
  }

  /// Public endpoint (no auth required) - a real cost estimate for a walk-in before
  /// they commit, using the facility's actual configured pricing.
  Future<FacilityPriceQuote> getPriceQuote(String facilityId, DateTime arrivalAt, DateTime departureAt) async {
    final qs = 'arrivalAt=${Uri.encodeComponent(arrivalAt.toIso8601String())}&departureAt=${Uri.encodeComponent(departureAt.toIso8601String())}';
    final res = await _client.get<Map<String, dynamic>>('/facilities/$facilityId/price-quote?$qs');
    return FacilityPriceQuote.fromJson(res);
  }
}

final facilitiesApiProvider = Provider<FacilitiesApi>((ref) => FacilitiesApi(ref.read(apiClientProvider)));
