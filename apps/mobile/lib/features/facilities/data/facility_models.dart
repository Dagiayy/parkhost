/// Matches facilities.service.ts::searchFacilities's real raw-SQL projection exactly -
/// a distinct, lighter shape from the full Facility row (no reservableCapacity/status/
/// operationalStatus here, only what's needed to render a search result card).
class FacilitySearchResult {
  final String id;
  final String name;
  final String address;
  final String city;
  final String? landmarks;
  final String? companyName;
  final double latitude;
  final double longitude;
  final double? distanceKm;
  final double estimatedPricePerHour;
  final int availableReservableSpaces;
  final bool instantBookingAvailable;
  final bool isCovered;
  final bool hasSecurityGuard;
  final bool hasCctv;
  final bool allowsOvernight;
  final bool isAccessible;

  FacilitySearchResult({
    required this.id,
    required this.name,
    required this.address,
    required this.city,
    this.landmarks,
    this.companyName,
    required this.latitude,
    required this.longitude,
    this.distanceKm,
    required this.estimatedPricePerHour,
    required this.availableReservableSpaces,
    required this.instantBookingAvailable,
    required this.isCovered,
    required this.hasSecurityGuard,
    required this.hasCctv,
    required this.allowsOvernight,
    required this.isAccessible,
  });

  factory FacilitySearchResult.fromJson(Map<String, dynamic> json) {
    final amenities = json['amenities'] as Map<String, dynamic>? ?? {};
    return FacilitySearchResult(
      id: json['id'] as String,
      name: json['name'] as String,
      address: json['address'] as String,
      city: json['city'] as String,
      landmarks: json['landmarks'] as String?,
      companyName: (json['company'] as Map<String, dynamic>?)?['name'] as String?,
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
      distanceKm: (json['distanceKm'] as num?)?.toDouble(),
      estimatedPricePerHour: (json['estimatedPricePerHour'] as num).toDouble(),
      availableReservableSpaces: json['availableReservableSpaces'] as int,
      instantBookingAvailable: json['instantBookingAvailable'] as bool,
      isCovered: amenities['isCovered'] as bool? ?? false,
      hasSecurityGuard: amenities['hasSecurityGuard'] as bool? ?? false,
      hasCctv: amenities['hasCctv'] as bool? ?? false,
      allowsOvernight: amenities['allowsOvernight'] as bool? ?? false,
      isAccessible: amenities['isAccessible'] as bool? ?? false,
    );
  }
}

/// The full Facility row - real facilities.service.ts::getFacilityById response
/// (facility fields + company + provider + a liveCapacity snapshot).
class FacilityDetail {
  final String id;
  final String name;
  final String? description;
  final String address;
  final String city;
  final double latitude;
  final double longitude;
  final String? landmarks;
  final List<String> entrancePhotos;
  final List<String> acceptedVehicleTypes;
  final String? rules;
  final String? cancellationPolicy;
  final bool isCovered;
  final bool hasSecurityGuard;
  final bool hasCctv;
  final bool allowsOvernight;
  final bool isAccessible;
  final int gracePeriodMinutes;
  final int totalCapacity;
  final int reservableCapacity;
  final int walkinCapacity;
  final int reservableOccupied;
  final int walkinOccupied;
  final double pricePerHour;
  final String operationalStatus;

  FacilityDetail({
    required this.id,
    required this.name,
    this.description,
    required this.address,
    required this.city,
    required this.latitude,
    required this.longitude,
    this.landmarks,
    required this.entrancePhotos,
    required this.acceptedVehicleTypes,
    this.rules,
    this.cancellationPolicy,
    required this.isCovered,
    required this.hasSecurityGuard,
    required this.hasCctv,
    required this.allowsOvernight,
    required this.isAccessible,
    required this.gracePeriodMinutes,
    required this.totalCapacity,
    required this.reservableCapacity,
    required this.walkinCapacity,
    required this.reservableOccupied,
    required this.walkinOccupied,
    required this.pricePerHour,
    required this.operationalStatus,
  });

  int get reservableAvailable => (reservableCapacity - reservableOccupied).clamp(0, reservableCapacity);

  factory FacilityDetail.fromJson(Map<String, dynamic> json) => FacilityDetail(
        id: json['id'] as String,
        name: json['name'] as String,
        description: json['description'] as String?,
        address: json['address'] as String,
        city: json['city'] as String,
        latitude: (json['latitude'] as num).toDouble(),
        longitude: (json['longitude'] as num).toDouble(),
        landmarks: json['landmarks'] as String?,
        entrancePhotos: (json['entrancePhotos'] as List<dynamic>?)?.map((e) => e as String).toList() ?? [],
        acceptedVehicleTypes: (json['acceptedVehicleTypes'] as List<dynamic>?)?.map((e) => e as String).toList() ?? [],
        rules: json['rules'] as String?,
        cancellationPolicy: json['cancellationPolicy'] as String?,
        isCovered: json['isCovered'] as bool? ?? false,
        hasSecurityGuard: json['hasSecurityGuard'] as bool? ?? false,
        hasCctv: json['hasCctv'] as bool? ?? false,
        allowsOvernight: json['allowsOvernight'] as bool? ?? false,
        isAccessible: json['isAccessible'] as bool? ?? false,
        gracePeriodMinutes: json['gracePeriodMinutes'] as int? ?? 30,
        totalCapacity: json['totalCapacity'] as int,
        reservableCapacity: json['reservableCapacity'] as int,
        walkinCapacity: json['walkinCapacity'] as int,
        reservableOccupied: json['reservableOccupied'] as int,
        walkinOccupied: json['walkinOccupied'] as int,
        pricePerHour: double.parse(json['pricePerHour'].toString()),
        operationalStatus: json['operationalStatus'] as String,
      );
}

class FacilityPriceQuote {
  final int durationMinutes;
  final String strategy;
  final double subtotal;

  FacilityPriceQuote({required this.durationMinutes, required this.strategy, required this.subtotal});

  factory FacilityPriceQuote.fromJson(Map<String, dynamic> json) => FacilityPriceQuote(
        durationMinutes: json['durationMinutes'] as int,
        strategy: json['strategy'] as String,
        subtotal: (json['subtotal'] as num).toDouble(),
      );
}
