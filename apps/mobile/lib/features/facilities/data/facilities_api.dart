import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:park_spot/core/network/api_client.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';

class SearchFacilitiesParams {
  final double? lat;
  final double? lng;
  final double? radiusKm;
  final String? q;
  final String? city;
  final double? minPrice;
  final double? maxPrice;
  final bool? availableOnly;
  final bool? openNow;
  final String? vehicleType;
  final bool? isCovered;
  final bool? hasSecurityGuard;
  final bool? hasCctv;
  final bool? allowsOvernight;
  final bool? isAccessible;
  final String? sort;

  SearchFacilitiesParams({
    this.lat,
    this.lng,
    this.radiusKm,
    this.q,
    this.city,
    this.minPrice,
    this.maxPrice,
    this.availableOnly,
    this.openNow,
    this.vehicleType,
    this.isCovered,
    this.hasSecurityGuard,
    this.hasCctv,
    this.allowsOvernight,
    this.isAccessible,
    this.sort,
  });

  Map<String, String> toQuery() {
    final map = <String, String>{};
    if (lat != null) map['lat'] = lat.toString();
    if (lng != null) map['lng'] = lng.toString();
    if (radiusKm != null) map['radiusKm'] = radiusKm.toString();
    if (q != null && q!.isNotEmpty) map['q'] = q!;
    if (city != null && city!.isNotEmpty) map['city'] = city!;
    if (minPrice != null) map['minPrice'] = minPrice.toString();
    if (maxPrice != null) map['maxPrice'] = maxPrice.toString();
    if (availableOnly == true) map['availableOnly'] = 'true';
    if (openNow == true) map['openNow'] = 'true';
    if (vehicleType != null) map['vehicleType'] = vehicleType!;
    if (isCovered != null) map['isCovered'] = isCovered.toString();
    if (hasSecurityGuard != null) map['hasSecurityGuard'] = hasSecurityGuard.toString();
    if (hasCctv != null) map['hasCctv'] = hasCctv.toString();
    if (allowsOvernight != null) map['allowsOvernight'] = allowsOvernight.toString();
    if (isAccessible != null) map['isAccessible'] = isAccessible.toString();
    if (sort != null) map['sort'] = sort!;
    return map;
  }
}

class FacilitiesApi {
  FacilitiesApi(this._client);
  final ApiClient _client;

  Future<List<FacilitySearchResult>> search(SearchFacilitiesParams params) async {
    final qs = Uri(queryParameters: params.toQuery()).query;
    final res = await _client.get<Map<String, dynamic>>('/facilities/search${qs.isNotEmpty ? '?$qs' : ''}');
    return (res['facilities'] as List<dynamic>).map((f) => FacilitySearchResult.fromJson(f as Map<String, dynamic>)).toList();
  }

  Future<FacilityDetail> getById(String id) async {
    final res = await _client.get<Map<String, dynamic>>('/facilities/$id');
    return FacilityDetail.fromJson(res['facility'] as Map<String, dynamic>);
  }

  Future<FacilityPriceQuote> getPriceQuote(String facilityId, DateTime arrivalAt, DateTime departureAt) async {
    final qs = 'arrivalAt=${Uri.encodeComponent(arrivalAt.toIso8601String())}&departureAt=${Uri.encodeComponent(departureAt.toIso8601String())}';
    final res = await _client.get<Map<String, dynamic>>('/facilities/$facilityId/price-quote?$qs');
    return FacilityPriceQuote.fromJson(res['quote'] as Map<String, dynamic>);
  }
}

final facilitiesApiProvider = Provider<FacilitiesApi>((ref) => FacilitiesApi(ref.read(apiClientProvider)));
