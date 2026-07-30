/// Lean facility model for the Attendant App - only the fields these screens actually
/// use, not the full Facility row apps/web's provider app needs.
class AttendantFacility {
  final String id;
  final String name;
  final String address;
  final String city;
  final String operationalStatus; // ACTIVE | FULL | CLOSED | MAINTENANCE

  AttendantFacility({
    required this.id,
    required this.name,
    required this.address,
    required this.city,
    required this.operationalStatus,
  });

  factory AttendantFacility.fromJson(Map<String, dynamic> json) => AttendantFacility(
        id: json['id'] as String,
        name: json['name'] as String,
        address: json['address'] as String,
        city: json['city'] as String,
        operationalStatus: json['operationalStatus'] as String,
      );
}

/// Matches capacity.service.ts::getFacilityCapacity's real response shape exactly -
/// live, always-current occupied/available counts (updates automatically on every
/// check-in, walk-in, and check-out via capacity.service.ts's atomic mutations).
class FacilityCapacity {
  final String facilityId;
  final String name;
  final int totalCapacity;
  final int reservableCapacity;
  final int walkinCapacity;
  final int reservableOccupied;
  final int walkinOccupied;
  final int reservableAvailable;
  final int walkinAvailable;
  final String operationalStatus;

  FacilityCapacity({
    required this.facilityId,
    required this.name,
    required this.totalCapacity,
    required this.reservableCapacity,
    required this.walkinCapacity,
    required this.reservableOccupied,
    required this.walkinOccupied,
    required this.reservableAvailable,
    required this.walkinAvailable,
    required this.operationalStatus,
  });

  int get totalOccupied => reservableOccupied + walkinOccupied;

  factory FacilityCapacity.fromJson(Map<String, dynamic> json) => FacilityCapacity(
        facilityId: json['facilityId'] as String,
        name: json['name'] as String,
        totalCapacity: json['totalCapacity'] as int,
        reservableCapacity: json['reservableCapacity'] as int,
        walkinCapacity: json['walkinCapacity'] as int,
        reservableOccupied: json['reservableOccupied'] as int,
        walkinOccupied: json['walkinOccupied'] as int,
        reservableAvailable: json['reservableAvailable'] as int,
        walkinAvailable: json['walkinAvailable'] as int,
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
