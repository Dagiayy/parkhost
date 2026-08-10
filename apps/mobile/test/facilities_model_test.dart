import 'package:flutter_test/flutter_test.dart';
import 'package:park_spot/features/facilities/data/facility_models.dart';

void main() {
  group('Facility Domain Model Unit Tests', () {
    test('should parse FacilityDetail from JSON correctly', () {
      final json = {
        'id': 'fac-101',
        'name': 'Bole Airport Parking',
        'description': 'Main terminal garage',
        'address': 'Bole Road, Addis Ababa',
        'city': 'Addis Ababa',
        'latitude': 8.995,
        'longitude': 38.79,
        'totalCapacity': 100,
        'reservableCapacity': 40,
        'walkinCapacity': 60,
        'reservableOccupied': 10,
        'walkinOccupied': 20,
        'pricePerHour': '45.00',
        'operationalStatus': 'ACTIVE',
        'isCovered': true,
        'hasSecurityGuard': true,
        'hasCctv': true,
        'allowsOvernight': true,
        'isAccessible': true,
        'gracePeriodMinutes': 30,
        'acceptedVehicleTypes': ['SEDAN', 'SUV'],
      };

      final facility = FacilityDetail.fromJson(json);

      expect(facility.id, equals('fac-101'));
      expect(facility.name, equals('Bole Airport Parking'));
      expect(facility.pricePerHour, equals(45.0));
      expect(facility.totalCapacity, equals(100));
      expect(facility.reservableCapacity, equals(40));
      expect(facility.walkinCapacity, equals(60));
      expect(facility.reservableAvailable, equals(30));
      expect(facility.isCovered, isTrue);
      expect(facility.hasSecurityGuard, isTrue);
    });

    test('should parse FacilitySearchResult from JSON correctly', () {
      final json = {
        'id': 'fac-102',
        'name': 'Kazanchis Lot',
        'address': 'Kazanchis Street',
        'city': 'Addis Ababa',
        'latitude': 9.02,
        'longitude': 38.76,
        'distanceKm': 1.2,
        'estimatedPricePerHour': 40.0,
        'availableReservableSpaces': 15,
        'instantBookingAvailable': true,
        'amenities': {
          'isCovered': true,
          'hasCctv': true,
        },
      };

      final result = FacilitySearchResult.fromJson(json);

      expect(result.id, equals('fac-102'));
      expect(result.name, equals('Kazanchis Lot'));
      expect(result.distanceKm, equals(1.2));
      expect(result.estimatedPricePerHour, equals(40.0));
      expect(result.availableReservableSpaces, equals(15));
      expect(result.isCovered, isTrue);
    });
  });
}
